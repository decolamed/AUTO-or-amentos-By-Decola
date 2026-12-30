-- Novos tipos de desenho e registro de quem já viu a apresentação.
alter table public.budgets drop constraint if exists budgets_vehicle_category_check;
alter table public.budgets add constraint budgets_vehicle_category_check check (vehicle_category ~ '^[a-z][a-z_]{2,29}$');
alter table public.vehicles_catalog drop constraint if exists vehicles_catalog_category_check;
alter table public.vehicles_catalog add constraint vehicles_catalog_category_check check (category ~ '^[a-z][a-z_]{2,29}$');
alter table public.profiles add column if not exists onboarded_at timestamptz;
grant update (onboarded_at) on public.profiles to authenticated;
