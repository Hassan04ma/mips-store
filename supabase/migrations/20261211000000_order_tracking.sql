-- Customer order tracking: unique tracking codes (MIPS-YYYY-000001), status history,
-- carrier tracking link, refunded status and a private lookup by phone + code.
-- Additive: existing orders keep their data and receive a code; nothing is deleted.

-- 1. Moroccan phone key: 06…, 07…, 05…, +212…, 00212… all map to 0XXXXXXXXX.
create or replace function public.mips_phone_key(p_phone text)
returns text language plpgsql immutable set search_path='' as $$
declare digits text:=regexp_replace(coalesce(p_phone,''),'\D','','g');
begin
  if digits like '00212%' then digits:=substr(digits,6);
  elsif digits like '212%' and length(digits)>=12 then digits:=substr(digits,4);
  end if;
  if digits like '0%' then digits:=substr(digits,2); end if;
  return case when digits ~ '^[5-7][0-9]{8}$' then '0'||digits end;
end;
$$;
create index if not exists orders_phone_key on public.orders (public.mips_phone_key(phone),created_at desc);

-- 2. Tracking code and delivery link.
create sequence if not exists public.order_tracking_seq;
alter table public.orders
  add column if not exists tracking_code text,
  add column if not exists carrier_tracking_url text,
  add column if not exists status_updated_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='orders_carrier_tracking_url_check') then
    alter table public.orders add constraint orders_carrier_tracking_url_check
      check (carrier_tracking_url is null or (carrier_tracking_url ~ '^https://[^\s<>"]+$' and length(carrier_tracking_url)<=500));
  end if;
end $$;

create or replace function public.mips_next_tracking_code(p_at timestamptz)
returns text language sql volatile security definer set search_path='' as $$
  select 'MIPS-'||to_char(coalesce(p_at,now()) at time zone 'Africa/Casablanca','YYYY')||'-'||lpad(nextval('public.order_tracking_seq')::text,6,'0');
$$;
revoke all on function public.mips_next_tracking_code(timestamptz) from public,anon,authenticated;

create or replace function public.mips_order_before_write()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.tracking_code:=coalesce(new.tracking_code,public.mips_next_tracking_code(new.created_at));
    new.status_updated_at:=coalesce(new.status_updated_at,new.created_at,now());
  elsif new.status is distinct from old.status then
    new.status_updated_at:=now();
  end if;
  if tg_op='UPDATE' and new.tracking_code is distinct from old.tracking_code then
    raise exception 'tracking_code_immutable';
  end if;
  return new;
end;
$$;
drop trigger if exists mips_order_before_write on public.orders;
create trigger mips_order_before_write before insert or update on public.orders
  for each row execute function public.mips_order_before_write();

-- Backfill existing orders oldest first, without touching any other column.
do $$
declare r record;
begin
  alter table public.orders disable trigger mips_order_before_write;
  for r in select id,created_at from public.orders where tracking_code is null order by created_at,id loop
    update public.orders set tracking_code=public.mips_next_tracking_code(r.created_at),
      status_updated_at=coalesce(status_updated_at,created_at) where id=r.id;
  end loop;
  alter table public.orders enable trigger mips_order_before_write;
end $$;
alter table public.orders alter column tracking_code set not null;
create unique index if not exists orders_tracking_code_key on public.orders (tracking_code);
do $$ begin
  if not exists (select 1 from pg_constraint where conname='orders_tracking_code_format') then
    alter table public.orders add constraint orders_tracking_code_format check (tracking_code ~ '^MIPS-[0-9]{4}-[0-9]{6,}$');
  end if;
end $$;

-- 3. Refunded status (after a return).
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid='public.orders'::regclass and contype='c'
    and pg_get_constraintdef(oid) like '%status = ANY%' loop
    execute format('alter table public.orders drop constraint %I',c.conname);
  end loop;
end $$;
alter table public.orders add constraint orders_status_check check (status in
  ('new','no_answer','confirmed','preparing','collected','shipped','out_for_delivery','delivered','returned','cancelled','refused','refunded'));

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
          (previous='delivered' and p_status='returned') or
          (previous='returned' and p_status='refunded')) then return false; end if;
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

-- 4. Status history.
create table if not exists public.order_status_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  previous_status text,
  created_at timestamptz not null default now(),
  actor uuid,
  note text check (length(note)<=300)
);
create index if not exists order_status_events_order on public.order_status_events(order_id,created_at);
alter table public.order_status_events enable row level security;
revoke all on public.order_status_events from public,anon,authenticated;
grant select on public.order_status_events to authenticated;
grant select,insert on public.order_status_events to service_role;
drop policy if exists staff_order_status_events on public.order_status_events;
create policy staff_order_status_events on public.order_status_events for select to authenticated
  using ((select public.staff_role()) in ('owner','fulfillment'));

create or replace function public.mips_order_status_log()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.order_status_events(order_id,status,created_at) values(new.id,new.status,coalesce(new.created_at,now()));
  elsif new.status is distinct from old.status then
    insert into public.order_status_events(order_id,status,previous_status,actor) values(new.id,new.status,old.status,(select auth.uid()));
  end if;
  return null;
