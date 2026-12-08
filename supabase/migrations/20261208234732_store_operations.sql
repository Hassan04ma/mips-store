-- Forward-only changes. Preserve existing orders, stock counts and legacy checkout functions.
update public.variants set price=220,old_price=280
where product in ('noir','marron','gris','beige','olive') and size between 40 and 44
  and sku='MIPS-'||upper(product)||'-'||size;

insert into public.shipping(code,city,fee,free_from,active)
values ('morocco','{"fr":"Maroc","ar":"المغرب","en":"Morocco"}',0,null,true)
on conflict(code) do update set fee=0,free_from=null,active=true;

insert into public.coupons(code,percent,active) values('MIPS10',10,true)
on conflict(code) do update set percent=excluded.percent,active=excluded.active;

insert into public.settings(key,value)
values('contact','{"brandName":"MIPS STORE","phone":"+212663368805","whatsapp":"212663368805","email":"mipsstore.ma@gmail.com","instagram":"https://www.instagram.com/mipsstore/","tiktok":"https://www.tiktok.com/@mipsstore.ma"}')
on conflict(key) do update set value=public.settings.value||excluded.value;

alter table public.orders add column coupon_code text;
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check check (
 status in ('new','no_answer','confirmed','preparing','collected','shipped','out_for_delivery','delivered','returned','cancelled','refused')
);

create function public.mips_checkout_totals(p_subtotal int,p_coupon text)
returns jsonb language plpgsql stable set search_path='' as $$
declare delivery public.shipping; discount_amount int:=0; coupon_percent int; shipping_amount int;
begin
  if coalesce(p_coupon,'')<>'' then
    select percent into coupon_percent from public.coupons where code=p_coupon and active;
    if not found then raise exception 'coupon_invalid'; end if;
    discount_amount:=floor(p_subtotal::numeric*coupon_percent/100)::int;
  end if;
  select * into delivery from public.shipping where code='morocco' and active;
  if not found then raise exception 'delivery_unavailable'; end if;
  shipping_amount:=case when delivery.free_from is not null and p_subtotal-discount_amount>=delivery.free_from
    then 0 else delivery.fee end;
  return jsonb_build_object('subtotal',p_subtotal,'discount',discount_amount,'shipping',shipping_amount,
    'total',p_subtotal-discount_amount+shipping_amount);
end;
$$;
revoke all on function public.mips_checkout_totals(int,text) from public,anon,authenticated;
grant execute on function public.mips_checkout_totals(int,text) to service_role;

create function public.mips_quote(p_items jsonb,p_coupon text)
returns jsonb language plpgsql stable set search_path='' as $$
declare subtotal int; matched int;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'invalid'; end if;
  if jsonb_array_length(p_items) not between 1 and 25 then raise exception 'invalid'; end if;
  select count(*),sum(v.price*x.qty) into matched,subtotal
  from jsonb_to_recordset(p_items) x(sku text,qty integer)
  join public.variants v on v.sku=x.sku and v.active and v.stock>=x.qty
  join public.products p on p.slug=v.product and p.active
  join public.categories c on c.slug=p.category and c.active
  where x.qty between 1 and 10;
  if matched<>jsonb_array_length(p_items) then raise exception 'stock_unavailable'; end if;
  return public.mips_checkout_totals(subtotal,p_coupon);
end;
$$;
revoke all on function public.mips_quote(jsonb,text) from public,anon,authenticated;
grant execute on function public.mips_quote(jsonb,text) to service_role;

