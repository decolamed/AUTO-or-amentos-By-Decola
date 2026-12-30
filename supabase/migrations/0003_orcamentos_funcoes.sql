-- "Expirado" é calculado na leitura, pela validade, no horário de Brasília
create function private.status_real(s public.budget_status, v date) returns public.budget_status
language sql stable set search_path = '' as $$
  select case when s = 'sent' and v < (now() at time zone 'America/Sao_Paulo')::date then 'expired'::public.budget_status else s end;
$$;
create view public.budgets_view with (security_invoker = true) as
  select b.id, b.organization_id, b.number, b.code, private.status_real(b.status, b.valid_until) as status,
    b.client_name, b.client_phone, b.brand, b.model, b.year, b.color, b.plate, b.vehicle_category, b.notes, b.warranty,
    b.valid_until, b.discount_type, b.discount_value, b.subtotal, b.discount_amount, b.total, b.execution, b.version,
    b.created_by, b.created_at, b.updated_at, b.sent_at, b.answered_at, b.deleted_at, b.deleted_by
  from public.budgets b;

create function private.evento(p_budget uuid, p_org uuid, p_kind text, p_detail text default '') returns void
language sql security definer set search_path = '' as $$
  insert into public.budget_events (budget_id, organization_id, actor_id, kind, detail)
  values (p_budget, p_org, auth.uid(), p_kind, p_detail);
$$;

