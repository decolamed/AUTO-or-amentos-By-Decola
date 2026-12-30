-- A foto sobe assim que é escolhida; a descrição pode ser escrita depois
grant update (caption) on public.budget_photos to authenticated;
create policy "descrever foto" on public.budget_photos for update to authenticated
  using (private.is_member(organization_id)) with check (private.is_member(organization_id));
