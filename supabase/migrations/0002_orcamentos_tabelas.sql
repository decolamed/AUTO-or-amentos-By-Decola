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

-- Nada fica acessível antes das regras da próxima etapa
alter table public.service_categories enable row level security;
alter table public.services_catalog enable row level security;
alter table public.custom_parts enable row level security;
alter table public.vehicles_catalog enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_parts enable row level security;
alter table public.budget_services enable row level security;
alter table public.budget_photos enable row level security;
alter table public.budget_events enable row level security;
alter table public.execution_updates enable row level security;
alter table public.public_budget_tokens enable row level security;