create function private.conteudo(p_budget uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('total', b.total, 'pecas', (
    select coalesce(jsonb_agg(jsonb_build_array(p.part_key, s.name, s.description, s.amount) order by p.part_key, s.name, s.amount, s.description), '[]')
    from public.budget_parts p left join public.budget_services s on s.budget_part_id = p.id where p.budget_id = b.id))
  from public.budgets b where b.id = p_budget;
$$;

-- Salva o orçamento inteiro de uma vez. Nunca sobrescreve em silêncio: se a versão mudou, devolve conflito.
create function public.save_budget(p_id uuid, p_org uuid, p_version int, p_save uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.budgets; v_part jsonb; v_serv jsonb; v_part_id uuid; i int := 0; j int; v_antes jsonb; v_cat uuid;
  v_sub numeric(12,2); v_desc numeric(12,2); v_n int; v_prefixo text; v_novo boolean := false; v_voltou boolean := false;
  v_tipo text := case when p_data ->> 'discount_type' = 'percent' then 'percent' else 'fixed' end;
  v_valor numeric := round(greatest(coalesce((p_data ->> 'discount_value')::numeric, 0), 0), 2);
begin
  if auth.uid() is null or not private.is_member(p_org) then raise exception 'Você não tem acesso a esta oficina.'; end if;
  if p_id is null or p_save is null then raise exception 'Dados incompletos.'; end if;
  if jsonb_array_length(coalesce(p_data -> 'parts', '[]')) > 120 then raise exception 'O orçamento tem peças demais.'; end if;
  if v_tipo = 'percent' and v_valor > 100 then raise exception 'O desconto não pode passar de 100%%.'; end if;

  select * into b from public.budgets where id = p_id for update;
  if not found then
    if p_version <> 0 then raise exception 'Orçamento não encontrado.'; end if;
    update public.organizations set budget_counter = budget_counter + 1 where id = p_org returning budget_counter, budget_prefix into v_n, v_prefixo;
    insert into public.budgets (id, organization_id, number, code, created_by, version)
    values (p_id, p_org, v_n, v_prefixo || '-' || lpad(v_n::text, greatest(4, length(v_n::text)), '0'), auth.uid(), 0) returning * into b;
    v_novo := true;
  else
    if b.organization_id <> p_org then raise exception 'Orçamento não encontrado.'; end if;
    if b.last_save = p_save then
      return jsonb_build_object('ok', true, 'version', b.version, 'code', b.code, 'status', private.status_real(b.status, b.valid_until));
    end if;
    if b.deleted_at is not null then raise exception 'Este orçamento foi excluído. Recupere-o antes de editar.'; end if;
    if b.version <> p_version then
      return jsonb_build_object('conflict', true, 'version', b.version, 'code', b.code);
    end if;
  end if;

  v_antes := private.conteudo(p_id);
  delete from public.budget_parts where budget_id = p_id;
  for v_part in select * from jsonb_array_elements(coalesce(p_data -> 'parts', '[]')) loop
    insert into public.budget_parts (budget_id, organization_id, part_key, name, position)
    values (p_id, p_org, v_part ->> 'key', btrim(v_part ->> 'name'), i) returning id into v_part_id;
    i := i + 1; j := 0;
    if v_part ->> 'key' like 'x\_%' then
      insert into public.custom_parts (organization_id, name, vehicle_category)
      values (p_org, btrim(v_part ->> 'name'), p_data ->> 'vehicle_category') on conflict do nothing;
    end if;
    if jsonb_array_length(coalesce(v_part -> 'services', '[]')) > 60 then raise exception 'A peça tem serviços demais.'; end if;
    for v_serv in select * from jsonb_array_elements(coalesce(v_part -> 'services', '[]')) loop
      select id into v_cat from public.service_categories
        where organization_id = p_org and id::text = v_serv ->> 'category_id';
      insert into public.budget_services (budget_part_id, budget_id, organization_id, category_id, name, description, amount, position)
      values (v_part_id, p_id, p_org, v_cat, btrim(v_serv ->> 'name'), coalesce(v_serv ->> 'description', ''),
        round(greatest(coalesce((v_serv ->> 'amount')::numeric, 0), 0), 2), j);
      insert into public.services_catalog (organization_id, category_id, name)
      values (p_org, v_cat, btrim(v_serv ->> 'name')) on conflict do nothing;
      j := j + 1;
    end loop;
  end loop;

  select coalesce(sum(amount), 0) into v_sub from public.budget_services where budget_id = p_id;
  v_desc := least(v_sub, case when v_tipo = 'percent' then round(v_sub * v_valor / 100, 2) else v_valor end);
  update public.budgets set
    client_name = btrim(coalesce(p_data ->> 'client_name', '')), client_phone = btrim(coalesce(p_data ->> 'client_phone', '')),
    brand = btrim(coalesce(p_data ->> 'brand', '')), model = btrim(coalesce(p_data ->> 'model', '')),
    year = btrim(coalesce(p_data ->> 'year', '')), color = btrim(coalesce(p_data ->> 'color', '')),
    plate = upper(btrim(coalesce(p_data ->> 'plate', ''))), vehicle_category = coalesce(p_data ->> 'vehicle_category', 'hatch'),
    notes = coalesce(p_data ->> 'notes', ''), warranty = coalesce(p_data ->> 'warranty', ''),
    valid_until = nullif(p_data ->> 'valid_until', '')::date, discount_type = v_tipo, discount_value = v_valor,
    subtotal = v_sub, discount_amount = v_desc, total = v_sub - v_desc,
    version = version + 1, last_save = p_save, updated_at = now()
  where id = p_id returning * into b;

  -- Mudou peça, serviço ou valor depois da resposta: precisa de nova aprovação
  if b.status in ('approved', 'declined') and private.conteudo(p_id) is distinct from v_antes then v_voltou := true; end if;
  if v_voltou or (b.status = 'expired' and b.valid_until >= (now() at time zone 'America/Sao_Paulo')::date) then
    update public.budgets set status = 'sent', answered_at = null where id = p_id returning * into b;
    perform private.evento(p_id, p_org, 'reopened', case when v_voltou then 'Valores ou serviços mudaram' else 'Nova validade' end);
  end if;

  if v_novo then perform private.evento(p_id, p_org, 'created');
  else
    update public.budget_events set created_at = now() where id = (
      select e.id from (select * from public.budget_events where budget_id = p_id order by id desc limit 1) e
      where e.kind = 'edited' and e.actor_id = auth.uid() and e.created_at > now() - interval '30 minutes');
    if not found then perform private.evento(p_id, p_org, 'edited'); end if;
  end if;
  return jsonb_build_object('ok', true, 'version', b.version, 'code', b.code, 'status', private.status_real(b.status, b.valid_until));
end $$;

create function private.abrir_orcamento(p_id uuid) returns public.budgets
language plpgsql security definer set search_path = '' as $$
declare b public.budgets;
begin
  select * into b from public.budgets where id = p_id for update;
  if not found or not private.is_member(b.organization_id) then raise exception 'Orçamento não encontrado.'; end if;
  return b;
end $$;

create function public.set_budget_status(p_id uuid, p_status public.budget_status) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id);
begin
  if b.deleted_at is not null then raise exception 'Este orçamento foi excluído.'; end if;
  if b.status = p_status then return; end if;
  update public.budgets set status = p_status, updated_at = now(), version = version + 1,
    sent_at = case when p_status = 'sent' then now() else sent_at end,
    answered_at = case when p_status in ('approved', 'declined') then now() else null end where id = p_id;
  perform private.evento(p_id, b.organization_id, 'status', p_status::text);
end $$;

create function public.delete_budget(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id);
begin
  if b.deleted_at is not null then return; end if;
  update public.budgets set deleted_at = now(), deleted_by = auth.uid(), updated_at = now() where id = p_id;
  perform private.evento(p_id, b.organization_id, 'deleted');
end $$;

create function public.restore_budget(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id);
begin
  if b.deleted_at is null then return; end if;
  update public.budgets set deleted_at = null, deleted_by = null, updated_at = now() where id = p_id;
  perform private.evento(p_id, b.organization_id, 'restored');
end $$;

create function public.share_budget(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id); v_token text;
begin
  if b.deleted_at is not null then raise exception 'Este orçamento foi excluído.'; end if;
  if b.client_name = '' or b.client_phone = '' then raise exception 'Preencha o nome e o telefone do cliente antes de enviar.'; end if;
  if not exists (select 1 from public.budget_services where budget_id = p_id) then raise exception 'Adicione pelo menos um serviço antes de enviar.'; end if;
  insert into public.public_budget_tokens (budget_id, organization_id, token, created_by)
  values (p_id, b.organization_id, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), auth.uid())
  on conflict (budget_id) do nothing;
  select token into v_token from public.public_budget_tokens where budget_id = p_id;
  if b.status = 'draft' then
    update public.budgets set status = 'sent', sent_at = now(), updated_at = now(), version = version + 1 where id = p_id;
  end if;
  perform private.evento(p_id, b.organization_id, 'shared');
  return v_token;
