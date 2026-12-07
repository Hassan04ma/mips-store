create table public.staff (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','catalog','fulfillment'))
);
create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,80}$'),
  title jsonb not null,
  active boolean not null default false
);
create table public.products (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,80}$'),
  category text not null references public.categories(slug),
  title jsonb not null,
  description jsonb not null,
  media jsonb not null default '[]',
  active boolean not null default false
);
create table public.variants (
  sku text primary key check (sku ~ '^[A-Za-z0-9-]{1,80}$'),
  product text not null references public.products(slug),
  color jsonb not null,
  size int not null check(size between 15 and 60),
  price int not null check(price between 1 and 100000),
  old_price int check(old_price > price and old_price <= 100000),
  stock int not null default 0 check(stock between 0 and 1000000),
  active boolean not null default false
);
create table public.shipping (
  code text primary key check (code ~ '^[a-z0-9-]{1,80}$'),
  city jsonb not null,
  fee int not null check (fee between 0 and 1000),
  free_from int check(free_from > 0),
  active boolean not null default false
);
create table public.coupons (
  code text primary key check(code ~ '^[A-Z0-9-]{3,32}$'),
  percent int not null check(percent between 1 and 90),
  active boolean not null default false
);
create table public.settings (
  key text primary key check(key in ('contact','home')),
  value jsonb not null
);
create table public.orders (
  id uuid primary key,
  request_hash text not null,
  created_at timestamptz not null default now(),
  customer text not null,
  phone text not null,
  city text not null,
  address text not null,
  notes text not null,
  subtotal int not null,
  shipping int not null,
  discount int not null,
  total int not null,
  status text not null default 'new' check(status in ('new','confirmed','shipped','delivered','cancelled','returned'))
);
create index orders_phone_recent on public.orders(phone,created_at desc);
create table public.order_items (
  order_id uuid references public.orders(id) on delete cascade,
  sku text references public.variants(sku),
  quantity int not null check(quantity between 1 and 10),
  price int not null,
  primary key(order_id,sku)
);
create table public.request_limits (
  actor text not null,
  bucket bigint not null,
  count int not null,
  primary key(actor,bucket)
);
create index request_limits_bucket on public.request_limits(bucket);
create function public.staff_role() returns text
language sql stable security definer set search_path='' as $$
select role from public.staff where id=(select auth.uid());
$$;
revoke all on function public.staff_role() from public, anon;
grant execute on function public.staff_role() to authenticated;
do $$
declare table_name text;
begin
  foreach table_name in array array['staff','categories','products','variants','shipping','coupons','settings','orders','order_items','request_limits'] loop
    execute format('alter table public.%I enable row level security',table_name);
    execute format('revoke all on public.%I from anon, authenticated',table_name);
  end loop;
  foreach table_name in array array['categories','products','variants','coupons','settings'] loop
    execute format('grant select, insert, update on public.%I to authenticated',table_name);
    execute format('create policy staff_catalog on public.%I for all to authenticated using ((select public.staff_role()) in (''owner'',''catalog'')) with check ((select public.staff_role()) in (''owner'',''catalog''))',table_name);
  end loop;
end; $$;
grant select,insert,update on public.shipping to authenticated;
create policy staff_shipping on public.shipping for all to authenticated
using ((select public.staff_role()) in ('owner','fulfillment')) with check ((select public.staff_role()) in ('owner','fulfillment'));
grant select on public.orders, public.order_items to authenticated;
create policy staff_orders on public.orders for select to authenticated using ((select public.staff_role()) in ('owner','fulfillment'));
create policy staff_order_items on public.order_items for select to authenticated using ((select public.staff_role()) in ('owner','fulfillment'));
grant select,insert,update,delete on public.staff to authenticated;
create policy owner_staff on public.staff for all to authenticated using ((select public.staff_role())='owner') with check ((select public.staff_role())='owner');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('mips-media','mips-media',true,30000000,array['image/jpeg','image/webp','image/png','video/mp4','video/webm'])
on conflict(id) do nothing;
create policy mips_media_insert on storage.objects for insert to authenticated
with check(bucket_id='mips-media' and (select public.staff_role()) in ('owner','catalog'));
create function public.consume_store_limit(p_actor text,p_limit int) returns boolean
language plpgsql set search_path='' as $$
declare n int; b bigint:=floor(extract(epoch from now())/600);
begin
  delete from public.request_limits where bucket<b-6;
  insert into public.request_limits values(p_actor,b,1)
  on conflict(actor,bucket) do update set count=public.request_limits.count+1 returning count into n;
  return n<=p_limit;
end; $$;
revoke all on function public.consume_store_limit(text,int) from public,anon,authenticated;
grant execute on function public.consume_store_limit(text,int) to service_role;
