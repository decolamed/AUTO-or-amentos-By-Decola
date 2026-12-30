-- Sem data escolhida, o orçamento vale 10 dias.
-- validity_auto marca a data que o sistema pôs: ela é contada de novo no envio, para o cliente ter os 10 dias inteiros.
alter table public.budgets add column validity_auto boolean not null default false;

create function private.validade_padrao() returns trigger
language plpgsql set search_path = '' as $$
declare v_padrao date := (now() at time zone 'America/Sao_Paulo')::date + 10;
begin
  if new.valid_until is not null and new.valid_until is distinct from old.valid_until then
    new.validity_auto := false;
  elsif new.valid_until is null and new.status not in ('approved', 'declined') then
    new.valid_until := v_padrao;
    new.validity_auto := true;
  elsif new.validity_auto and new.status = 'sent' and old.status <> 'sent' then
    new.valid_until := v_padrao;
  end if;
  return new;
end $$;
revoke all on function private.validade_padrao() from public;

create trigger budgets_validade_padrao before update of valid_until, status on public.budgets
  for each row execute function private.validade_padrao();
