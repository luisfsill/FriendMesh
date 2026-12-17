-- Casos de moderacao.sql. Esperado: "moderacao ok".
do $$
declare
  ana uuid := teste.conta('Ana Teste Busca');
  bia uuid := teste.conta('Bia');
  chefe uuid := teste.conta('Chefe');
  r bigint;
  c bigint;
  m text;
  p jsonb;
begin
  update public.profiles set role = 'admin' where id = chefe;
  set local role authenticated;
  perform teste.como(bia);
  r := public.post_scrap(ana, 'recado feio');

  -- Denúncia guarda uma cópia do texto; repetir não duplica; não administrador não lê.
  perform teste.como(ana);
  perform teste.falha('select public.report_abuse(''scrap'', ''999999999'', ''spam'')', 'não existe mais');
  perform public.report_abuse('scrap', r::text, 'Ofensa');
  perform public.report_abuse('scrap', r::text, 'Ofensa');
  perform teste.falha('select public.admin_reports()', 'Apenas administradores.');
  perform teste.falha(format('select public.admin_suspend(%L, true)', bia), 'Apenas administradores.');

  perform teste.como(chefe);
  p := public.admin_reports();
  perform teste.ok(jsonb_array_length(p) = 1 and p -> 0 ->> 'excerpt' = 'recado feio' and p -> 0 -> 'target' ->> 'name' = 'Bia', 'fila de denúncias');
  perform teste.falha(format('select public.admin_suspend(%L, true)', chefe), 'sua própria conta');
  perform public.admin_handle_report((p -> 0 ->> 'id')::bigint, 'suspend');
  perform teste.ok(jsonb_array_length(public.admin_reports()) = 0 and jsonb_array_length(public.admin_reports('closed')) = 1, 'denúncia fechada');

  -- Denunciar de novo o que já foi resolvido reabre, com o motivo novo.
  perform teste.como(ana);
  perform public.report_abuse('scrap', r::text, 'Ameaça');
  perform teste.como(chefe);
  p := public.admin_reports();
  perform teste.ok(jsonb_array_length(p) = 1 and p -> 0 ->> 'reason' = 'Ameaça', 'denúncia reaberta');
  perform public.admin_handle_report((p -> 0 ->> 'id')::bigint, 'archive');

  -- Conta suspensa: não usa, não aparece e o que escreveu some.
  perform teste.como(bia);
  perform teste.falha('select public.home_page()', 'está suspensa');
  perform teste.como(ana);
  perform teste.falha(format('select public.profile_page(%L)', bia), 'Perfil não encontrado.');
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 0, 'recado de suspensa some');
  perform teste.como(chefe);
  perform public.admin_suspend(bia, false);
  perform teste.como(ana);
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 1, 'tirar a suspensão devolve');

  -- Mensagem: só quem recebeu denuncia, e a equipe vê o texto copiado e apaga.
  perform teste.amigos(ana, bia);
  perform teste.como(bia);
  m := public.send_message(ana, 'text', 'mensagem feia') ->> 'id';
  perform teste.falha(format('select public.report_abuse(''message'', %L, ''Ofensa'')', m), 'não existe mais');
  perform teste.como(ana);
  perform public.report_abuse('message', m, 'Ofensa');
  perform teste.como(chefe);
  p := public.admin_reports();
  perform teste.ok(p -> 0 ->> 'excerpt' = 'mensagem feia' and p -> 0 -> 'target' ->> 'name' = 'Bia', 'mensagem denunciada chega à equipe');
  perform public.admin_handle_report((p -> 0 ->> 'id')::bigint, 'delete');
  perform teste.como(ana);
  perform teste.ok((select count(*) from public.messages) = 0, 'mensagem apagada');

  -- reports não tem leitura direta, nem para administrador.
  perform teste.como(chefe);
  perform teste.ok((select count(*) from public.reports) = 0, 'sem leitura direta');
  reset role;
end;
$$;

do $$
declare
  ana uuid := teste.conta('Ana Teste Busca');
  bia uuid := teste.conta('Bia');
  chefe uuid := teste.conta('Chefe');
  c bigint;
  t bigint;
  p jsonb;
begin
  update public.profiles set role = 'admin' where id = chefe;
  set local role authenticated;
  perform teste.como(ana);
  c := public.save_community(null, '{"name":"Padaria de domingo","category":"Culinária","entry":"open","content":"members"}');
  t := public.create_topic(c, 'Pão de queijo', 'Receita');
  -- Busca: pessoa, comunidade, e tópico só para quem pode ler.
  perform teste.como(bia);
  p := public.search_all('teste busca');
  perform teste.ok(p -> 'people' -> 0 ->> 'name' = 'Ana Teste Busca', 'acha pessoa pelo nome');
  perform teste.ok(jsonb_array_length(public.search_all('padaria') -> 'communities') = 1, 'acha comunidade');
  perform teste.ok(jsonb_array_length(public.search_all('pao de queijo') -> 'topics') = 0, 'tópico fechado não aparece');
  perform public.join_community(c);
  perform teste.ok(jsonb_array_length(public.search_all('pao de queijo') -> 'topics') = 1, 'tópico aparece para membro');
  perform teste.ok(jsonb_array_length(public.search_all('%') -> 'people') = 0, 'curinga não lista ninguém');
  perform public.report_abuse('topic', t::text, 'Spam');
  perform teste.como(chefe);
  perform public.admin_handle_report((public.admin_reports() -> 0 ->> 'id')::bigint, 'delete');
  perform public.admin_fix_birth(bia, '1980-01-01');
  perform teste.falha(format('select public.admin_fix_birth(%L, %L)', bia, '1981-01-01'), 'já foi corrigida');
  perform teste.como(bia);
  perform teste.falha(format('select public.topic_page(%s)', t), 'Tópico não encontrado.');
  raise notice 'moderacao ok';
end;
$$;
rollback;
