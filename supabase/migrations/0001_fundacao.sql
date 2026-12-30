-- Fase 1: oficinas, usuários, permissões e convites
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create type public.member_role as enum ('manager', 'employee');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  logo_path text,
  phone text check (char_length(phone) <= 30),
  whatsapp text check (char_length(whatsapp) <= 30),
  address text check (char_length(address) <= 240),
  email text check (char_length(email) <= 160),
  extra_info text check (char_length(extra_info) <= 600),
  brand_color text not null default '#D90A12' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  budget_prefix text not null default 'ORC' check (budget_prefix ~ '^[A-Z0-9]{1,6}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logo_da_propria_oficina check (
    logo_path is null or logo_path ~ '^/oficinas/[a-z0-9-]+\.png$' or starts_with(logo_path, id::text || '/')
  )
);
create index organizations_created_by_idx on public.organizations (created_by);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'employee',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  token_hash text not null unique,
  role public.member_role not null default 'employee',
  max_uses int not null default 1 check (max_uses between 1 and 50),
  uses int not null default 0,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index invitations_org_idx on public.invitations (organization_id);
create index invitations_created_by_idx on public.invitations (created_by);

-- Funções de apoio (fora da API)
create function private.is_member(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members
    where organization_id = org and user_id = (select auth.uid()));
$$;

create function private.is_manager(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members
    where organization_id = org and user_id = (select auth.uid()) and role = 'manager');
$$;

create function private.shares_org(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members a
    join public.organization_members b using (organization_id)
    where a.user_id = (select auth.uid()) and b.user_id = other);
$$;

create function private.hash_token(t text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex');
$$;

create function private.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function private.novo_usuario();

create function private.tocar_atualizacao() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger organizations_atualizacao before update on public.organizations
  for each row execute function private.tocar_atualizacao();

-- A oficina nunca fica sem gerente, mesmo com duas alterações ao mesmo tempo
create function private.proteger_ultimo_gerente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'manager' and (tg_op = 'DELETE' or new.role <> 'manager') then
    perform 1 from public.organizations where id = old.organization_id for update;
    if found and not exists (select 1 from public.organization_members
      where organization_id = old.organization_id and role = 'manager' and user_id <> old.user_id) then
      raise exception 'A oficina precisa ter pelo menos um gerente.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger membros_ultimo_gerente before update or delete on public.organization_members
  for each row execute function private.proteger_ultimo_gerente();

-- Operações públicas da API
create function public.create_organization(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_org uuid;
begin
  if v_user is null then raise exception 'Entre na sua conta para continuar.'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 80 then
    raise exception 'Informe um nome entre 2 e 80 letras.';
  end if;
  if (select count(*) from public.organizations where created_by = v_user) >= 5 then
    raise exception 'Você já criou o máximo de 5 oficinas.';
  end if;
  insert into public.organizations (name, created_by) values (btrim(p_name), v_user) returning id into v_org;
  insert into public.organization_members values (v_org, v_user, 'manager', now());
  return v_org;
end $$;

create function public.create_invitation(p_org uuid, p_role public.member_role, p_days int, p_max_uses int)
returns text language plpgsql security definer set search_path = '' as $$
declare v_token text;
begin
  if not private.is_manager(p_org) then raise exception 'Só o gerente pode criar convites.'; end if;
  if p_days is null or p_days not between 1 and 30 then raise exception 'A validade deve ser de 1 a 30 dias.'; end if;
  if p_max_uses is null or p_max_uses not between 1 and 50 then raise exception 'O convite aceita de 1 a 50 pessoas.'; end if;
  if p_role = 'manager' and p_max_uses <> 1 then raise exception 'Convite de gerente vale para uma pessoa só.'; end if;
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.invitations (organization_id, token_hash, role, max_uses, expires_at, created_by)
  values (p_org, private.hash_token(v_token), p_role, p_max_uses, now() + make_interval(days => p_days), auth.uid());
  return v_token;
end $$;

create function public.preview_invitation(p_token text)
returns table (organization_name text, logo_path text, role public.member_role)
language sql stable security definer set search_path = '' as $$
  select o.name, o.logo_path, i.role from public.invitations i
  join public.organizations o on o.id = i.organization_id
  where i.token_hash = private.hash_token(p_token)
    and i.revoked_at is null and i.expires_at > now() and i.uses < i.max_uses;
$$;

create function public.accept_invitation(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v public.invitations;
begin
  if v_user is null then raise exception 'Entre na sua conta para continuar.'; end if;
  select * into v from public.invitations where token_hash = private.hash_token(p_token) for update;
  if not found or v.revoked_at is not null or v.expires_at <= now() then
    raise exception 'Este convite não vale mais. Peça outro ao gerente.';
  end if;
  if exists (select 1 from public.organization_members
    where organization_id = v.organization_id and user_id = v_user) then
    return v.organization_id;
  end if;
  if v.uses >= v.max_uses then raise exception 'Este convite já foi usado. Peça outro ao gerente.'; end if;
  insert into public.organization_members values (v.organization_id, v_user, v.role, now());
  update public.invitations set uses = uses + 1 where id = v.id;
  return v.organization_id;
end $$;

-- Limite simples contra cadastros em massa, usado só pela função de cadastro
create function public.signup_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 40 from auth.users where created_at > now() - interval '1 hour';
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.create_organization(text), public.accept_invitation(text),
  public.create_invitation(uuid, public.member_role, int, int) to authenticated;
grant execute on function public.preview_invitation(text) to anon, authenticated;
grant execute on function public.signup_allowed() to service_role;
revoke execute on all functions in schema private from public, anon;
grant execute on function private.is_member(uuid), private.is_manager(uuid), private.shares_org(uuid) to authenticated;

-- Isolamento entre oficinas (RLS)
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.invitations enable row level security;

revoke all on public.profiles, public.organizations, public.organization_members, public.invitations from anon, authenticated;
grant select on public.profiles, public.organizations, public.organization_members to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant update (name, logo_path, phone, whatsapp, address, email, extra_info, brand_color, budget_prefix)
  on public.organizations to authenticated;
grant update (role), delete on public.organization_members to authenticated;
grant select (id, organization_id, role, max_uses, uses, expires_at, revoked_at, created_by, created_at),
  update (revoked_at) on public.invitations to authenticated;

create policy "ver colegas" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_org(id));
create policy "editar o próprio nome" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "ver a própria oficina" on public.organizations for select to authenticated
  using (private.is_member(id));
create policy "gerente edita a oficina" on public.organizations for update to authenticated
  using (private.is_manager(id)) with check (private.is_manager(id));
create policy "ver a equipe" on public.organization_members for select to authenticated
  using (private.is_member(organization_id));
create policy "gerente muda perfil" on public.organization_members for update to authenticated
  using (private.is_manager(organization_id)) with check (private.is_manager(organization_id));
create policy "gerente remove" on public.organization_members for delete to authenticated
  using (private.is_manager(organization_id));
create policy "gerente vê convites" on public.invitations for select to authenticated
  using (private.is_manager(organization_id));
create policy "gerente revoga convites" on public.invitations for update to authenticated
  using (private.is_manager(organization_id)) with check (private.is_manager(organization_id));

-- Logos: leitura pública (aparecem nos documentos), gravação só pelo gerente
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']);
create policy "gerente envia logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and exists (select 1 from public.organizations o
    where o.id::text = (storage.foldername(name))[1] and private.is_manager(o.id)));
create policy "gerente consulta logo" on storage.objects for select to authenticated
  using (bucket_id = 'logos' and exists (select 1 from public.organizations o
    where o.id::text = (storage.foldername(name))[1] and private.is_manager(o.id)));
