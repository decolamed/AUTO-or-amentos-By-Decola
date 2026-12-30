-- Conteúdo inicial de cada oficina
create function private.semear(p_org uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare pin uuid; rep uuid; sub uuid; outr uuid;
begin
  insert into public.service_categories (organization_id, name, color, position) values (p_org, 'Funilaria/Pintura', '#1D6FE8', 0) returning id into pin;
  insert into public.service_categories (organization_id, name, color, position) values (p_org, 'Reparo', '#F5C400', 1) returning id into rep;
  insert into public.service_categories (organization_id, name, color, position) values (p_org, 'Substituição', '#E5171F', 2) returning id into sub;
  insert into public.service_categories (organization_id, name, color, position) values (p_org, 'Outros serviços', '#8B2FE0', 3) returning id into outr;
  insert into public.services_catalog (organization_id, category_id, name, module) values
    (p_org, pin, 'Pintura', null), (p_org, rep, 'Desamassar', null), (p_org, rep, 'Recuperar peça', null), (p_org, sub, 'Substituição de peça', null),
    (p_org, pin, 'Preparação', null), (p_org, pin, 'Acabamento', null), (p_org, outr, 'Desmontagem', null), (p_org, outr, 'Montagem', null),
    (p_org, outr, 'Revisão mecânica', 'mecanica'), (p_org, outr, 'Troca de óleo e filtros', 'mecanica'), (p_org, outr, 'Serviço de freios', 'mecanica'), (p_org, outr, 'Serviço de suspensão', 'mecanica'),
    (p_org, outr, 'Diagnóstico elétrico', 'eletrica'), (p_org, outr, 'Reparo de chicote', 'eletrica'), (p_org, outr, 'Troca de lâmpadas', 'eletrica'),
    (p_org, outr, 'Polimento técnico', 'polimento'), (p_org, outr, 'Polimento de farol', 'polimento'),
    (p_org, rep, 'Martelinho de ouro', 'martelinho'),
    (p_org, rep, 'Recuperação de roda', 'rodas'), (p_org, pin, 'Pintura de roda', 'rodas'),
    (p_org, outr, 'Lavagem detalhada', 'estetica'), (p_org, outr, 'Higienização interna', 'estetica'), (p_org, outr, 'Vitrificação', 'estetica'),
    (p_org, outr, 'Serviço de terceiros', 'outros');
end $$;
create function private.semear_oficina() returns trigger
language plpgsql security definer set search_path = '' as $$
begin perform private.semear(new.id); return new; end $$;
create trigger organizations_semear after insert on public.organizations for each row execute function private.semear_oficina();
select private.semear(id) from public.organizations;

-- Permissões
do $$ declare t text; begin
  foreach t in array array['service_categories','services_catalog','custom_parts','vehicles_catalog','budgets','budget_parts','budget_services','budget_photos','budget_events','execution_updates','public_budget_tokens'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    if t <> 'vehicles_catalog' then
      execute format('create policy "ver da própria oficina" on public.%I for select to authenticated using (private.is_member(organization_id))', t);
    end if;
  end loop;
end $$;
revoke all on public.budgets_view from anon, authenticated;
grant select on public.budgets_view to authenticated;
grant insert, update on public.service_categories, public.services_catalog, public.custom_parts to authenticated;
grant insert, update, delete on public.vehicles_catalog to authenticated;
grant delete on public.budget_photos to authenticated;
create policy "ver veículos" on public.vehicles_catalog for select to authenticated using (organization_id is null or private.is_member(organization_id));
create policy "cadastrar veículo" on public.vehicles_catalog for insert to authenticated with check (organization_id is not null and private.is_member(organization_id));
create policy "editar veículo" on public.vehicles_catalog for update to authenticated using (organization_id is not null and private.is_member(organization_id)) with check (organization_id is not null and private.is_member(organization_id));
create policy "excluir veículo" on public.vehicles_catalog for delete to authenticated using (organization_id is not null and private.is_member(organization_id));
create policy "gerente cria categoria" on public.service_categories for insert to authenticated with check (private.is_manager(organization_id));
create policy "gerente edita categoria" on public.service_categories for update to authenticated using (private.is_manager(organization_id)) with check (private.is_manager(organization_id));
create policy "criar serviço" on public.services_catalog for insert to authenticated with check (private.is_member(organization_id));
create policy "editar serviço" on public.services_catalog for update to authenticated using (private.is_member(organization_id)) with check (private.is_member(organization_id));
create policy "criar peça" on public.custom_parts for insert to authenticated with check (private.is_member(organization_id));
create policy "editar peça" on public.custom_parts for update to authenticated using (private.is_member(organization_id)) with check (private.is_member(organization_id));
create policy "excluir foto" on public.budget_photos for delete to authenticated using (private.is_member(organization_id));

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid), private.is_manager(uuid), private.shares_org(uuid),
  private.status_real(public.budget_status, date) to authenticated;

-- Fotos: pasta privada por oficina
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotos', 'fotos', false, 5242880, array['image/jpeg']);
create policy "equipe envia fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and exists (
  select 1 from public.budgets b where b.organization_id::text = (storage.foldername(name))[1] and b.id::text = (storage.foldername(name))[2]));
