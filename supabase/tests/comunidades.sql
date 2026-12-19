-- Casos de comunidades.sql. Esperado: "comunidades ok".
do $$
declare
  ana uuid := teste.conta('Ana');
  bia uuid := teste.conta('Bia');
  caio uuid := teste.conta('Caio');
  duda uuid := teste.conta('Duda');
  c bigint;
  outra bigint;
  t bigint;
  p jsonb;
  opt bigint;
  base jsonb := '{"name":"Só mais dez minutinhos","category":"Outros","entry":"moderated","content":"members","anonymous":true}';
begin
  set local role authenticated;
  perform teste.como(ana);
  perform teste.falha(format('select public.save_community(null, %L)', base || '{"category":"Nada"}'), 'Escolha uma categoria');
  c := public.save_community(null, base);
  outra := public.save_community(null, base || '{"name":"Canto alto no fone","entry":"open","content":"all"}');

  -- Moderada: entrar espera aprovação; conteúdo só para membros.
  perform teste.como(bia);
  perform teste.ok(public.join_community(c) = 'pending', 'entrada moderada espera');
  perform teste.falha(format('select public.topics_of(%s)', c), 'só para membros');
  perform teste.falha(format('select public.create_topic(%s, %L, %L)', c, 'oi', 'oi'), 'Participe da comunidade');
  perform teste.falha(format('select public.community_members_page(%s, %L)', c, 'pending'), 'Só o dono e os moderadores');
  perform teste.falha(format('select public.save_community(%s, %L)', c, base), 'Só o dono da comunidade');
  perform teste.como(ana);
  perform teste.ok((public.community_page(c) ->> 'waiting')::int = 1, 'fila de aprovação');
  perform public.manage_member(c, bia, 'approve');
  perform teste.falha(format('select public.manage_member(%s, %L, %L)', c, bia, 'approve'), 'Atualize a página');
  perform teste.ok((public.community_page(c) ->> 'members')::int = 2, 'membro aprovado conta');

  -- Aberta: entra na hora e aparece nas atualizações dos amigos.
  perform teste.como(caio);
  perform teste.ok(public.join_community(outra) = 'active' and public.join_community(outra) = 'active', 'entrada aberta, repetir não muda');
  perform teste.falha(format('select public.create_topic(%s, %L, %L, true)', c, 'x', 'x'), 'Participe da comunidade');

  -- Fórum e anonimato: ninguém recebe o autor, nem pelo bloqueio.
  perform teste.como(bia);
  t := public.create_topic(c, 'Quem mais adia o despertador?', 'Eu, três vezes.', true);
  perform teste.como(ana);
  perform public.block_user(bia);
  p := public.topic_page(t);
  perform teste.ok((p -> 'topic' ->> 'anonymous')::boolean and p -> 'topic' ->> 'author' is null and p::text not like '%' || bia || '%', 'anônimo não vaza');
  perform public.unblock_user(bia);
  perform public.reply_topic(t, 'Eu também');
  perform public.manage_topic(t, 'lock');
  perform teste.como(bia);
  perform teste.falha(format('select public.reply_topic(%s, %L)', t, 'oi'), 'trancado');
  perform teste.falha(format('select public.manage_topic(%s, %L)', t, 'unlock'), 'Só o dono e os moderadores');
  perform teste.como(ana);
  p := public.community_members_page(c) -> 'items';
  perform public.kick_author('topic', t);
  perform teste.ok(jsonb_array_length(public.community_members_page(c, 'banned') -> 'items') = 0, 'expulsão de anônimo não revela quem é');
  perform teste.ok(public.community_members_page(c) -> 'items' = p and (public.community_page(c) ->> 'members')::int = 2, 'a lista e o número de membros não mudam');
  perform teste.como(bia);
  perform teste.falha(format('select public.join_community(%s)', c), 'não pode participar');
  perform teste.falha(format('select public.topic_page(%s)', t), 'só para membros');
  perform public.leave_community(c);
  perform teste.falha(format('select public.join_community(%s)', c), 'não pode participar');

  -- Anônima da própria dona: a moderadora recebe a mesma resposta de sempre, e nada acontece.
  perform teste.como(duda);
  perform public.join_community(c);
  perform teste.como(ana);
  perform public.manage_member(c, duda, 'approve');
  perform public.manage_member(c, duda, 'promote');
  t := public.create_topic(c, 'Segredo da dona', 'Também adio', true);
  perform teste.como(duda);
  perform public.kick_author('topic', t);
  perform teste.como(ana);
  perform teste.ok(public.community_page(c) ->> 'role' = 'owner', 'dona anônima não é expulsa nem revelada');
  -- Expulsar às claras quem já estava expulso em segredo funciona como com qualquer membro.
  perform public.manage_member(c, bia, 'kick');
  perform teste.ok(jsonb_array_length(public.community_members_page(c, 'banned') -> 'items') = 1, 'expulsão aberta entra na lista');

  -- Bloquear quem modera não protege de moderação; para os outros membros o bloqueio continua valendo.
  perform teste.como(caio);
  perform public.join_community(c);
  perform public.set_my_searchable(false);
  perform teste.como(duda);
  perform teste.ok((public.community_page(c) ->> 'waiting')::int = 1 and jsonb_array_length(public.community_members_page(c, 'pending') -> 'items') = 1, 'pedido de quem está fora da busca aparece');
  perform public.manage_member(c, caio, 'approve');
  perform teste.como(caio);
  t := public.create_topic(c, 'Compre já', 'spam');
  perform public.block_user(duda);
  perform teste.ok(public.community_page(c) -> 'owner' ->> 'name' = 'Ana', 'dona aparece');
  perform public.block_user(ana);
  perform teste.ok(jsonb_typeof(public.community_page(c) -> 'owner') = 'null', 'com bloqueio, a dona não aparece');
  perform teste.como(duda);
  perform teste.ok(public.community_members_page(c)::text like '%Caio%', 'quem bloqueou a moderadora continua na lista dela');
  perform public.manage_topic(t, 'delete');
  perform public.manage_member(c, caio, 'kick');
  perform teste.como(caio);
  perform public.unblock_user(duda);
  perform public.unblock_user(ana);
  perform public.set_my_searchable(true);

  -- Enquete: um voto por pessoa, que muda; encerrada não aceita.
  perform teste.como(caio);
  perform teste.falha(format('select public.create_poll(%s, %L, array[%L])', outra, 'Café?', 'sim'), 'de 2 a 10 opções');
  perform public.create_poll(outra, 'Café ou chá?', array['Café', 'Chá', ' ']);
  p := public.polls_of(outra) -> 'items' -> 0;
  perform teste.ok(jsonb_array_length(p -> 'options') = 2, 'opção vazia sai');
  opt := (p -> 'options' -> 0 ->> 'id')::bigint;
  perform public.vote_poll((p ->> 'id')::bigint, opt);
  perform public.vote_poll((p ->> 'id')::bigint, (p -> 'options' -> 1 ->> 'id')::bigint);
  p := public.polls_of(outra) -> 'items' -> 0;
  perform teste.ok((p -> 'options' -> 0 ->> 'votes')::int = 0 and (p -> 'options' -> 1 ->> 'votes')::int = 1, 'voto muda de opção');
  perform teste.falha(format('select public.vote_poll(%s, 999999)', p ->> 'id'), 'Escolha uma das opções');
  reset role;
  update public.polls set closes_at = now() - interval '1 hour';
  set local role authenticated;
  perform teste.falha(format('select public.vote_poll(%s, %s)', p ->> 'id', opt), 'já foi encerrada');

  -- Evento só no futuro.
  perform teste.falha(format('select public.create_event(%s, %L, now() - interval ''1 day'', %L, %L)', outra, 'Encontrão', '', ''), 'no futuro');
  perform public.create_event(outra, 'Encontrão', now() + interval '3 days', 'Praça', '');
  perform teste.ok(jsonb_array_length(public.community_page(outra) -> 'events') = 1, 'evento na página');

  -- Relacionadas e busca por nome sem acento.
  perform teste.como(ana);
  perform public.set_related(c, array[outra, c]);
  perform teste.ok(jsonb_array_length(public.community_page(c) -> 'related') = 1, 'relacionada, sem ela mesma');
  perform teste.ok((public.browse_communities(null, 'SO MAIS DEZ') ->> 'total')::int = 1, 'busca sem acento');

  -- Dono: transfere antes de sair; conta excluída passa a comunidade adiante.
  perform teste.falha(format('select public.leave_community(%s)', outra), 'Transfira');
  perform teste.como(duda);
  perform public.join_community(outra);

  -- Transferir: só o dono, só para membro. Quem transfere vira moderador e perde os poderes de dono.
  perform teste.falha(format('select public.manage_member(%s, %L, %L)', outra, duda, 'transfer'), 'Só o dono da comunidade');
  perform teste.como(ana);
  perform teste.falha(format('select public.manage_member(%s, %L, %L)', outra, bia, 'transfer'), 'Atualize a página');
  perform public.manage_member(outra, duda, 'transfer');
  p := public.community_page(outra);
  perform teste.ok(p -> 'owner' ->> 'name' = 'Duda' and p ->> 'role' = 'moderator' and p -> 'moderators' -> 0 ->> 'name' = 'Ana', 'transferida: nova dona, e a antiga modera');
  perform teste.falha(format('select public.manage_member(%s, %L, %L)', outra, caio, 'promote'), 'Só o dono da comunidade');
  perform teste.como(duda);
  perform public.manage_member(outra, ana, 'transfer');
  perform teste.como(ana);
  perform public.manage_member(outra, duda, 'demote');
  perform teste.ok(public.community_page(outra) ->> 'role' = 'owner' and jsonb_array_length(public.community_page(outra) -> 'moderators') = 0, 'devolvida, e a moderadora volta a ser membro');

  perform public.manage_member(outra, duda, 'promote');
  perform public.manage_member(c, duda, 'kick');
  reset role;
  update public.communities set photo_url = 'http://x/storage/v1/object/public/photos/' || ana || '/b.jpg' where id = outra;
  delete from auth.users where id = ana;
  perform teste.ok((select owner = duda and photo_url is null from public.communities where id = outra), 'moderadora herda a comunidade, sem a foto que sumiu');
  perform teste.ok(not exists (select 1 from public.communities where id = c), 'sem membros, some');
  raise notice 'comunidades ok';
end;
$$;
rollback;
