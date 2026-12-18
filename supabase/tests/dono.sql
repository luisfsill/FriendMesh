-- Casos do dono (admin.sql, moderacao.sql e feed.sql). Esperado: "dono ok".
do $$
declare
  dono uuid := teste.conta('Dono');
  chefe uuid := teste.conta('Chefe');
  outro uuid := teste.conta('Outro');
  bia uuid := teste.conta('Bia');
  alvo uuid;
  post bigint;
  r bigint;
  n int;
  so_dono text := 'Só o dono';
begin
  update public.profiles set owner = false where owner;
  update public.profiles set role = 'admin' where id in (dono, chefe, outro);
  update public.profiles set owner = true where id = dono;
  perform teste.falha(format('update public.profiles set owner = true where id = %L', chefe), 'profiles_one_owner');
  perform teste.falha(format('update public.profiles set role = ''user'' where id = %L', dono), 'profiles_owner_is_admin');
  insert into storage.objects (bucket_id, name) values ('photos', dono || '/a.jpg'), ('photos', bia || '/a.jpg');

  set local role authenticated;
  perform teste.como(dono);
  post := public.create_post('Post do dono');
  perform teste.como(bia);
  perform public.report_abuse('post', post::text, 'Spam');

  -- Administrador: não dá nem tira cargo, e não mexe no dono nem em outro administrador.
  perform teste.como(chefe);
  perform teste.ok(not public.is_owner(), 'administrador não é dono');
  perform teste.falha(format('select public.admin_set_role(%L, ''admin'')', bia), so_dono);
  foreach alvo in array array[dono, outro] loop
    perform teste.ok(not public.can_manage(alvo), 'não mexe em administrador');
    perform teste.falha(format('select public.admin_set_role(%L, ''user'')', alvo), so_dono);
    perform teste.falha(format('select public.admin_suspend(%L, true)', alvo), so_dono);
    perform teste.falha(format('select public.admin_delete_user(%L)', alvo), so_dono);
    perform teste.falha(format('select public.admin_update_name(%L, ''x'')', alvo), so_dono);
    perform teste.falha(format('select public.admin_fix_birth(%L, ''1980-01-01'')', alvo), so_dono);
    perform teste.falha(format('select public.admin_set_access(%L, null, false, ''trial'')', alvo), so_dono);
  end loop;
  perform teste.falha(format('select public.delete_post(%s)', post), so_dono);
  r := (public.admin_reports() -> 0 ->> 'id')::bigint;
  perform teste.falha(format('select public.admin_handle_report(%s, ''delete'')', r), so_dono);
  perform teste.falha(format('select public.admin_handle_report(%s, ''suspend'')', r), so_dono);
  perform public.admin_handle_report(r, 'archive');
  update public.profiles set owner = true where id = chefe;
  perform teste.ok(not public.is_owner(), 'ninguém vira dono pelo app');
  perform set_config('storage.allow_delete_query', 'true', true);
  delete from storage.objects where bucket_id = 'photos' and name = dono || '/a.jpg';
  get diagnostics n = row_count;
  perform teste.ok(n = 0, 'não apaga arquivo do dono');

  -- Com usuário comum e com a própria conta, continua como era.
  perform teste.ok(public.can_manage(bia) and public.can_manage(chefe), 'mexe em usuário e em si');
  perform public.admin_update_name(bia, 'Bia Nova');
  perform public.admin_suspend(bia, true);
  perform public.admin_suspend(bia, false);
  delete from storage.objects where bucket_id = 'photos' and name = bia || '/a.jpg';
  get diagnostics n = row_count;
  perform teste.ok(n = 1, 'apaga arquivo de usuário');

  -- Quem não é da equipe não mexe em ninguém.
  perform teste.como(bia);
  perform teste.ok(not public.can_manage(bia) and not public.is_owner(), 'usuário comum');
  perform teste.falha(format('select public.admin_set_role(%L, ''admin'')', bia), 'Apenas administradores.');

  -- O dono faz tudo, menos tirar o próprio cargo. Administrador suspenso perde os poderes na hora.
  perform teste.como(dono);
  perform teste.ok(public.is_owner() and public.can_manage(chefe), 'dono mexe em administrador');
  perform teste.falha(format('select public.admin_set_role(%L, ''user'')', dono), 'seu próprio cargo');
  perform public.admin_set_role(bia, 'admin');
  perform public.admin_set_role(bia, 'user');
  perform public.admin_suspend(chefe, true);
  perform teste.como(chefe);
  perform teste.falha('select public.admin_reports()', 'Apenas administradores.');
  perform teste.como(dono);
  perform public.admin_delete_user(outro);
  reset role;
  perform teste.ok(not exists (select 1 from public.profiles where id = outro), 'dono exclui administrador');
  raise notice 'dono ok';
end;
$$;
rollback;