create policy "equipe vê fotos" on storage.objects for select to authenticated using (bucket_id = 'fotos' and exists (
  select 1 from public.organizations o where o.id::text = (storage.foldername(objects.name))[1]));
create policy "equipe exclui fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and exists (
  select 1 from public.organizations o where o.id::text = (storage.foldername(objects.name))[1]));

alter publication supabase_realtime add table public.budgets;

insert into public.vehicles_catalog (brand, model, category)
select split_part(l, '|', 1), btrim(m), split_part(l, '|', 2) from unnest(array[
  'Fiat|hatch|Uno,Mobi,Argo,Palio,Punto,500', 'Fiat|sedan|Siena,Grand Siena,Cronos,Linea', 'Fiat|suv|Pulse,Fastback', 'Fiat|picape|Strada', 'Fiat|caminhonete|Toro,Titano', 'Fiat|van|Ducato', 'Fiat|utilitario|Fiorino,Doblò',
  'Volkswagen|hatch|Gol,Fox,Polo,Up!,Golf', 'Volkswagen|sedan|Voyage,Virtus,Jetta,Santana', 'Volkswagen|suv|Nivus,T-Cross,Taos,Tiguan', 'Volkswagen|picape|Saveiro', 'Volkswagen|caminhonete|Amarok', 'Volkswagen|van|Kombi',
  'Chevrolet|hatch|Onix,Celta,Corsa,Agile', 'Chevrolet|sedan|Onix Plus,Prisma,Classic,Cobalt,Cruze,Vectra', 'Chevrolet|suv|Tracker,Spin,Equinox,Trailblazer', 'Chevrolet|picape|Montana', 'Chevrolet|caminhonete|S10',
  'Ford|hatch|Ka,Fiesta,Focus', 'Ford|sedan|Ka Sedan,Fusion', 'Ford|suv|EcoSport,Territory', 'Ford|picape_simples|Courier', 'Ford|caminhonete|Ranger,Maverick', 'Ford|van|Transit',
  'Toyota|hatch|Etios,Yaris', 'Toyota|sedan|Corolla,Etios Sedan,Yaris Sedan', 'Toyota|suv|Corolla Cross,SW4,RAV4', 'Toyota|caminhonete|Hilux',
  'Honda|hatch|Fit,City Hatchback', 'Honda|sedan|City,Civic', 'Honda|suv|HR-V,WR-V,CR-V',
  'Hyundai|hatch|HB20', 'Hyundai|sedan|HB20S,Elantra', 'Hyundai|suv|Creta,Tucson,ix35,Santa Fe',
  'Renault|hatch|Kwid,Sandero,Clio', 'Renault|sedan|Logan', 'Renault|suv|Duster,Captur,Kardian', 'Renault|caminhonete|Oroch', 'Renault|utilitario|Kangoo', 'Renault|van|Master',
  'Nissan|hatch|March', 'Nissan|sedan|Versa,Sentra', 'Nissan|suv|Kicks', 'Nissan|caminhonete|Frontier',
  'Jeep|suv|Renegade,Compass,Commander', 'Peugeot|hatch|206,207,208', 'Peugeot|suv|2008,3008', 'Peugeot|utilitario|Partner', 'Peugeot|van|Boxer,Expert',
  'Citroën|hatch|C3', 'Citroën|suv|C4 Cactus,Aircross', 'Citroën|utilitario|Berlingo', 'Citroën|van|Jumpy,Jumper',
  'Mitsubishi|caminhonete|L200', 'Mitsubishi|suv|Pajero,ASX,Outlander', 'Mercedes-Benz|van|Sprinter', 'Ram|caminhonete|Rampage,1500',
  'BYD|hatch|Dolphin,Dolphin Mini', 'BYD|sedan|King', 'BYD|suv|Song Plus,Yuan Plus', 'Chery|suv|Tiggo 5X,Tiggo 7,Tiggo 8'
]) as l, unnest(string_to_array(split_part(l, '|', 3), ',')) as m;
