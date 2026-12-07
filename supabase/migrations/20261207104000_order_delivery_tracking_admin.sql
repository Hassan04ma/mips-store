-- Preview fulfillment fields; RLS remains enabled.
alter table public.orders
  add column if not exists carrier_name text,
  add column if not exists tracking_number text,
  add column if not exists fulfillment_note text;
alter table public.orders
  add constraint orders_carrier_name_length check (carrier_name is null or length(carrier_name) <= 100),
  add constraint orders_tracking_number_length check (tracking_number is null or length(tracking_number) <= 120),
  add constraint orders_fulfillment_note_length check (fulfillment_note is null or length(fulfillment_note) <= 500);
create or replace function public.set_order_delivery(p_id uuid,p_carrier text,p_tracking text,p_note text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.staff_role(),'') not in ('owner','fulfillment') then raise exception 'forbidden'; end if;
  if length(coalesce(p_carrier,'')) > 100 or length(coalesce(p_tracking,'')) > 120 or length(coalesce(p_note,'')) > 500 then raise exception 'invalid_details'; end if;
  update public.orders set carrier_name=nullif(btrim(p_carrier),''),
    tracking_number=nullif(btrim(p_tracking),''),
    fulfillment_note=nullif(btrim(p_note),'')
  where id=p_id;
  return found;
end;
$$;
revoke all on function public.set_order_delivery(uuid,text,text,text) from public,anon;
grant execute on function public.set_order_delivery(uuid,text,text,text) to authenticated;