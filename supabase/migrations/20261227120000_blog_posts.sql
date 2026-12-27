-- Blog articles written in the admin (Actualités). Additive only: one new table, no change to existing data.
-- The first articles live in lib/blog.ts; a row with the same slug replaces the built-in article.

create table if not exists public.blog_posts (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  title jsonb not null check (length(btrim(title->>'fr')) between 1 and 160 and title ?& array['fr','ar','en']),
  excerpt jsonb not null default '{"fr":"","ar":"","en":""}'::jsonb check (excerpt ?& array['fr','ar','en']),
  body jsonb not null check (length(btrim(body->>'fr')) between 1 and 30000 and body ?& array['fr','ar','en']),
  image text not null default '' check (length(image) <= 600),
  image_alt jsonb not null default '{"fr":"","ar":"","en":""}'::jsonb check (image_alt ?& array['fr','ar','en']),
  active boolean not null default false,
  published_on date not null default current_date,
  updated_at timestamptz not null default now()
);

alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from public, anon, authenticated;
grant select, insert, update, delete on public.blog_posts to authenticated;
-- The storefront reads articles on the server only.
grant select on public.blog_posts to service_role;

drop policy if exists staff_blog_posts on public.blog_posts;
create policy staff_blog_posts on public.blog_posts for all to authenticated
  using ((select public.staff_role()) in ('owner','catalog'))
  with check ((select public.staff_role()) in ('owner','catalog'));

drop trigger if exists mips_staff_audit on public.blog_posts;
create trigger mips_staff_audit after insert or update or delete on public.blog_posts
  for each row execute function public.log_mips_staff_change();
