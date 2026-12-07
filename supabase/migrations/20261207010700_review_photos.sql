alter table public.product_reviews add column photo_path text;
alter table public.product_reviews add constraint review_photo_owner_path check (
  photo_path is null or (
    split_part(photo_path,'/',1)=user_id::text and
    photo_path ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$'
  )
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('mips-review-photos','mips-review-photos',false,700000,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
