-- MIPS STORE v4: product photo gallery and quantity offers (1 pair 220, 2 pairs 399, 3 pairs 499).
-- Additive and backward compatible: the live site keeps using products.media, mips_quote and
-- checkout_mips_order unchanged; the new storefront uses products.gallery and the *_v2 functions.

-- 1. Photo / video gallery per colour (main photo, hover photo, alt text in three languages).
alter table public.products add column if not exists gallery jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='products_gallery_array') then
    alter table public.products add constraint products_gallery_array check (gallery is null or (jsonb_typeof(gallery)='array' and jsonb_array_length(gallery)<=40));
  end if;
end $$;

-- 2. Quantity offers.
create table if not exists public.offers (
  code text primary key check (code ~ '^[a-z0-9-]{2,40}$'),
  title jsonb not null default '{}'::jsonb,
  tiers jsonb not null,
  products text[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  combine_with_coupons boolean not null default false,
  beyond text not null default 'repeat' check (beyond in ('repeat','single')),
  priority integer not null default 0,
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(tiers)='array' and jsonb_array_length(tiers) between 1 and 10),
  check (ends_at is null or starts_at is null or ends_at>starts_at)
);
alter table public.offers enable row level security;
revoke all on public.offers from public,anon,authenticated;
grant select,insert,update,delete on public.offers to authenticated;
grant select on public.offers to service_role;
drop policy if exists owner_offers on public.offers;
create policy owner_offers on public.offers for all to authenticated
  using ((select public.staff_role()) in ('owner','catalog'))
  with check ((select public.staff_role()) in ('owner','catalog'));
drop trigger if exists mips_staff_audit on public.offers;
create trigger mips_staff_audit after insert or update or delete on public.offers
  for each row execute function public.log_mips_staff_change();

-- Tiers are validated whenever they are written: quantities 2..20, totals 1..100000 MAD, unique quantities.
create or replace function public.mips_offer_validate()
returns trigger language plpgsql set search_path='' as $$
begin
  if exists (select 1 from jsonb_array_elements(new.tiers) t
             where jsonb_typeof(t->'qty')<>'number' or jsonb_typeof(t->'total')<>'number'
                or (t->>'qty')::numeric not between 2 and 20 or (t->>'total')::numeric not between 1 and 100000
                or (t->>'qty')::numeric<>floor((t->>'qty')::numeric) or (t->>'total')::numeric<>floor((t->>'total')::numeric))
     or (select count(distinct t->>'qty') from jsonb_array_elements(new.tiers) t)<>jsonb_array_length(new.tiers)
  then raise exception 'invalid_tiers'; end if;
  new.updated_at:=now();
  return new;
end;
$$;
drop trigger if exists mips_offer_validate on public.offers;
create trigger mips_offer_validate before insert or update on public.offers
  for each row execute function public.mips_offer_validate();

insert into public.offers(code,title,tiers,products,active,combine_with_coupons,beyond,priority)
values ('packs-2026',
  '{"fr":"Offre packs : 2 paires 399 MAD, 3 paires 499 MAD","ar":"عرض الأزواج: زوجان بـ399 درهم، 3 أزواج بـ499 درهم","en":"Pack offer: 2 pairs 399 MAD, 3 pairs 499 MAD"}',
  '[{"qty":2,"total":399},{"qty":3,"total":499}]','{noir,marron,gris,olive,beige}',true,false,'repeat',10)
on conflict (code) do nothing;
alter table public.orders add column if not exists offer_code text check (length(offer_code)<=40);

-- 3. Best offer for a basket. p_lines: [{sku,qty,price,product}] already priced from the database.
create or replace function public.mips_offer_discount(p_lines jsonb)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  offer public.offers;
  units integer[];
  best integer[];
  n integer;
  q integer;
  total integer;
  tier jsonb;
  list_total integer;
  used_bundles integer[];
  price_sum integer;
