create function public.change_order_status(p_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path='' as $$
declare previous text;
begin
  if coalesce(public.staff_role(),'') not in ('owner','fulfillment') then raise exception 'forbidden'; end if;
  select status into previous from public.orders where id=p_id for update;
  if previous is null then return false; end if;
  if previous=p_status then return true; end if;
  if not ((previous='new' and p_status in ('confirmed','cancelled')) or
          (previous='confirmed' and p_status in ('shipped','cancelled')) or
          (previous='shipped' and p_status='delivered') or
          (previous='delivered' and p_status='returned')) then return false; end if;
  if p_status in ('cancelled','returned') then
    perform v.sku from public.variants v join public.order_items i using(sku) where i.order_id=p_id order by v.sku for update of v;
    update public.variants v set stock=v.stock+i.quantity from public.order_items i where i.order_id=p_id and i.sku=v.sku;
  end if;
  update public.orders set status=p_status where id=p_id;
  return true;
end; $$;
revoke all on function public.change_order_status(uuid,text) from public,anon;
grant execute on function public.change_order_status(uuid,text) to authenticated;

create function public.checkout_cod(p_id uuid,p_hash text,p_customer text,p_phone text,p_city text,p_address text,
 p_notes text,p_items jsonb,p_coupon text,p_expected int)
returns jsonb language plpgsql set search_path='' as $$
declare prior public.orders; zone public.shipping; line record; v public.variants;
  subtotal int:=0; fee int; discount int:=0; coupon_percent int; total int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
  select * into prior from public.orders where id=p_id;
  if found then
    if prior.request_hash<>p_hash then raise exception 'idempotency_conflict'; end if;
    return jsonb_build_object('id',prior.id,'total',prior.total,'shipping',prior.shipping);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_phone,1));
  if (select count(*) from public.orders where phone=p_phone and created_at>now()-interval '10 minutes')>=3 then raise exception 'rate_limited'; end if;
  select * into zone from public.shipping where code=p_city and active for share;
  if not found then raise exception 'shipping_unavailable'; end if;
  for line in select * from jsonb_to_recordset(p_items) as x(sku text,qty int) order by sku loop
    select a.* into v from public.variants a
      join public.products p on p.slug=a.product join public.categories c on c.slug=p.category
      where a.sku=line.sku and a.active and p.active and c.active for update of a for share of p,c;
    if not found or v.stock<line.qty then raise exception 'stock_unavailable'; end if;
    subtotal:=subtotal+v.price*line.qty;
  end loop;
  if p_coupon<>'' then
    select percent into coupon_percent from public.coupons where code=p_coupon and active for share;
    if not found then raise exception 'invalid_coupon'; end if;
    discount:=subtotal*coupon_percent/100;
  end if;
  fee:=case when zone.free_from is not null and subtotal>=zone.free_from then 0 else zone.fee end;
  total:=subtotal-discount+fee;
  if p_expected<>total then raise exception 'price_changed'; end if;
  insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total)
  values(p_id,p_hash,p_customer,p_phone,p_city,p_address,p_notes,subtotal,fee,discount,total);
  insert into public.order_items(order_id,sku,quantity,price)
  select p_id,a.sku,x.qty,a.price from jsonb_to_recordset(p_items) as x(sku text,qty int) join public.variants a using(sku);
  update public.variants a set stock=a.stock-x.qty from jsonb_to_recordset(p_items) as x(sku text,qty int) where a.sku=x.sku;
  return jsonb_build_object('id',p_id,'total',total,'shipping',fee);
end; $$;
revoke all on function public.checkout_cod(uuid,text,text,text,text,text,text,jsonb,text,int) from public,anon,authenticated;
grant execute on function public.checkout_cod(uuid,text,text,text,text,text,text,jsonb,text,int) to service_role;