create function public.checkout_mips_order(
  p_id uuid,p_hash text,p_customer text,p_phone text,p_city text,p_address text,
  p_notes text,p_items jsonb,p_expected int,p_user uuid,p_coupon text
) returns jsonb language plpgsql set search_path='' as $$
declare
  prior public.orders;
  line record;
  item record;
  subtotal integer:=0;
  purchased jsonb:='[]';
  totals jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
  select * into prior from public.orders where id=p_id;
  if found then
    if prior.request_hash is distinct from p_hash then raise exception 'idempotency_conflict'; end if;
    return jsonb_build_object('id',prior.id,'total',prior.total,'shipping',prior.shipping,'subtotal',prior.subtotal,'discount',prior.discount);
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

  totals:=public.mips_checkout_totals(subtotal,p_coupon);
  if p_expected<>(totals->>'total')::int then raise exception 'price_changed'; end if;
  insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total,customer_id,coupon_code)
    values(p_id,p_hash,btrim(p_customer),p_phone,btrim(p_city),btrim(p_address),coalesce(btrim(p_notes),''),subtotal,(totals->>'shipping')::int,(totals->>'discount')::int,(totals->>'total')::int,p_user,nullif(p_coupon,''));
  insert into public.order_items(order_id,sku,quantity,price,product_snapshot)
    select p_id,sku,qty,price,snapshot from jsonb_to_recordset(purchased) as x(sku text,qty integer,price integer,snapshot jsonb);
  update public.variants v set stock=v.stock-x.qty
    from jsonb_to_recordset(purchased) as x(sku text,qty integer) where v.sku=x.sku;
  return totals||jsonb_build_object('id',p_id);
end;
$$;

revoke all on function public.checkout_mips_order(uuid,text,text,text,text,text,text,jsonb,int,uuid,text) from public,anon,authenticated;
grant execute on function public.checkout_mips_order(uuid,text,text,text,text,text,text,jsonb,int,uuid,text) to service_role;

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
          (previous='shipped' and p_status in ('out_for_delivery','returned','refused')) or
          (previous='out_for_delivery' and p_status in ('delivered','returned','refused')) or
          (previous='delivered' and p_status='returned')) then return false; end if;
  if p_status in ('cancelled','returned','refused') then
    perform v.sku from public.variants v join public.order_items i using(sku) where i.order_id=p_id order by v.sku for update of v;
    update public.variants v set stock=v.stock+i.quantity from public.order_items i where i.order_id=p_id and i.sku=v.sku;
  end if;
  update public.orders set status=p_status where id=p_id;
  return true;
end;
$$;
revoke all on function public.change_order_status(uuid,text) from public,anon;
grant execute on function public.change_order_status(uuid,text) to authenticated;


create table public.delivery_companies (
  code text primary key check(code ~ '^[a-z0-9-]{1,80}$'),
  name text not null check(length(btrim(name)) between 1 and 100),
  active boolean not null default true
);
alter table public.delivery_companies enable row level security;
revoke all on public.delivery_companies from public,anon,authenticated;
grant select,insert,update on public.delivery_companies to authenticated;
create policy staff_delivery_companies on public.delivery_companies for all to authenticated
using ((select public.staff_role()) in ('owner','fulfillment'))
with check ((select public.staff_role()) in ('owner','fulfillment'));

create table public.store_expenses (
  id uuid primary key default gen_random_uuid(),
  incurred_on date not null default current_date,
  description text not null check(length(btrim(description)) between 1 and 200),
  amount_mad integer not null check(amount_mad between 1 and 100000000),
  created_at timestamptz not null default now()
);
create table public.cod_settlements (
  order_id uuid primary key references public.orders(id),
  amount_mad integer not null check(amount_mad > 0),
  reference text not null check(length(btrim(reference)) between 1 and 120),
  settled_at timestamptz not null default now()
);
create table public.store_audit (
  id bigint generated always as identity primary key,
  recorded_at timestamptz not null default now(),
  actor uuid not null,
  entity text not null,
  record_key text not null,
  action text not null
);
alter table public.store_expenses enable row level security;
alter table public.cod_settlements enable row level security;
alter table public.store_audit enable row level security;
revoke all on public.store_expenses,public.cod_settlements,public.store_audit from public,anon,authenticated;
grant select,insert on public.store_expenses to authenticated;
grant select on public.cod_settlements,public.store_audit to authenticated;
create policy owner_expenses on public.store_expenses for all to authenticated
using ((select public.staff_role())='owner') with check ((select public.staff_role())='owner');
create policy owner_settlements on public.cod_settlements for select to authenticated using ((select public.staff_role())='owner');
create policy owner_store_audit on public.store_audit for select to authenticated using ((select public.staff_role())='owner');

