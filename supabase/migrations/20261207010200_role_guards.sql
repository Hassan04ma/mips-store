create function public.guard_staff_owner() returns trigger language plpgsql set search_path='' as $$
begin
  if old.role='owner' then
    if tg_op='DELETE' then raise exception 'owner_protected'; end if;
    if new.role<>'owner' or new.id<>old.id then raise exception 'owner_protected'; end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end; $$;
create trigger protect_staff_owner before update or delete on public.staff
for each row execute function public.guard_staff_owner();
drop policy staff_catalog on public.settings;
create policy store_settings on public.settings for all to authenticated
using ((select public.staff_role())='owner' or (select public.staff_role())='catalog' and key='home')
with check ((select public.staff_role())='owner' or (select public.staff_role())='catalog' and key='home');
