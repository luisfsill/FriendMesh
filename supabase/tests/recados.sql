-- Casos de recados.sql. Esperado: "recados ok".
do $$
declare
  ana uuid := teste.conta('Ana');
  bia uuid := teste.conta('Bia');
  caio uuid := teste.conta('Caio');
  zeca uuid := teste.conta('Zeca');
  leo uuid := teste.conta('Léo');
  p jsonb;
  r bigint;
  t bigint;
begin
  perform teste.amigos(ana, bia);
  -- now() não anda dentro da transação do teste: a última visita à própria página fica no passado.
  update public.profile_details set scraps_seen_at = now() - interval '1 minute' where user_id = ana;
  set local role authenticated;

  -- Quem não é amigo também deixa recado; todos leem.
  perform teste.como(caio);
  r := public.post_scrap(ana, 'só add com scrap [b]oi[/b]');
  perform teste.falha(format('select public.post_scrap(%L, %L)', ana, '   '), 'Escreva até 1024');
  perform teste.falha(format('select public.post_scrap(%L, %L)', ana, repeat('a', 1025)), 'Escreva até 1024');
  perform public.post_scrap(ana, '[b]' || repeat('a', 1024) || '[/b]');
  perform teste.falha(format('select public.post_scrap(%L, %L, %L)', ana, 'x', 'https://exemplo.com/foto.jpg'), 'Foto inválida.');
  perform teste.como(ana);
  perform teste.ok((public.home_page() -> 'pending' ->> 'scraps')::int = 2, 'recados novos contam');
  p := public.scraps_of(ana, 1, 1);
  perform teste.ok((p ->> 'total')::int = 2 and jsonb_array_length(p -> 'items') = 1, 'paginação');
  perform teste.ok((public.home_page() -> 'pending' ->> 'scraps')::int = 0, 'abrir a página zera os novos');

  -- Privacidade: só amigos leem e escrevem.
  perform public.save_my_privacy('friends', 'friends', true, true);
  perform teste.como(caio);
  p := public.scraps_of(ana);
  perform teste.ok(not (p ->> 'can_read')::boolean and (p ->> 'total')::int = 0 and jsonb_array_length(p -> 'items') = 0, 'estranho não lê');
  perform teste.falha(format('select public.post_scrap(%L, %L)', ana, 'oi'), 'só recebe recados de amigos');
  perform teste.como(bia);
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 2, 'amiga lê');

  -- Apagar: o dono e quem escreveu; mais ninguém.
  perform teste.falha(format('select public.delete_scraps(array[%s])', r), 'Recado não encontrado.');
  perform teste.como(caio);
  perform public.delete_scraps(array[r]);
  perform teste.como(ana);
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 1, 'quem escreveu apagou');

  -- Depoimento: só de amigo, invisível até aceitar.
  perform teste.como(caio);
  perform teste.falha(format('select public.write_testimonial(%L, %L)', ana, 'oi'), 'só entre amigos');
  perform teste.como(bia);
  t := public.write_testimonial(ana, 'Melhor amiga');
  perform teste.ok(jsonb_array_length(public.testimonials_of(ana) -> 'items') = 0, 'pendente não aparece');
  perform teste.ok(jsonb_array_length(public.testimonials_of(ana) -> 'mine') = 1, 'quem escreveu vê o seu pendente');
  perform teste.falha(format('select public.answer_testimonial(%s, true)', t), 'não está mais esperando');
  perform teste.como(ana);
  perform teste.ok((public.home_page() -> 'pending' ->> 'testimonials')::int = 1, 'aviso de depoimento');
  perform public.answer_testimonial(t, true);
  perform teste.falha(format('select public.answer_testimonial(%s, false)', t), 'não está mais esperando');
  perform teste.como(caio);
  perform teste.ok(jsonb_array_length(public.testimonials_of(ana) -> 'items') = 1, 'aceito aparece para todos');
  perform teste.ok(jsonb_array_length(public.testimonials_of(ana) -> 'pending') = 0, 'pendentes só para a dona');

  -- Editar volta a esperar; recusar apaga.
  perform teste.como(bia);
  perform public.edit_testimonial(t, 'Melhor amiga do mundo');
  perform teste.ok(jsonb_array_length(public.testimonials_of(ana) -> 'items') = 0, 'editado volta a esperar');
  perform teste.como(ana);
  perform public.answer_testimonial(t, false);
  perform teste.como(bia);
  perform teste.ok(jsonb_array_length(public.testimonials_of(ana) -> 'mine') = 0, 'recusado some');

  -- Bloqueio esconde os recados entre os dois.
  perform teste.como(ana);
  perform public.save_my_privacy('all', 'all', true, true);
  perform public.block_user(caio);
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 0, 'recado de bloqueado some');
  perform teste.como(caio);
  perform teste.falha(format('select public.scraps_of(%L)', ana), 'Perfil não encontrado.');
  perform teste.falha(format('select public.post_scrap(%L, %L)', ana, 'oi'), 'só recebe recados de amigos');

  -- A ofensa de quem foi bloqueado some para todo mundo, e não só para quem foi ofendido. Desbloquear devolve.
  perform teste.como(zeca);
  perform public.post_scrap(ana, 'ofensa pública');
  perform teste.como(leo);
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 1 and (public.profile_page(ana) -> 'counts' ->> 'scraps')::int = 1, 'terceiro lê antes do bloqueio');
  perform teste.como(ana);
  perform public.block_user(zeca);
  perform teste.como(leo);
  perform teste.ok((public.scraps_of(ana) ->> 'total')::int = 0 and (public.profile_page(ana) -> 'counts' ->> 'scraps')::int = 0, 'bloqueio esconde de todos');
  perform teste.como(ana);
  perform public.unblock_user(zeca);
  perform public.save_my_privacy('friends', 'all', true, true);
  perform teste.como(leo);
  perform teste.ok((public.profile_page(ana) -> 'counts' ->> 'scraps')::int = 0, 'sem poder ler, o perfil não conta');

  -- Depoimento pendente de quem foi bloqueado não deixa um aviso que nunca zera.
  perform teste.como(bia);
  t := public.write_testimonial(ana, 'Saudade');
  perform teste.como(ana);
  perform public.block_user(bia);
  perform teste.ok((public.home_page() -> 'pending' ->> 'testimonials')::int = 0, 'aviso de depoimento zera com o bloqueio');
  raise notice 'recados ok';
end;
$$;
rollback;
