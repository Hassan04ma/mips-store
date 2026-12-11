-- MIPS STORE v4 (part 2): customer account (addresses with default, returns and exchanges),
-- review replies and WhatsApp templates setting. Additive and backward compatible.

-- 1. Allow the WhatsApp templates setting.
alter table public.settings drop constraint if exists settings_allowed_keys;
alter table public.settings add constraint settings_allowed_keys
  check (key in ('contact','home','seo','studio_home','whatsapp_templates'));

-- 2. Addresses: label, phone and one default address per customer.
alter table public.customer_addresses
  add column if not exists label text not null default '' check (length(label)<=40),
  add column if not exists phone text not null default '' check (length(phone)<=25),
  add column if not exists is_default boolean not null default false,
  add column if not exists created_at timestamptz not null default now();
create unique index if not exists customer_addresses_one_default on public.customer_addresses(user_id) where is_default;

create or replace function public.set_default_address(p_id uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare uid uuid:=(select auth.uid());
begin
  if uid is null then return false; end if;
  update public.customer_addresses set is_default=false where user_id=uid and is_default and id<>p_id;
  update public.customer_addresses set is_default=true where user_id=uid and id=p_id;
  return found;
end;
$$;
revoke all on function public.set_default_address(uuid) from public,anon;
grant execute on function public.set_default_address(uuid) to authenticated;

-- 3. Returns and exchanges, within 7 days of delivery, for the customer's own delivered orders.
create table if not exists public.return_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('exchange','return')),
  reason text not null check (reason in ('size','defect','different','changed_mind','other')),
  details text not null default '' check (length(details)<=600),
  exchange_size text check (exchange_size is null or exchange_size ~ '^(3[5-9]|4[0-9])$'),
  status text not null default 'requested' check (status in ('requested','approved','rejected','completed')),
  staff_note text check (length(staff_note)<=400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists return_requests_one_open on public.return_requests(order_id) where status in ('requested','approved');
create index if not exists return_requests_user on public.return_requests(user_id,created_at desc);
alter table public.return_requests enable row level security;
revoke all on public.return_requests from public,anon,authenticated;
grant select,insert on public.return_requests to authenticated;
grant update(status,staff_note,updated_at) on public.return_requests to authenticated;
grant select on public.return_requests to service_role;

create or replace function public.can_request_return(p_order uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from public.orders o
    where o.id=p_order and o.customer_id=(select auth.uid()) and o.status='delivered'
      and coalesce(o.status_updated_at,o.created_at)>now()-interval '7 days');
$$;
revoke all on function public.can_request_return(uuid) from public,anon;
grant execute on function public.can_request_return(uuid) to authenticated;

drop policy if exists own_or_staff_returns on public.return_requests;
create policy own_or_staff_returns on public.return_requests for select to authenticated
  using (user_id=(select auth.uid()) or (select public.staff_role()) in ('owner','fulfillment'));
drop policy if exists customer_creates_return on public.return_requests;
create policy customer_creates_return on public.return_requests for insert to authenticated
  with check (user_id=(select auth.uid()) and status='requested' and staff_note is null and (select public.can_request_return(order_id)));
drop policy if exists staff_updates_return on public.return_requests;
create policy staff_updates_return on public.return_requests for update to authenticated
  using ((select public.staff_role()) in ('owner','fulfillment'))
  with check ((select public.staff_role()) in ('owner','fulfillment'));
drop trigger if exists mips_staff_audit on public.return_requests;
create trigger mips_staff_audit after insert or update or delete on public.return_requests
  for each row execute function public.log_mips_staff_change();

-- 4. Public reply from the store to a review.
alter table public.product_reviews
  add column if not exists reply text check (reply is null or length(reply) between 1 and 600),
  add column if not exists replied_at timestamptz;
grant update (reply, replied_at) on public.product_reviews to authenticated;

-- 5. Finance: purchase cost per SKU (owner only, never public), expense categories,
--    a default delivery cost per delivered order, and net profit by period.
create table if not exists public.product_costs (
  sku text primary key references public.variants(sku) on delete cascade,
  unit_cost_mad integer not null check (unit_cost_mad between 0 and 100000),
  updated_at timestamptz not null default now()
);
alter table public.product_costs enable row level security;
revoke all on public.product_costs from public,anon,authenticated;
grant select,insert,update,delete on public.product_costs to authenticated;
drop policy if exists owner_costs on public.product_costs;
create policy owner_costs on public.product_costs for all to authenticated
  using ((select public.staff_role())='owner') with check ((select public.staff_role())='owner');

create table if not exists public.finance_settings (
  id boolean primary key default true check (id),
  delivery_cost_per_order integer not null default 0 check (delivery_cost_per_order between 0 and 10000),
  return_cost_per_order integer not null default 0 check (return_cost_per_order between 0 and 10000),
  updated_at timestamptz not null default now()
);
insert into public.finance_settings(id) values (true) on conflict do nothing;
alter table public.finance_settings enable row level security;
revoke all on public.finance_settings from public,anon,authenticated;
grant select,update on public.finance_settings to authenticated;
drop policy if exists owner_finance_settings on public.finance_settings;
create policy owner_finance_settings on public.finance_settings for all to authenticated
  using ((select public.staff_role())='owner') with check ((select public.staff_role())='owner');

alter table public.store_expenses add column if not exists category text not null default 'other';
alter table public.store_expenses drop constraint if exists store_expenses_category_check;
alter table public.store_expenses add constraint store_expenses_category_check
  check (category in ('ads','delivery','stock','packaging','returns','salaries','tools','other'));

do $$ declare t text; begin
  foreach t in array array['product_costs','finance_settings'] loop
    execute format('drop trigger if exists mips_staff_audit on public.%I',t);
    execute format('create trigger mips_staff_audit after insert or update or delete on public.%I for each row execute function public.log_mips_staff_change()',t);
  end loop;
end $$;

create or replace function public.mips_finance_v2(p_from date,p_to date)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  d_from date:=coalesce(p_from,current_date-29); d_to date:=least(coalesce(p_to,current_date),d_from+730);
  s public.finance_settings; revenue bigint; delivered int; returned int; cogs bigint; missing int;
  by_cat jsonb; expenses bigint; delivery_est bigint; returns_est bigint; settled bigint; outstanding bigint; pipeline bigint; top jsonb;
begin
  if coalesce(public.staff_role(),'')<>'owner' then return null; end if;
  select * into s from public.finance_settings where id;
  select coalesce(sum(total),0),count(*) into revenue,delivered from public.orders
    where status='delivered' and created_at::date between d_from and d_to;
  select count(*) into returned from public.orders where status in ('returned','refunded') and created_at::date between d_from and d_to;
  select coalesce(sum(i.quantity*c.unit_cost_mad),0),count(*) filter (where c.sku is null) into cogs,missing
    from public.order_items i join public.orders o on o.id=i.order_id left join public.product_costs c on c.sku=i.sku
    where o.status='delivered' and o.created_at::date between d_from and d_to;
  select coalesce(jsonb_object_agg(category,amount),'{}'::jsonb),coalesce(sum(amount),0) into by_cat,expenses
    from (select category,sum(amount_mad) amount from public.store_expenses where incurred_on between d_from and d_to group by category) e;
  -- The per-order estimates are only used when no real expense of that kind was recorded (no double counting).
  delivery_est:=case when by_cat ? 'delivery' then 0 else delivered*coalesce(s.delivery_cost_per_order,0) end;
  returns_est:=case when by_cat ? 'returns' then 0 else returned*coalesce(s.return_cost_per_order,0) end;
  select coalesce(sum(amount_mad),0) into settled from public.cod_settlements where settled_at::date between d_from and d_to;
  select coalesce(sum(o.total),0) into outstanding from public.orders o where o.status='delivered'
    and not exists(select 1 from public.cod_settlements c where c.order_id=o.id);
  select coalesce(sum(total),0) into pipeline from public.orders
    where status in ('new','pending','confirmed','preparing','packed','shipped','out_for_delivery') and created_at::date between d_from and d_to;
  select coalesce(jsonb_agg(t order by t.revenue desc),'[]'::jsonb) into top from (
    select v.product,sum(i.quantity)::int as pairs,sum(i.quantity*i.price)::bigint as revenue
    from public.order_items i join public.orders o on o.id=i.order_id join public.variants v on v.sku=i.sku
    where o.status='delivered' and o.created_at::date between d_from and d_to group by v.product limit 10) t;
  return jsonb_build_object('from',d_from,'to',d_to,'revenue',revenue,'delivered',delivered,'returned',returned,
    'cogs',cogs,'missing_costs',missing,'gross_profit',revenue-cogs,'expenses',expenses,'by_category',by_cat,
    'delivery_estimate',delivery_est,'returns_estimate',returns_est,
    'net_profit',revenue-cogs-expenses-delivery_est-returns_est,
    'margin',case when revenue>0 then round((revenue-cogs-expenses-delivery_est-returns_est)*100.0/revenue,1) else 0 end,
    'average_order',case when delivered>0 then revenue/delivered else 0 end,
    'settled',settled,'outstanding',outstanding,'pipeline',pipeline,'top',top);
end;
$$;
revoke all on function public.mips_finance_v2(date,date) from public,anon;
grant execute on function public.mips_finance_v2(date,date) to authenticated;
