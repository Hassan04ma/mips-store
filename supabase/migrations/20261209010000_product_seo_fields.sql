-- Additive catalogue metadata; preserves product data, stock and orders.
alter table public.products add column if not exists seo_title jsonb not null default '{"fr":"","ar":"","en":""}'::jsonb;
alter table public.products add column if not exists seo_description jsonb not null default '{"fr":"","ar":"","en":""}'::jsonb;
alter table public.products add column if not exists tags text[] not null default '{}'::text[];
