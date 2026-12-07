-- New Supabase projects can opt out of automatic Data API grants.
-- Checkout locks active catalog and shipping rows while validating totals.
grant select on public.categories, public.products, public.variants, public.shipping,
  public.coupons, public.settings, public.orders to service_role;
grant select, insert on public.order_items to service_role;
grant insert on public.orders to service_role;
grant update on public.variants to service_role;
grant update (active) on public.categories, public.products, public.shipping, public.coupons to service_role;
grant select, insert, update, delete on public.request_limits to service_role;
