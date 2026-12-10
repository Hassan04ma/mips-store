-- Additive migration (20261210120000). Nothing is removed or rewritten.
--   * categories.image: optional cover image (public mips-media URL or /assets path) managed from the admin.
--   * product_reviews.author_name: optional display name typed by the customer with the review.
--   * staff (owner/catalog) may edit the rating, text and display name of a review; the existing
--     staff_moderate_review policy already limits UPDATE rows to those roles.

alter table public.categories add column if not exists image text;
alter table public.categories drop constraint if exists categories_image_length;
alter table public.categories add constraint categories_image_length check (image is null or length(image) <= 600);

alter table public.product_reviews add column if not exists author_name text;
alter table public.product_reviews drop constraint if exists product_reviews_author_name_length;
alter table public.product_reviews add constraint product_reviews_author_name_length
  check (author_name is null or length(author_name) <= 60);

grant update (approved, rating, body, author_name) on public.product_reviews to authenticated;
