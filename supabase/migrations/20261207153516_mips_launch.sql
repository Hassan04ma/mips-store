-- Existing orders, order references, stock counts and legacy checkout functions stay valid.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (
  status in ('new','no_answer','confirmed','preparing','collected','shipped',
             'out_for_delivery','delivered','returned','cancelled')
);

alter table public.orders
  add column if not exists carrier_name text check (length(carrier_name) <= 100),
  add column if not exists tracking_number text check (length(tracking_number) <= 120),
  add column if not exists fulfillment_note text check (length(fulfillment_note) <= 500);
alter table public.order_items add column if not exists product_snapshot jsonb;
create index if not exists mips_orders_created_idx on public.orders(created_at desc,id desc);
create index if not exists mips_orders_status_created_idx on public.orders(status,created_at desc,id desc);

update public.settings
  set value=jsonb_set(value,'{whatsapp}','"212624529737"'::jsonb)
  where key='contact';
update public.variants set price=220,old_price=null,
  color=case when product='olive' then '{"fr":"Vert olive","ar":"أخضر زيتوني","en":"Olive green"}'::jsonb else color end
  where product in ('noir','marron','gris','olive','beige')
    and size between 40 and 44 and sku='MIPS-'||upper(product)||'-'||size;
insert into public.shipping(code,city,fee,free_from,active)
  values ('morocco','{"fr":"Maroc","ar":"المغرب","en":"Morocco"}',0,null,true)
on conflict (code) do nothing;

create function public.checkout_mips(
  p_id uuid,p_hash text,p_customer text,p_phone text,p_city text,p_address text,
  p_notes text,p_items jsonb,p_expected int,p_user uuid
) returns jsonb language plpgsql set search_path='' as $$
declare
  prior public.orders;
  line record;
  item record;
  subtotal integer:=0;
  purchased jsonb:='[]';
begin
  perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
  select * into prior from public.orders where id=p_id;
  if found then
    if prior.request_hash is distinct from p_hash then raise exception 'idempotency_conflict'; end if;
    return jsonb_build_object('id',prior.id,'total',prior.total,'shipping',prior.shipping);
  end if;

  if p_hash is null or p_customer is null or length(btrim(p_customer)) not between 2 and 120
      or p_phone is null or p_phone !~ '^0[5-7][0-9]{8}$'
      or p_city is null or length(btrim(p_city)) not between 2 and 80
      or p_address is null or length(btrim(p_address)) not between 5 and 240
      or length(coalesce(p_notes,'')) > 400 or p_expected is null or p_expected < 1
      or jsonb_typeof(p_items) is distinct from 'array'
  then raise exception 'invalid'; end if;
  if jsonb_array_length(p_items) not between 1 and 25 then raise exception 'invalid'; end if;
  if (select count(distinct sku) from jsonb_to_recordset(p_items) as x(sku text,qty integer))<>jsonb_array_length(p_items)
  then raise exception 'invalid'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_phone,1));
  if (select count(*) from public.orders where phone=p_phone and created_at>now()-interval '10 minutes')>=3
  then raise exception 'rate_limited'; end if;

  for line in select * from jsonb_to_recordset(p_items) as x(sku text,qty integer) order by sku loop
    if line.qty is null or line.qty not between 1 and 10 then raise exception 'invalid'; end if;
    select v.price,v.stock,v.color,v.size,p.title,
      (select url from jsonb_array_elements_text(p.media) with ordinality as m(url,position)
        where m.url ~* '\.(png|jpg|jpeg|webp)(\?.*)?$' order by m.position limit 1) as image
    into item
    from public.variants v join public.products p on p.slug=v.product join public.categories c on c.slug=p.category
    where v.sku=line.sku and v.active and p.active and c.active
    for update of v for share of p,c;
    if not found or item.stock<line.qty then raise exception 'stock_unavailable'; end if;
    subtotal:=subtotal+item.price*line.qty;
    purchased:=purchased||jsonb_build_object('sku',line.sku,'qty',line.qty,'price',item.price,
      'snapshot',jsonb_build_object('title',item.title,'color',item.color,'size',item.size,'image',item.image));
  end loop;

  if p_expected<>subtotal then raise exception 'price_changed'; end if;
  insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total,customer_id)
    values(p_id,p_hash,btrim(p_customer),p_phone,btrim(p_city),btrim(p_address),coalesce(btrim(p_notes),''),subtotal,0,0,subtotal,p_user);
  insert into public.order_items(order_id,sku,quantity,price,product_snapshot)
    select p_id,sku,qty,price,snapshot from jsonb_to_recordset(purchased) as x(sku text,qty integer,price integer,snapshot jsonb);
  update public.variants v set stock=v.stock-x.qty
    from jsonb_to_recordset(purchased) as x(sku text,qty integer) where v.sku=x.sku;
  return jsonb_build_object('id',p_id,'total',subtotal,'shipping',0);
end;
$$;
revoke all on function public.checkout_mips(uuid,text,text,text,text,text,text,jsonb,int,uuid) from public,anon,authenticated;
grant execute on function public.checkout_mips(uuid,text,text,text,text,text,text,jsonb,int,uuid) to service_role;

