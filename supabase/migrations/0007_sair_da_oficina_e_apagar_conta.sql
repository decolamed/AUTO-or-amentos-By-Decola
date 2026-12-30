-- Cada pessoa pode sair da oficina; o gatilho existente impede que a oficina fique sem gerente
create policy "sair da oficina" on public.organization_members for delete to authenticated
  using (user_id = (select auth.uid()));

-- Oficinas em que a pessoa é o único gerente (usado antes de apagar a conta)
create function public.sole_manager_orgs(p_user uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(o.name order by o.name), '{}') from public.organization_members m
  join public.organizations o on o.id = m.organization_id
  where m.user_id = p_user and m.role = 'manager' and not exists (
    select 1 from public.organization_members x where x.organization_id = m.organization_id and x.role = 'manager' and x.user_id <> p_user);
$$;
revoke execute on function public.sole_manager_orgs(uuid) from public, anon, authenticated;
grant execute on function public.sole_manager_orgs(uuid) to service_role;
