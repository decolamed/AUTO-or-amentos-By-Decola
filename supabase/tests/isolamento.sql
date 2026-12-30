-- Cria usuários temporários, testa e DESFAZ tudo. O resultado vem na mensagem "RESULTADO".
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  oa uuid; ob uuid; t text; t2 text; n int; r text := '';
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, a || '@teste.local', '{"full_name":"A"}'), (b, b || '@teste.local', '{"full_name":"B"}'), (c, c || '@teste.local', '{"full_name":"C"}');
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  oa := public.create_organization('Oficina A');
  t := public.create_invitation(oa, 'employee', 7, 1);
  t2 := public.create_invitation(oa, 'employee', 7, 1);
  begin update public.organization_members set role = 'employee' where user_id = a; r := r || ' FALHOU:ultimo_gerente';
  exception when others then r := r || ' ok:ultimo_gerente'; end;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  ob := public.create_organization('Oficina B');
  select count(*) into n from public.organizations; r := r || case when n = 1 then ' ok' else ' FALHOU' end || ':ve_so_a_sua';
  select count(*) into n from public.profiles; r := r || case when n = 1 then ' ok' else ' FALHOU' end || ':perfis';
  update public.organizations set name = 'Invadida' where id = oa; get diagnostics n = row_count;
  r := r || case when n = 0 then ' ok' else ' FALHOU' end || ':nao_edita_outra';
  begin perform public.create_invitation(oa, 'employee', 7, 1); r := r || ' FALHOU:convite_alheio';
  exception when others then r := r || ' ok:convite_alheio'; end;
  begin insert into public.organization_members values (oa, b, 'manager', now()); r := r || ' FALHOU:entrar_sem_convite';
  exception when others then r := r || ' ok:entrar_sem_convite'; end;
  begin insert into storage.objects (bucket_id, name) values ('logos', oa || '/x.png'); r := r || ' FALHOU:logo_alheia';
  exception when others then r := r || ' ok:logo_alheia'; end;

  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  r := r || case when public.accept_invitation(t) = oa then ' ok' else ' FALHOU' end || ':aceita_convite';
  select count(*) into n from public.organization_members; r := r || case when n = 2 then ' ok' else ' FALHOU' end || ':ve_equipe';
  update public.organizations set name = 'X' where id = oa; get diagnostics n = row_count;
  r := r || case when n = 0 then ' ok' else ' FALHOU' end || ':funcionario_nao_configura';
  update public.organization_members set role = 'manager' where user_id = c; get diagnostics n = row_count;
  r := r || case when n = 0 then ' ok' else ' FALHOU' end || ':funcionario_nao_se_promove';
  select count(*) into n from public.invitations; r := r || case when n = 0 then ' ok' else ' FALHOU' end || ':funcionario_nao_ve_convites';

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.accept_invitation(t); r := r || ' FALHOU:convite_reusado';
  exception when others then r := r || ' ok:convite_reusado'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  update public.invitations set revoked_at = now() where uses = 0;
  update public.organizations set name = 'Oficina A2' where id = oa; get diagnostics n = row_count;
  r := r || case when n = 1 then ' ok' else ' FALHOU' end || ':gerente_configura';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.accept_invitation(t2); r := r || ' FALHOU:convite_revogado';
  exception when others then r := r || ' ok:convite_revogado'; end;

  set local role anon;
  begin perform 1 from public.organizations; r := r || ' FALHOU:anonimo';
  exception when others then r := r || ' ok:anonimo'; end;
  raise exception 'RESULTADO:%', r;
end $$;