create or replace function public.change_order_status(p_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path='' as $$
declare previous text;
begin
  if (select auth.uid()) is null or coalesce(public.staff_role(),'') not in ('owner','fulfillment')
  then raise exception 'forbidden'; end if;
  select status into previous from public.orders where id=p_id for update;
  if previous is null or p_status is null then return false; end if;
  if previous=p_status then return true; end if;
  if not ((previous='new' and p_status in ('no_answer','confirmed','cancelled')) or
          (previous='no_answer' and p_status in ('new','confirmed','cancelled')) or
          (previous='confirmed' and p_status in ('preparing','cancelled')) or
          (previous='preparing' and p_status in ('collected','cancelled')) or
          (previous='collected' and p_status in ('shipped','returned')) or
          (previous='shipped' and p_status in ('out_for_delivery','returned')) or
          (previous='out_for_delivery' and p_status in ('delivered','returned')) or
          (previous='delivered' and p_status='returned')) then return false; end if;
  if p_status in ('cancelled','returned') then
    perform v.sku from public.variants v join public.order_items i using(sku) where i.order_id=p_id order by v.sku for update of v;
    update public.variants v set stock=v.stock+i.quantity from public.order_items i where i.order_id=p_id and i.sku=v.sku;
  end if;
  update public.orders set status=p_status where id=p_id;
  return true;
end;
$$;
revoke all on function public.change_order_status(uuid,text) from public,anon;
grant execute on function public.change_order_status(uuid,text) to authenticated;

create or replace function public.set_order_delivery(p_id uuid,p_carrier text,p_tracking text,p_note text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null or coalesce(public.staff_role(),'') not in ('owner','fulfillment')
  then raise exception 'forbidden'; end if;
  if length(coalesce(p_carrier,''))>100 or length(coalesce(p_tracking,''))>120 or length(coalesce(p_note,''))>500
  then raise exception 'invalid_details'; end if;
  update public.orders set carrier_name=nullif(btrim(p_carrier),''),tracking_number=nullif(btrim(p_tracking),''),
    fulfillment_note=nullif(btrim(p_note),'') where id=p_id;
  return found;
end;
$$;
revoke all on function public.set_order_delivery(uuid,text,text,text) from public,anon;
grant execute on function public.set_order_delivery(uuid,text,text,text) to authenticated;

create function public.mips_order_search(p_query text,p_status text)
returns setof public.orders language sql stable security invoker set search_path='' as $$
  select o.* from public.orders o
  where (select public.staff_role()) in ('owner','fulfillment')
    and (p_status='' or o.status=p_status)
    and (p_query='' or strpos(lower(o.customer),lower(p_query))>0 or strpos(o.phone,p_query)>0
      or strpos(lower(o.city),lower(p_query))>0 or strpos(o.id::text,lower(ltrim(p_query,'#')))>0
      or strpos(lower(o.tracking_number),lower(p_query))>0);
$$;
revoke all on function public.mips_order_search(text,text) from public,anon;
grant execute on function public.mips_order_search(text,text) to authenticated;

create function public.mips_customers()
returns table(phone text,customer text,city text,orders bigint,delivered_revenue bigint,last_order timestamptz)
language sql stable security invoker set search_path='' as $$
  select o.phone,(array_agg(o.customer order by o.created_at desc,o.id desc))[1],
    (array_agg(o.city order by o.created_at desc,o.id desc))[1],count(*),
    coalesce(sum(o.total) filter (where o.status='delivered'),0),max(o.created_at)
  from public.orders o where (select public.staff_role()) in ('owner','fulfillment')
  group by o.phone;
$$;
revoke all on function public.mips_customers() from public,anon;
grant execute on function public.mips_customers() to authenticated;

create function public.mips_order_metrics(p_days int)
returns jsonb language sql stable security invoker set search_path='' as $$
  with period as (
    select (now() at time zone 'Africa/Casablanca')::date as end_day,
      (now() at time zone 'Africa/Casablanca')::date-greatest(1,least(coalesce(p_days,30),90))+1 as start_day
    where (select public.staff_role()) in ('owner','fulfillment')
  ), counts as (
    select status,count(*) as number from public.orders where exists(select 1 from period) group by status
  ), daily as (
    select (o.created_at at time zone 'Africa/Casablanca')::date as day,count(*) as orders,
      coalesce(sum(o.total) filter (where o.status='delivered'),0) as revenue
    from public.orders o cross join period p
    where o.created_at >= (p.start_day::timestamp at time zone 'Africa/Casablanca')
      and o.created_at < ((p.end_day+1)::timestamp at time zone 'Africa/Casablanca')
    group by 1
  )
  select jsonb_build_object(
    'statuses',coalesce((select jsonb_object_agg(status,number) from counts),'{}'::jsonb),
    'daily',coalesce((select jsonb_agg(jsonb_build_object('day',p.start_day+offset_day,'orders',coalesce(d.orders,0),'revenue',coalesce(d.revenue,0)) order by offset_day)
      from period p cross join lateral generate_series(0,p.end_day-p.start_day) offset_day
      left join daily d on d.day=p.start_day+offset_day),'[]'::jsonb)
  ) where exists(select 1 from period);
$$;
revoke all on function public.mips_order_metrics(int) from public,anon;
grant execute on function public.mips_order_metrics(int) to authenticated;
