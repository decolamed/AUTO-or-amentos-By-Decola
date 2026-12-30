-- Fases 2 a 5: orçamentos, bibliotecas, fotos, link do cliente e execução
alter table public.organizations add column modules text[] not null default '{}',
  add column default_notes text check (char_length(default_notes) <= 1000),
  add column share_message text check (char_length(share_message) <= 500),
  add column budget_counter int not null default 0;
grant update (modules, default_notes, share_message) on public.organizations to authenticated;

create type public.budget_status as enum ('draft', 'sent', 'approved', 'declined', 'expired');
create type public.execution_status as enum ('waiting', 'in_progress', 'done');

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  description text check (char_length(description) <= 160),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  position int not null default 0,
  active boolean not null default true
);
create index service_categories_org_idx on public.service_categories (organization_id);

create table public.services_catalog (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  category_id uuid references public.service_categories (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 300),
  module text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index services_catalog_nome on public.services_catalog (organization_id, lower(name));
create index services_catalog_cat_idx on public.services_catalog (category_id);

create table public.custom_parts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  vehicle_category text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index custom_parts_nome on public.custom_parts (organization_id, lower(name));

create table public.vehicles_catalog (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  brand text not null check (char_length(btrim(brand)) between 1 and 40),
  model text not null check (char_length(btrim(model)) between 1 and 60),
  category text not null check (category in ('hatch','sedan','suv','picape_simples','picape','caminhonete','van','utilitario')),
  year_from int check (year_from between 1950 and 2100),
  year_to int check (year_to between 1950 and 2100),
  created_at timestamptz not null default now()
);
create unique index vehicles_catalog_nome on public.vehicles_catalog (coalesce(organization_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(brand), lower(model));
create index vehicles_catalog_org_idx on public.vehicles_catalog (organization_id);

create table public.budgets (
  id uuid primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number int not null,
  code text not null,
  status public.budget_status not null default 'draft',
  client_name text not null default '' check (char_length(client_name) <= 120),
  client_phone text not null default '' check (char_length(client_phone) <= 30),
  brand text not null default '' check (char_length(brand) <= 40),
  model text not null default '' check (char_length(model) <= 60),
  year text not null default '' check (char_length(year) <= 9),
  color text not null default '' check (char_length(color) <= 40),
  plate text not null default '' check (char_length(plate) <= 10),
  vehicle_category text not null default 'hatch' check (vehicle_category in ('hatch','sedan','suv','picape_simples','picape','caminhonete','van','utilitario')),
  notes text not null default '' check (char_length(notes) <= 3000),
  warranty text not null default '' check (char_length(warranty) <= 500),
  valid_until date,
  discount_type text not null default 'fixed' check (discount_type in ('fixed', 'percent')),
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  subtotal numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  execution public.execution_status,
  version int not null default 1,
  last_save uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  answered_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid references public.profiles (id) on delete set null,
  unique (organization_id, number)
);
create index budgets_lista_idx on public.budgets (organization_id, updated_at desc);
create index budgets_criador_idx on public.budgets (created_by);
create index budgets_apagador_idx on public.budgets (deleted_by);

create table public.budget_parts (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  part_key text not null check (char_length(part_key) between 1 and 60),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  position int not null,
  unique (budget_id, part_key)
);
create index budget_parts_org_idx on public.budget_parts (organization_id);

create table public.budget_services (
  id uuid primary key default gen_random_uuid(),
  budget_part_id uuid not null references public.budget_parts (id) on delete cascade,
  budget_id uuid not null references public.budgets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  category_id uuid references public.service_categories (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  amount numeric(12,2) not null check (amount >= 0),
  position int not null
);
create index budget_services_part_idx on public.budget_services (budget_part_id);
create index budget_services_budget_idx on public.budget_services (budget_id);
create index budget_services_org_idx on public.budget_services (organization_id);
create index budget_services_cat_idx on public.budget_services (category_id);

create table public.budget_photos (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  part_key text,
  path text not null unique,
  caption text not null default '' check (char_length(caption) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index budget_photos_budget_idx on public.budget_photos (budget_id);
create index budget_photos_org_idx on public.budget_photos (organization_id);
create index budget_photos_autor_idx on public.budget_photos (created_by);

create table public.budget_events (
  id bigint generated always as identity primary key,
  budget_id uuid not null references public.budgets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  kind text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index budget_events_budget_idx on public.budget_events (budget_id, created_at desc);
create index budget_events_org_idx on public.budget_events (organization_id, kind, created_at desc);
create index budget_events_ator_idx on public.budget_events (actor_id);

create table public.execution_updates (
  id bigint generated always as identity primary key,
  budget_id uuid not null references public.budgets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  status public.execution_status not null,
  note text not null default '' check (char_length(note) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index execution_updates_budget_idx on public.execution_updates (budget_id);
create index execution_updates_org_idx on public.execution_updates (organization_id);
create index execution_updates_autor_idx on public.execution_updates (created_by);

create table public.public_budget_tokens (
  budget_id uuid primary key references public.budgets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  token text not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index public_budget_tokens_org_idx on public.public_budget_tokens (organization_id);
create index public_budget_tokens_autor_idx on public.public_budget_tokens (created_by);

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
    execute format('alter table public.%I enable row level security', t);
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

revoke execute on function public.save_budget(uuid, uuid, int, uuid, jsonb), public.set_budget_status(uuid, public.budget_status), public.delete_budget(uuid),
  public.restore_budget(uuid), public.share_budget(uuid), public.revoke_share(uuid), public.set_execution(uuid, public.execution_status, text),
  public.add_photo(uuid, text, text, text), public.budget_counts(uuid), public.public_budget(text), public.public_respond(text, boolean, int),
  public.public_photo_path(text, uuid) from public, anon, authenticated;
grant execute on function public.save_budget(uuid, uuid, int, uuid, jsonb), public.set_budget_status(uuid, public.budget_status), public.delete_budget(uuid),
  public.restore_budget(uuid), public.share_budget(uuid), public.revoke_share(uuid), public.set_execution(uuid, public.execution_status, text),
  public.add_photo(uuid, text, text, text), public.budget_counts(uuid) to authenticated;
grant execute on function public.public_budget(text), public.public_respond(text, boolean, int) to anon, authenticated;
grant execute on function public.public_photo_path(text, uuid) to service_role;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid), private.is_manager(uuid), private.shares_org(uuid),
  private.status_real(public.budget_status, date) to authenticated;

-- Fotos: pasta privada por oficina
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotos', 'fotos', false, 5242880, array['image/jpeg']);
create policy "equipe envia fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and exists (
  select 1 from public.budgets b where b.organization_id::text = (storage.foldername(name))[1] and b.id::text = (storage.foldername(name))[2]));
create policy "equipe vê fotos" on storage.objects for select to authenticated using (bucket_id = 'fotos' and exists (
  select 1 from public.organizations o where o.id::text = (storage.foldername(name))[1]));
create policy "equipe exclui fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and exists (
  select 1 from public.organizations o where o.id::text = (storage.foldername(name))[1]));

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