begin
  select * into offer from public.offers o
  where o.active and (o.starts_at is null or o.starts_at<=now()) and (o.ends_at is null or o.ends_at>now())
  order by o.priority desc,o.code limit 1;
  if not found then return jsonb_build_object('discount',0); end if;

  -- One entry per pair, most expensive first, only for products included in the offer.
  select coalesce(array_agg(l.price order by l.price desc),'{}') into units
  from jsonb_to_recordset(p_lines) as l(sku text,qty integer,price integer,product text)
  cross join lateral generate_series(1,l.qty) as g(i)
  where cardinality(offer.products)=0 or l.product=any(offer.products);
  n:=coalesce(array_length(units,1),0);
  if n<2 then return jsonb_build_object('discount',0,'offer',offer.code); end if;

  -- best[i]: cheapest price for the first i pairs. 'single' allows at most one pack.
  best:=array_fill(0,array[n+1]);
  used_bundles:=array_fill(0,array[n+1]);
  for i in 1..n loop
    best[i+1]:=best[i]+units[i];
    used_bundles[i+1]:=used_bundles[i];
    for tier in select * from jsonb_array_elements(offer.tiers) loop
      q:=(tier->>'qty')::int; total:=(tier->>'total')::int;
      if q<=i and (offer.beyond='repeat' or used_bundles[i-q+1]=0) then
        select coalesce(sum(u),0) into price_sum from unnest(units[i-q+1:i]) u;
        if total<price_sum and best[i-q+1]+total<best[i+1] then
          best[i+1]:=best[i-q+1]+total;
          used_bundles[i+1]:=used_bundles[i-q+1]+1;
        end if;
      end if;
    end loop;
  end loop;
  select coalesce(sum(u),0) into list_total from unnest(units) u;
  return jsonb_build_object('discount',greatest(0,list_total-best[n+1]),'offer',offer.code,'title',offer.title,
    'combine_with_coupons',offer.combine_with_coupons,'pairs',n);
end;
$$;
revoke all on function public.mips_offer_discount(jsonb) from public,anon,authenticated;
grant execute on function public.mips_offer_discount(jsonb) to service_role;

create or replace function public.mips_checkout_totals_v2(p_lines jsonb,p_coupon text)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  delivery public.shipping; subtotal integer; offer jsonb; offer_amount integer; coupon_percent integer;
  coupon_amount integer:=0; shipping_amount integer; after_discount integer;
begin
  select coalesce(sum(l.price*l.qty),0) into subtotal from jsonb_to_recordset(p_lines) as l(sku text,qty integer,price integer,product text);
  offer:=public.mips_offer_discount(p_lines);
  offer_amount:=coalesce((offer->>'discount')::int,0);
  if coalesce(p_coupon,'')<>'' then
    select percent into coupon_percent from public.coupons where code=p_coupon and active;
    if not found then raise exception 'coupon_invalid'; end if;
    if offer_amount>0 and not coalesce((offer->>'combine_with_coupons')::boolean,false) then raise exception 'coupon_not_combinable'; end if;
    coupon_amount:=floor((subtotal-offer_amount)::numeric*coupon_percent/100)::int;
  end if;
  after_discount:=subtotal-offer_amount-coupon_amount;
  select * into delivery from public.shipping where code='morocco' and active;
  if not found then raise exception 'delivery_unavailable'; end if;
  shipping_amount:=case when delivery.free_from is not null and after_discount>=delivery.free_from then 0 else delivery.fee end;
  return jsonb_build_object('subtotal',subtotal,'offer_discount',offer_amount,'coupon_discount',coupon_amount,
    'discount',offer_amount+coupon_amount,'shipping',shipping_amount,'total',after_discount+shipping_amount,
    'offer',case when offer_amount>0 then offer->>'offer' end,'offer_title',case when offer_amount>0 then offer->'title' end,
    'pairs',coalesce((offer->>'pairs')::int,0));
end;
$$;
revoke all on function public.mips_checkout_totals_v2(jsonb,text) from public,anon,authenticated;
grant execute on function public.mips_checkout_totals_v2(jsonb,text) to service_role;

create or replace function public.mips_priced_lines(p_items jsonb)
returns jsonb language plpgsql stable set search_path='' as $$
declare lines jsonb; matched integer;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 25 then raise exception 'invalid'; end if;
  select count(*),coalesce(jsonb_agg(jsonb_build_object('sku',v.sku,'qty',x.qty,'price',v.price,'product',v.product)),'[]')
  into matched,lines
  from jsonb_to_recordset(p_items) x(sku text,qty integer)
  join public.variants v on v.sku=x.sku and v.active and v.stock>=x.qty
  join public.products p on p.slug=v.product and p.active
  join public.categories c on c.slug=p.category and c.active
  where x.qty between 1 and 10;
  if matched<>jsonb_array_length(p_items) then raise exception 'stock_unavailable'; end if;
  return lines;
end;
$$;
revoke all on function public.mips_priced_lines(jsonb) from public,anon,authenticated;
grant execute on function public.mips_priced_lines(jsonb) to service_role;

create or replace function public.mips_quote_v2(p_items jsonb,p_coupon text)
returns jsonb language sql stable set search_path='' as $$
  select public.mips_checkout_totals_v2(public.mips_priced_lines(p_items),p_coupon);
$$;
revoke all on function public.mips_quote_v2(jsonb,text) from public,anon,authenticated;
grant execute on function public.mips_quote_v2(jsonb,text) to service_role;