create function public.record_cod_settlement(p_order uuid,p_amount int,p_reference text)
returns boolean language plpgsql security definer set search_path='' as $$
declare due int;
begin
  if (select auth.uid()) is null or coalesce(public.staff_role(),'')<>'owner' then raise exception 'forbidden'; end if;
  select total into due from public.orders where id=p_order and status='delivered' for update;
  if not found or p_amount is null or p_amount<>due or length(coalesce(btrim(p_reference),'')) not between 1 and 120 then return false; end if;
  insert into public.cod_settlements(order_id,amount_mad,reference) values(p_order,p_amount,btrim(p_reference)) on conflict do nothing;
  return found;
end;
$$;
revoke all on function public.record_cod_settlement(uuid,int,text) from public,anon,authenticated;
grant execute on function public.record_cod_settlement(uuid,int,text) to authenticated;

create function public.mips_finance(p_days int)
returns jsonb language plpgsql stable set search_path='' as $$
declare since date:=current_date-(greatest(1,least(coalesce(p_days,30),365))-1);
declare revenue bigint; expenses bigint; settled bigint; outstanding bigint;
begin
  if coalesce(public.staff_role(),'')<>'owner' then return null; end if;
  select coalesce(sum(total),0) into revenue from public.orders where status='delivered' and created_at>=since;
  select coalesce(sum(amount_mad),0) into expenses from public.store_expenses where incurred_on between since and current_date;
  select coalesce(sum(amount_mad),0) into settled from public.cod_settlements where settled_at>=since;
  select coalesce(sum(o.total),0) into outstanding from public.orders o where o.status='delivered'
    and not exists(select 1 from public.cod_settlements s where s.order_id=o.id);
  return jsonb_build_object('revenue',revenue,'expenses',expenses,'profit',revenue-expenses,'settled',settled,'outstanding',outstanding);
end;
$$;
revoke all on function public.mips_finance(int) from public,anon,authenticated;
grant execute on function public.mips_finance(int) to authenticated;

create function public.log_mips_staff_change()
returns trigger language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=(select auth.uid()); row_data jsonb; key_value text;
begin
  if actor_id is null or public.staff_role() is null then return null; end if;
  row_data:=case when TG_OP='DELETE' then to_jsonb(OLD) else to_jsonb(NEW) end;
  key_value:=coalesce(row_data->>'id',row_data->>'sku',row_data->>'code',row_data->>'key',row_data->>'slug',row_data->>'order_id','');
  insert into public.store_audit(actor,entity,record_key,action) values(actor_id,TG_TABLE_NAME,key_value,TG_OP);
  return null;
end;
$$;
revoke all on function public.log_mips_staff_change() from public,anon,authenticated;
do $$
declare entity text;
begin
  foreach entity in array array['staff','products','categories','variants','orders','shipping','coupons','settings','store_pages','product_reviews','delivery_companies','store_expenses','cod_settlements'] loop
    execute format('create trigger mips_staff_audit after insert or update or delete on public.%I for each row execute function public.log_mips_staff_change()',entity);
  end loop;
end;
$$;

alter table public.settings drop constraint settings_allowed_keys;
alter table public.settings add constraint settings_allowed_keys check(key in ('contact','home','seo','studio_home'));
alter policy store_settings on public.settings
using ((select public.staff_role())='owner' or (select public.staff_role())='catalog' and key in ('home','studio_home'))
with check ((select public.staff_role())='owner' or (select public.staff_role())='catalog' and key in ('home','studio_home'));
