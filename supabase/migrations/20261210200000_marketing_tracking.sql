-- Marketing & Tracking settings (Meta Pixel + Conversions API, TikTok Pixel, GA4, GTM).
-- Additive only: two new tables, no change to existing data or policies.

create table if not exists public.marketing_tracking (
  id boolean primary key default true check (id),
  meta_pixel_id text check (meta_pixel_id ~ '^[0-9]{10,20}$'),
  meta_enabled boolean not null default false,
  meta_capi_enabled boolean not null default false,
  meta_test_event_code text check (meta_test_event_code ~ '^[A-Za-z0-9]{4,32}$'),
  tiktok_pixel_id text check (tiktok_pixel_id ~ '^[A-Z0-9]{10,30}$'),
  tiktok_enabled boolean not null default false,
  ga4_measurement_id text check (ga4_measurement_id ~ '^G-[A-Z0-9]{4,16}$'),
  ga4_enabled boolean not null default false,
  gtm_container_id text check (gtm_container_id ~ '^GTM-[A-Z0-9]{4,12}$'),
  gtm_enabled boolean not null default false,
  consent_required boolean not null default true,
  advanced_matching boolean not null default false,
  last_test jsonb,
  updated_at timestamptz not null default now()
);

-- Server-side secrets (Conversions API access token), stored AES-256-GCM encrypted by the
-- application. Not readable by anon or authenticated users; only the service role touches it.
create table if not exists public.marketing_secrets (
  name text primary key check (name in ('meta_capi_token')),
  ciphertext text not null check (length(ciphertext) between 20 and 4096),
  hint text not null default '' check (length(hint) <= 8),
  updated_at timestamptz not null default now()
);

alter table public.marketing_tracking enable row level security;
alter table public.marketing_secrets enable row level security;
revoke all on public.marketing_tracking from public, anon, authenticated;
revoke all on public.marketing_secrets from public, anon, authenticated;

grant select, insert, update, delete on public.marketing_tracking to authenticated;
drop policy if exists owner_marketing_tracking on public.marketing_tracking;
create policy owner_marketing_tracking on public.marketing_tracking for all to authenticated
  using ((select public.staff_role()) = 'owner')
  with check ((select public.staff_role()) = 'owner');

-- The storefront reads the public IDs server-side and the server writes the encrypted token.
grant select, insert, update, delete on public.marketing_tracking to service_role;
grant select, insert, update, delete on public.marketing_secrets to service_role;

drop trigger if exists mips_staff_audit on public.marketing_tracking;
create trigger mips_staff_audit after insert or update or delete on public.marketing_tracking
  for each row execute function public.log_mips_staff_change();

insert into public.marketing_tracking (id) values (true) on conflict (id) do nothing;