end $$;

create function public.revoke_share(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id);
begin
  delete from public.public_budget_tokens where budget_id = p_id;
  if found then perform private.evento(p_id, b.organization_id, 'unshared'); end if;
end $$;

create function public.set_execution(p_id uuid, p_status public.execution_status, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id);
begin
  if b.deleted_at is not null then raise exception 'Este orçamento foi excluído.'; end if;
  if b.status <> 'approved' and b.execution is null then raise exception 'O acompanhamento começa depois da aprovação.'; end if;
  update public.budgets set execution = p_status, updated_at = now() where id = p_id;
  insert into public.execution_updates (budget_id, organization_id, status, note, created_by)
  values (p_id, b.organization_id, p_status, btrim(coalesce(p_note, '')), auth.uid());
  if b.execution is distinct from p_status then perform private.evento(p_id, b.organization_id, 'execution', p_status::text); end if;
end $$;

create function public.add_photo(p_id uuid, p_part text, p_path text, p_caption text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id); v uuid;
begin
  if b.deleted_at is not null then raise exception 'Este orçamento foi excluído.'; end if;
  if p_path !~ ('^' || b.organization_id || '/' || b.id || '/[0-9a-f-]{36}\.jpg$') then raise exception 'Arquivo inválido.'; end if;
  if (select count(*) from public.budget_photos where budget_id = p_id) >= 60 then raise exception 'Limite de 60 fotos por orçamento.'; end if;
  insert into public.budget_photos (budget_id, organization_id, part_key, path, caption, created_by)
  values (p_id, b.organization_id, nullif(p_part, ''), p_path, btrim(coalesce(p_caption, '')), auth.uid()) returning id into v;
  return v;
end $$;

create function public.budget_counts(p_org uuid) returns table (status text, total bigint)
language sql stable security invoker set search_path = '' as $$
  select case when execution in ('waiting', 'in_progress') then 'execution' else status::text end, count(*)
  from public.budgets_view where organization_id = p_org and deleted_at is null group by 1;
$$;