-- 4. Checkout with offers: same guarantees as checkout_mips_order (idempotency, stock locks, rate limit).
create or replace function public.checkout_mips_order_v2(
  p_id uuid,p_hash text,p_customer text,p_phone text,p_city text,p_address text,
  p_notes text,p_items jsonb,p_expected int,p_user uuid,p_coupon text
) returns jsonb language plpgsql set search_path='' as $$
declare
  prior public.orders;
  line record;
  item record;
  purchased jsonb:='[]';
  lines jsonb:='[]';
  totals jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
  select * into prior from public.orders where id=p_id;
  if found then
    if prior.request_hash is distinct from p_hash then raise exception 'idempotency_conflict'; end if;
    return jsonb_build_object('id',prior.id,'total',prior.total,'shipping',prior.shipping,'subtotal',prior.subtotal,'discount',prior.discount,'tracking_code',prior.tracking_code);
  end if;

  if p_hash is null or p_customer is null or length(btrim(p_customer)) not between 2 and 120
      or p_phone is null or p_phone !~ '^0[5-7][0-9]{8}$'
      or p_city is null or length(btrim(p_city)) not between 2 and 80
      or p_address is null or length(btrim(p_address)) not between 5 and 240
      or length(coalesce(p_notes,'')) > 400 or p_expected is null or p_expected < 1
      or jsonb_typeof(p_items) is distinct from 'array'
  then raise exception 'invalid'; end if;
  if jsonb_array_length(p_items) not between 1 and 25 then raise exception 'invalid'; end if;
  if (select count(distinct sku) from jsonb_to_recordset(p_items) as x(sku text,qty integer))<>jsonb_array_length(p_items)
  then raise exception 'invalid'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_phone,1));
  if (select count(*) from public.orders where phone=p_phone and created_at>now()-interval '10 minutes')>=3
  then raise exception 'rate_limited'; end if;

  for line in select * from jsonb_to_recordset(p_items) as x(sku text,qty integer) order by sku loop
    if line.qty is null or line.qty not between 1 and 10 then raise exception 'invalid'; end if;
    select v.price,v.stock,v.color,v.size,v.product,p.title,
      coalesce(
        (select g->>'thumb' from jsonb_array_elements(case when jsonb_typeof(p.gallery)='array' then p.gallery else '[]'::jsonb end) g
          where g->>'kind'='image' order by (g->>'main')::boolean desc nulls last limit 1),
        (select url from jsonb_array_elements_text(p.media) with ordinality as m(url,position)
          where m.url ~* '\.(png|jpg|jpeg|webp)(\?.*)?$' order by m.position limit 1)) as image
    into item
    from public.variants v join public.products p on p.slug=v.product join public.categories c on c.slug=p.category
    where v.sku=line.sku and v.active and p.active and c.active
    for update of v for share of p,c;
    if not found or item.stock<line.qty then raise exception 'stock_unavailable'; end if;
    lines:=lines||jsonb_build_object('sku',line.sku,'qty',line.qty,'price',item.price,'product',item.product);
    purchased:=purchased||jsonb_build_object('sku',line.sku,'qty',line.qty,'price',item.price,
      'snapshot',jsonb_build_object('title',item.title,'color',item.color,'size',item.size,'image',item.image));
  end loop;

  totals:=public.mips_checkout_totals_v2(lines,p_coupon);
  if p_expected<>(totals->>'total')::int then raise exception 'price_changed'; end if;
  insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total,customer_id,coupon_code,offer_code)
    values(p_id,p_hash,btrim(p_customer),p_phone,btrim(p_city),btrim(p_address),coalesce(btrim(p_notes),''),(totals->>'subtotal')::int,
      (totals->>'shipping')::int,(totals->>'discount')::int,(totals->>'total')::int,p_user,nullif(p_coupon,''),totals->>'offer');
  insert into public.order_items(order_id,sku,quantity,price,product_snapshot)
    select p_id,sku,qty,price,snapshot from jsonb_to_recordset(purchased) as x(sku text,qty integer,price integer,snapshot jsonb);
  update public.variants v set stock=v.stock-x.qty
    from jsonb_to_recordset(purchased) as x(sku text,qty integer) where v.sku=x.sku;
  return totals||jsonb_build_object('id',p_id,'tracking_code',(select tracking_code from public.orders where id=p_id));
end;
$$;
revoke all on function public.checkout_mips_order_v2(uuid,text,text,text,text,text,text,jsonb,int,uuid,text) from public,anon,authenticated;
grant execute on function public.checkout_mips_order_v2(uuid,text,text,text,text,text,text,jsonb,int,uuid,text) to service_role;
