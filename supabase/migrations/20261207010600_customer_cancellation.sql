create function public.cancel_customer_order(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid()); order_status text;
begin
  if uid is null then return false; end if;
  select status into order_status from public.orders where id=p_id and customer_id=uid for update;
  if order_status is distinct from 'new' then return false; end if;
  perform v.sku from public.variants v join public.order_items i using(sku)
    where i.order_id=p_id order by v.sku for update of v;
  update public.variants v set stock=v.stock+i.quantity from public.order_items i where i.order_id=p_id and i.sku=v.sku;
  update public.orders set status='cancelled' where id=p_id;
  return true;
end; $$;
revoke all on function public.cancel_customer_order(uuid) from public,anon;
grant execute on function public.cancel_customer_order(uuid) to authenticated;