-- Portal do cliente: só enxerga o orçamento do próprio link
create function public.public_budget(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'oficina', jsonb_build_object('name', o.name, 'logo_path', o.logo_path, 'phone', o.phone, 'whatsapp', o.whatsapp, 'address', o.address,
      'email', o.email, 'extra_info', o.extra_info, 'brand_color', o.brand_color),
    'orcamento', jsonb_build_object('code', b.code, 'status', private.status_real(b.status, b.valid_until), 'client_name', b.client_name, 'client_phone', '',
      'brand', b.brand, 'model', b.model, 'year', b.year, 'color', b.color, 'plate', b.plate, 'vehicle_category', b.vehicle_category,
      'notes', b.notes, 'warranty', b.warranty, 'valid_until', b.valid_until, 'subtotal', b.subtotal, 'discount_amount', b.discount_amount,
      'total', b.total, 'version', b.version, 'created_at', b.created_at, 'answered_at', b.answered_at),
    'pecas', (select coalesce(jsonb_agg(jsonb_build_object('key', p.part_key, 'name', p.name, 'services', (
        select coalesce(jsonb_agg(jsonb_build_object('name', s.name, 'description', s.description, 'amount', s.amount, 'category_id', s.category_id) order by s.position), '[]')
        from public.budget_services s where s.budget_part_id = p.id)) order by p.position), '[]') from public.budget_parts p where p.budget_id = b.id),
    'categorias', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'color', c.color) order by c.position), '[]')
      from public.service_categories c where c.id in (select category_id from public.budget_services where budget_id = b.id)),
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'part_key', f.part_key, 'caption', f.caption) order by f.created_at), '[]')
      from public.budget_photos f where f.budget_id = b.id))
  from public.public_budget_tokens t join public.budgets b on b.id = t.budget_id join public.organizations o on o.id = b.organization_id
  where t.token = p_token and b.deleted_at is null;
$$;

create function public.public_respond(p_token text, p_approve boolean, p_version int) returns text
language plpgsql security definer set search_path = '' as $$
declare b public.budgets;
begin
  select x.* into b from public.budgets x join public.public_budget_tokens t on t.budget_id = x.id
    where t.token = p_token and x.deleted_at is null for update of x;
  if not found or p_approve is null then raise exception 'Este link não está mais disponível.'; end if;
  if private.status_real(b.status, b.valid_until) <> 'sent' then raise exception 'Este orçamento não está aguardando resposta. Fale com a oficina.'; end if;
  if b.version is distinct from p_version then raise exception 'O orçamento foi atualizado. Recarregue a página e confira antes de responder.'; end if;
  update public.budgets set status = case when p_approve then 'approved' else 'declined' end::public.budget_status,
    answered_at = now(), updated_at = now(), version = version + 1 where id = b.id;
  insert into public.budget_events (budget_id, organization_id, kind) values (b.id, b.organization_id, case when p_approve then 'client_approved' else 'client_declined' end);
  return case when p_approve then 'approved' else 'declined' end;
end $$;

create function public.public_photo_path(p_token text, p_photo uuid) returns text
language sql stable security definer set search_path = '' as $$
  select f.path from public.budget_photos f join public.public_budget_tokens t on t.budget_id = f.budget_id
  join public.budgets b on b.id = f.budget_id where t.token = p_token and f.id = p_photo and b.deleted_at is null;
$$;

revoke execute on function public.save_budget(uuid, uuid, int, uuid, jsonb), public.set_budget_status(uuid, public.budget_status), public.delete_budget(uuid),
  public.restore_budget(uuid), public.share_budget(uuid), public.revoke_share(uuid), public.set_execution(uuid, public.execution_status, text),
  public.add_photo(uuid, text, text, text), public.budget_counts(uuid), public.public_budget(text), public.public_respond(text, boolean, int),
  public.public_photo_path(text, uuid) from public, anon, authenticated;
grant execute on function public.save_budget(uuid, uuid, int, uuid, jsonb), public.set_budget_status(uuid, public.budget_status), public.delete_budget(uuid),
  public.restore_budget(uuid), public.share_budget(uuid), public.revoke_share(uuid), public.set_execution(uuid, public.execution_status, text),
  public.add_photo(uuid, text, text, text), public.budget_counts(uuid) to authenticated;
grant execute on function public.public_budget(text), public.public_respond(text, boolean, int) to anon, authenticated;
grant execute on function public.public_photo_path(text, uuid) to service_role;
