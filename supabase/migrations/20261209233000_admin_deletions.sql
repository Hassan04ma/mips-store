-- Additive admin moderation tools (20261209233000).
-- Nothing is deleted by this migration. It only adds:
--   * public.deleted_orders: a backup snapshot of every order removed from the admin,
--   * public.mips_delete_orders(): owner-only deletion with optional stock restoration,
--   * delete permission on product_reviews for staff who already moderate reviews.

create table if not exists public.deleted_orders (
  id uuid primary key,
  deleted_at timestamptz not null default now(),
  deleted_by uuid not null,
  restocked boolean not null default false,
  snapshot jsonb not null
);
alter table public.deleted_orders enable row level security;
revoke all on public.deleted_orders from public,anon,authenticated;
grant select on public.deleted_orders to authenticated;
drop policy if exists owner_deleted_orders on public.deleted_orders;
create policy owner_deleted_orders on public.deleted_orders for select to authenticated
  using ((select public.staff_role())='owner');

-- Deletes up to 200 orders at once. Only the store owner may call it.
-- Each order is copied (with its items and any COD settlement) into deleted_orders first.
-- When p_restock is true, items of orders whose stock is still reserved are put back in stock.
-- Orders that are cancelled, returned or refused already had their stock restored, so they are never restocked twice.
create or replace function public.mips_delete_orders(p_ids uuid[],p_restock boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=(select auth.uid());
  removed integer;
  restock boolean:=coalesce(p_restock,false);
begin
  if actor is null or coalesce(public.staff_role(),'')<>'owner' then raise exception 'forbidden'; end if;
  if p_ids is null or cardinality(p_ids)=0 then return 0; end if;
  if cardinality(p_ids)>200 then raise exception 'too_many_orders'; end if;

  perform 1 from public.orders where id=any(p_ids) order by id for update;

  insert into public.deleted_orders(id,deleted_by,restocked,snapshot)
  select o.id,actor,restock and o.status not in ('cancelled','returned','refused'),
    to_jsonb(o)||jsonb_build_object(
      'order_items',coalesce((select jsonb_agg(to_jsonb(i) order by i.sku) from public.order_items i where i.order_id=o.id),'[]'::jsonb),
      'cod_settlement',(select to_jsonb(s) from public.cod_settlements s where s.order_id=o.id))
  from public.orders o where o.id=any(p_ids)
  on conflict (id) do update set deleted_at=excluded.deleted_at,deleted_by=excluded.deleted_by,
    restocked=excluded.restocked,snapshot=excluded.snapshot;

  if restock then
    perform v.sku from public.variants v
      join public.order_items i on i.sku=v.sku
      join public.orders o on o.id=i.order_id
      where o.id=any(p_ids) and o.status not in ('cancelled','returned','refused')
      order by v.sku for update of v;
    update public.variants v set stock=least(1000000,v.stock+x.qty)
    from (
      select i.sku,sum(i.quantity)::int as qty
      from public.order_items i join public.orders o on o.id=i.order_id
      where o.id=any(p_ids) and o.status not in ('cancelled','returned','refused')
      group by i.sku
    ) x
    where v.sku=x.sku;
  end if;

  delete from public.cod_settlements where order_id=any(p_ids);
  delete from public.orders where id=any(p_ids);
  get diagnostics removed=row_count;
  return removed;
end;
$$;
revoke all on function public.mips_delete_orders(uuid[],boolean) from public,anon,authenticated;
grant execute on function public.mips_delete_orders(uuid[],boolean) to authenticated;

-- Review deletion for the staff roles that already moderate reviews.
grant delete on public.product_reviews to authenticated;
drop policy if exists staff_delete_review on public.product_reviews;
create policy staff_delete_review on public.product_reviews for delete to authenticated
  using ((select public.staff_role()) in ('owner','catalog'));
grant delete on public.product_reviews to service_role;
-- Lets server-side maintenance (and the isolated test suite) read the backups.
grant select on public.deleted_orders to service_role;
