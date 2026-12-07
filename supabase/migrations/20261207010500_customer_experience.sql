alter table public.orders add column customer_id uuid references auth.users(id) on delete set null;
create index mips_orders_customer_idx on public.orders(customer_id,created_at desc);
create policy own_order on public.orders for select to authenticated using (customer_id=(select auth.uid()));
create policy own_order_items on public.order_items for select to authenticated using
  (exists(select 1 from public.orders o where o.id=order_id and o.customer_id=(select auth.uid())));
grant update(customer_id) on public.orders to service_role;

create table public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check(length(name)<=120),
  phone text not null default '' check(length(phone)<=25)
);
create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  city text not null check(length(city) between 2 and 80),
  address text not null check(length(address) between 5 and 240)
);
create index mips_customer_addresses_idx on public.customer_addresses(user_id);
create table public.customer_wishlist (
  user_id uuid references auth.users(id) on delete cascade,
  product text references public.products(slug) on delete cascade,
  primary key(user_id,product)
);
do $$ declare t text; begin
  foreach t in array array['customer_profiles','customer_addresses','customer_wishlist'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon,authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
    execute format('create policy customer_owns_row on public.%I for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',t);
  end loop;
end $$;

create table public.store_pages (
  slug text primary key,
  title jsonb not null,
  body jsonb not null,
  approved boolean not null default false
);
alter table public.store_pages enable row level security;
revoke all on public.store_pages from anon,authenticated;
grant select on public.store_pages to service_role;
grant select,insert,update on public.store_pages to authenticated;
create policy owner_pages on public.store_pages for all to authenticated using ((select public.staff_role())='owner') with check ((select public.staff_role())='owner');

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product text not null references public.products(slug) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (length(body) between 3 and 800),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique(user_id,product)
);
alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon,authenticated;
grant select,insert on public.product_reviews to authenticated;
grant update(approved) on public.product_reviews to authenticated;
grant select on public.product_reviews to service_role;
create policy own_or_staff_review on public.product_reviews for select to authenticated using (user_id=(select auth.uid()) or (select public.staff_role()) in ('owner','catalog'));
create function public.can_review_product(p_product text) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.orders o join public.order_items i on i.order_id=o.id
    join public.variants v on v.sku=i.sku where o.customer_id=(select auth.uid()) and o.status='delivered' and v.product=p_product);
$$;
revoke all on function public.can_review_product(text) from public,anon;
grant execute on function public.can_review_product(text) to authenticated;
create policy delivered_customer_review on public.product_reviews for insert to authenticated with check (
  user_id=(select auth.uid()) and approved=false and (select public.can_review_product(product))
);
create policy staff_moderate_review on public.product_reviews for update to authenticated
using ((select public.staff_role()) in ('owner','catalog')) with check ((select public.staff_role()) in ('owner','catalog'));

alter table public.products add column featured boolean not null default false;
alter table public.products add column new_arrival boolean not null default false;
alter table public.shipping add column estimate jsonb;
alter table public.settings add constraint settings_allowed_keys check(key in ('contact','home','seo')) not valid;
-- The earlier unnamed key constraint is settings_key_check.
alter table public.settings drop constraint settings_key_check;
alter table public.settings validate constraint settings_allowed_keys;

create function public.checkout_customer(p_id uuid,p_hash text,p_customer text,p_phone text,p_city text,p_address text,
 p_notes text,p_items jsonb,p_coupon text,p_expected int,p_user uuid)
returns jsonb language plpgsql set search_path='' as $$
declare receipt jsonb;
begin
  receipt:=public.checkout_cod(p_id,p_hash,p_customer,p_phone,p_city,p_address,p_notes,p_items,p_coupon,p_expected);
  update public.orders set customer_id=p_user where id=p_id and customer_id is null;
  return receipt;
end; $$;
revoke all on function public.checkout_customer(uuid,text,text,text,text,text,text,jsonb,text,int,uuid) from public,anon,authenticated;
grant execute on function public.checkout_customer(uuid,text,text,text,text,text,text,jsonb,text,int,uuid) to service_role;

create policy staff_list_mips_media on storage.objects for select to authenticated
  using (bucket_id='mips-media' and (select public.staff_role()) in ('owner','catalog'));
