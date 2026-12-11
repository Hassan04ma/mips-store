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
