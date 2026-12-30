-- "name" era lido da oficina, não do arquivo; agora a pasta é conferida pelo nome do arquivo
alter policy "gerente envia logo" on storage.objects
  with check (bucket_id = 'logos' and exists (select 1 from public.organizations o
    where o.id::text = (storage.foldername(objects.name))[1] and private.is_manager(o.id)));
alter policy "gerente consulta logo" on storage.objects
  using (bucket_id = 'logos' and exists (select 1 from public.organizations o
    where o.id::text = (storage.foldername(objects.name))[1] and private.is_manager(o.id)));