end;
$$;
drop trigger if exists mips_order_status_log on public.orders;
create trigger mips_order_status_log after insert or update of status on public.orders
  for each row execute function public.mips_order_status_log();

insert into public.order_status_events(order_id,status,created_at,note)
  select o.id,'new',o.created_at,'import' from public.orders o
  where not exists (select 1 from public.order_status_events e where e.order_id=o.id);
insert into public.order_status_events(order_id,status,previous_status,note)
  select o.id,o.status,'new','import' from public.orders o
  where o.status<>'new' and not exists (select 1 from public.order_status_events e where e.order_id=o.id and e.status=o.status);

-- 5. Delivery details with the carrier's tracking link.
create or replace function public.set_order_delivery(p_id uuid,p_carrier text,p_tracking text,p_note text,p_url text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null or coalesce(public.staff_role(),'') not in ('owner','fulfillment')
  then raise exception 'forbidden'; end if;
  if length(coalesce(p_carrier,''))>100 or length(coalesce(p_tracking,''))>120 or length(coalesce(p_note,''))>500
    or (nullif(btrim(p_url),'') is not null and (btrim(p_url) !~ '^https://[^\s<>"]+$' or length(btrim(p_url))>500))
  then raise exception 'invalid_details'; end if;
  update public.orders set carrier_name=nullif(btrim(p_carrier),''),tracking_number=nullif(btrim(p_tracking),''),
    fulfillment_note=nullif(btrim(p_note),''),carrier_tracking_url=nullif(btrim(p_url),'') where id=p_id;
  return found;
end;
$$;
revoke all on function public.set_order_delivery(uuid,text,text,text,text) from public,anon;
grant execute on function public.set_order_delivery(uuid,text,text,text,text) to authenticated;

-- 6. Admin search: tracking code and any phone format.
create or replace function public.mips_order_search(p_query text,p_status text)
returns setof public.orders language sql stable security invoker set search_path='' as $$
  select o.* from public.orders o
  where (select public.staff_role()) in ('owner','fulfillment')
    and (p_status='' or o.status=p_status)
    and (p_query='' or strpos(lower(o.customer),lower(p_query))>0 or strpos(o.phone,p_query)>0
      or strpos(lower(o.city),lower(p_query))>0 or strpos(o.id::text,lower(ltrim(p_query,'#')))>0
      or strpos(lower(o.tracking_number),lower(p_query))>0
      or strpos(lower(o.tracking_code),lower(btrim(p_query)))>0
      or (public.mips_phone_key(p_query) is not null and public.mips_phone_key(o.phone)=public.mips_phone_key(p_query)));
$$;
revoke all on function public.mips_order_search(text,text) from public,anon;
grant execute on function public.mips_order_search(text,text) to authenticated;

-- 7. Customer lookup (server only): all orders of a phone, once the phone matches the given
-- tracking code or order reference. Returns no address, no phone and no internal notes.
create or replace function public.mips_track_orders(p_phone text,p_code text)
returns jsonb language sql stable security definer set search_path='' as $$
  with k as (select public.mips_phone_key(p_phone) as phone,upper(btrim(coalesce(p_code,''))) as code),
  owner as (
    select 1 from public.orders o,k
    where k.phone is not null and k.code<>'' and public.mips_phone_key(o.phone)=k.phone
      and (o.tracking_code=k.code or o.id::text=lower(k.code))
    limit 1
  ),
  mine as (
    select o.* from public.orders o,k
    where exists(select 1 from owner) and public.mips_phone_key(o.phone)=k.phone
    order by o.created_at desc,o.id desc limit 30
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',m.id,'tracking_code',m.tracking_code,'created_at',m.created_at,'status',m.status,
    'status_updated_at',m.status_updated_at,'customer',split_part(btrim(m.customer),' ',1),
    'total',m.total,'subtotal',m.subtotal,'shipping',m.shipping,'discount',m.discount,
    'carrier_name',m.carrier_name,'tracking_number',m.tracking_number,'carrier_tracking_url',m.carrier_tracking_url,
    'matched',(m.tracking_code=(select code from k) or m.id::text=lower((select code from k))),
    'items',(select coalesce(jsonb_agg(jsonb_build_object('sku',i.sku,'quantity',i.quantity,'price',i.price,
        'title',i.product_snapshot->'title','color',i.product_snapshot->'color','size',i.product_snapshot->>'size',
        'image',i.product_snapshot->>'image') order by i.sku),'[]'::jsonb) from public.order_items i where i.order_id=m.id),
    'events',(select coalesce(jsonb_agg(jsonb_build_object('status',e.status,'at',e.created_at) order by e.created_at,e.id),'[]'::jsonb)
        from public.order_status_events e where e.order_id=m.id)
  ) order by m.created_at desc,m.id desc),'[]'::jsonb) from mine m;
$$;
revoke all on function public.mips_track_orders(text,text) from public,anon,authenticated;
grant execute on function public.mips_track_orders(text,text) to service_role;
