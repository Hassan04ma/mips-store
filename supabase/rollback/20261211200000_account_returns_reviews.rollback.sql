-- Rollback of supabase/migrations/20261211200000_account_returns_reviews.sql (run only if the migration must be undone).
-- Backup of the touched tables taken on 2026-12-11 before any application: schema mips_backup (*_20261211).
-- Data created after the migration in the new objects (return requests, product costs, review replies,
-- address labels/phones/defaults, expense categories) is lost by this rollback: export it first if needed.
begin;
drop function if exists public.mips_finance_v2(date,date);
drop table if exists public.finance_settings;
drop table if exists public.product_costs;
alter table public.store_expenses drop constraint if exists store_expenses_category_check;
alter table public.store_expenses drop column if exists category;
alter table public.product_reviews drop column if exists replied_at, drop column if exists reply;
drop table if exists public.return_requests;
drop function if exists public.can_request_return(uuid);
drop function if exists public.set_default_address(uuid);
drop index if exists public.customer_addresses_one_default;
alter table public.customer_addresses drop column if exists created_at, drop column if exists is_default, drop column if exists phone, drop column if exists label;
delete from public.settings where key='whatsapp_templates';
alter table public.settings drop constraint if exists settings_allowed_keys;
alter table public.settings add constraint settings_allowed_keys check (key in ('contact','home','seo','studio_home'));
delete from supabase_migrations.schema_migrations where name='account_returns_reviews';
commit;
