-- Link do cliente curto: número do orçamento + 8 caracteres aleatórios (32^8 combinações)
create function private.codigo_link(p_numero int) returns text
language sql volatile set search_path = '' as $$
  select lpad(p_numero::text, greatest(4, length(p_numero::text)), '0') || '-' ||
    string_agg(substr('abcdefghjkmnpqrstuvwxyz023456789', get_byte(u.b, i) % 32 + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as b) u, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) as i;
$$;
revoke execute on function private.codigo_link(int) from public, anon, authenticated;

-- Links longos já enviados continuam abrindo
alter table public.public_budget_tokens add column old_token text unique;
update public.public_budget_tokens t set old_token = t.token, token = private.codigo_link(b.number)
  from public.budgets b where b.id = t.budget_id;

create function public.resolve_old_link(p_token text) returns text
language sql stable security definer set search_path = '' as $$
  select token from public.public_budget_tokens where old_token = p_token;
$$;
revoke execute on function public.resolve_old_link(text) from public;
grant execute on function public.resolve_old_link(text) to anon, authenticated;

create or replace function public.share_budget(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare b public.budgets := private.abrir_orcamento(p_id); v_token text;
begin
  if b.deleted_at is not null then raise exception 'Este orçamento foi excluído.'; end if;
  if b.client_name = '' or b.client_phone = '' then raise exception 'Preencha o nome e o telefone do cliente antes de enviar.'; end if;
  if not exists (select 1 from public.budget_services where budget_id = p_id) then raise exception 'Adicione pelo menos um serviço antes de enviar.'; end if;
  insert into public.public_budget_tokens (budget_id, organization_id, token, created_by)
  values (p_id, b.organization_id, private.codigo_link(b.number), auth.uid())
  on conflict (budget_id) do nothing;
  select token into v_token from public.public_budget_tokens where budget_id = p_id;
  if b.status = 'draft' then
    update public.budgets set status = 'sent', sent_at = now(), updated_at = now(), version = version + 1 where id = p_id;
  end if;
  perform private.evento(p_id, b.organization_id, 'shared');
  return v_token;
end $$;

