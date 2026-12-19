-- Casos de perfil.sql. Esperado: "perfil ok".
do $$
declare
  ana uuid := teste.conta('Ana');
  bia uuid := teste.conta('Bia', '2000-02-29');
  caio uuid := teste.conta('Caio');
  dino uuid := teste.conta('Dino');
  nova uuid := teste.conta('Nova', null);
  menor uuid := teste.conta('Menor', (now() - interval '15 years')::date);
  extras uuid[];
  p jsonb;
begin
  perform teste.amigos(ana, bia);
  perform teste.amigos(bia, caio);
  perform teste.amigos(bia, dino);
  set local role authenticated;

  -- Conta sem data de nascimento ou menor de idade não usa a rede e não aparece para estranhos.
  perform teste.como(nova);
  perform teste.falha('select public.home_page()', 'maiores de 18');
  perform teste.como(menor);
  perform teste.falha('select public.home_page()', 'maiores de 18');
  perform teste.como(ana);
  perform teste.falha(format('select public.profile_page(%L)', nova), 'Perfil não encontrado.');
  perform teste.falha(format('select public.profile_page(%L)', menor), 'Perfil não encontrado.');
  perform teste.falha('select public.set_my_birth_date(''1991-01-01'')', 'já foi informada');
  perform teste.como(nova);
  perform public.set_my_birth_date('1995-05-05');
  perform teste.ok((public.home_page() -> 'head' ->> 'name') = 'Nova', 'conta nova entra depois de informar a data');

  -- Campos: valida, guarda, apaga com texto vazio e respeita a visibilidade.
  perform teste.como(bia);
  perform teste.falha('select public.save_my_details(''{"senha":"x"}'')', 'Confira os campos');
  perform teste.falha(format('select public.save_my_details(%L)', jsonb_build_object('humor', repeat('a', 2001))), 'Confira os campos');
  perform public.save_my_details('{"humor":"seco","religiao":"nenhuma","cidade":"Piumhi","estilo":"urbano"}', '{"cidade":"me","idade":"friends"}');
  perform public.save_my_details('{"estilo":""}');
  perform teste.ok(not (public.my_details() -> 'details' ? 'estilo'), 'campo vazio é apagado');
  perform teste.como(ana);
  p := public.profile_page(bia);
  perform teste.ok(p -> 'details' ->> 'religiao' = 'nenhuma' and not (p -> 'details' ? 'cidade'), 'amiga vê religião e não vê o campo só eu');
  perform teste.ok(p ->> 'birthday' = '02-29' and (p ->> 'age')::int >= 26, 'aniversário e idade para a amiga');
  perform teste.ok((p -> 'counts' ->> 'friends')::int = 3 and jsonb_array_length(p -> 'friends') = 3, 'amigos no perfil');
  perform teste.ok(p -> 'head' ->> 'email' is null and p::text not like '%@example.invalid%', 'e-mail nunca aparece');
  perform teste.como(caio);
  p := public.profile_page(ana);
  perform teste.ok((p ->> 'birthday') is null and (p ->> 'can_request')::boolean, 'estranho não vê aniversário e pode pedir amizade');
  perform teste.ok((p -> 'mutual' ->> 'total')::int = 1, 'amiga em comum');

  -- Fã e avaliação são só de amigos; a média sai em percentual, a partir de 3 votos, e ninguém vê quem votou.
  perform teste.falha(format('select public.set_fan(%L, true)', ana), 'só entre amigos');
  perform teste.falha(format('select public.rate_friend(%L, 3, 3, 3)', ana), 'só entre amigos');
  perform public.set_fan(bia, true);
  perform public.rate_friend(bia, 3, 0, 1);
  perform teste.falha(format('select public.rate_friend(%L, 4, 0, 0)', bia), 'de 0 a 3');
  perform teste.como(ana);
  p := public.rate_friend(bia, 1, 0, 1);
  perform teste.ok((p ->> 'trusty') is null and (p ->> 'sexy') is null, 'com 2 votos não há média');
  perform teste.como(dino);
  p := public.rate_friend(bia, 2, 3, 1);
  perform teste.como(ana);
  perform teste.ok((p ->> 'trusty')::int = 67 and (p ->> 'cool') is null and (p ->> 'sexy')::int = 33, 'média das avaliações');
  perform teste.ok(jsonb_array_length(public.fans_of(bia) -> 'items') = 1, 'lista de fãs');
  perform teste.ok(public.profile_page(bia)::text not like '%rater%', 'quem votou não aparece');

  -- Visitas: uma linha por dia, contagem por abertura; quem desliga some e deixa de ver.
  perform public.visit_profile(bia);
  perform public.visit_profile(bia);
  perform teste.como(bia);
  p := public.home_page();
  perform teste.ok(jsonb_array_length(p -> 'visitors') = 1 and (p -> 'views' ->> 'total')::int = 2, 'visitante e visualizações');
  perform public.visit_profile(ana);
  perform public.save_my_privacy('all', 'all', false, true);
  perform teste.ok(jsonb_typeof(public.home_page() -> 'visitors') = 'null', 'quem desliga não vê visitantes');
  perform public.visit_profile(ana);
  perform teste.como(ana);
  perform teste.ok(jsonb_array_length(public.home_page() -> 'visitors') = 0, 'quem desliga não aparece como visitante, nem pelas visitas antigas');

  -- Sugestão: amigo de amigo.
  perform teste.ok((select string_agg(s ->> 'name', ',' order by s ->> 'name') from jsonb_array_elements(public.home_page() -> 'suggestions') s) = 'Caio,Dino', 'sugestão de amizade');

  -- Grupos e paqueras.
  perform public.set_friend_groups(bia, array['melhores', 'escola', 'inventado']);
  perform teste.ok(jsonb_array_length(public.my_friend_groups() -> bia::text) = 2, 'grupos válidos');
  perform teste.ok(not public.set_crush(caio, true), 'paquera sozinha não avisa');
  perform teste.ok((public.my_crushes() -> 0 ->> 'mutual')::boolean = false, 'paquera pendente');
  perform teste.como(caio);
  perform teste.ok(public.set_crush(ana, true), 'paquera dos dois lados avisa');

  -- Desfazer a amizade apaga fã, voto e grupos dos dois lados.
  perform public.remove_friend(bia);
  perform teste.ok(jsonb_array_length(public.fans_of(bia) -> 'items') = 0, 'fã some com a amizade');
  perform teste.ok((public.profile_page(bia) -> 'ratings' ->> 'trusty') is null, 'voto some com a amizade');

  -- Bloqueio: nada de perfil, amigos ou fãs, nos dois sentidos.
  perform teste.como(bia);
  perform public.block_user(caio);
  perform teste.ok(public.my_blocks() -> 0 ->> 'name' = 'Caio', 'bloqueados aparecem para quem bloqueou');
  perform teste.ok(not (public.my_blocks() -> 0 ? 'avatar_url') and not (public.my_blocks() -> 0 ? 'friends'), 'bloqueado só com nome e @');
  perform teste.falha(format('select public.profile_page(%L)', caio), 'Perfil não encontrado.');
  perform teste.como(caio);
  perform teste.falha(format('select public.friends_of(%L)', bia), 'Perfil não encontrado.');
  perform teste.falha(format('select public.fans_of(%L)', bia), 'Perfil não encontrado.');

  -- Fora da busca: some para estranhos, continua para amigos.
  perform teste.como(ana);
  perform public.set_my_searchable(false);
  perform teste.como(nova);
  perform teste.falha(format('select public.profile_page(%L)', ana), 'Perfil não encontrado.');
  perform teste.como(bia);
  perform teste.ok(public.profile_page(ana) -> 'head' ->> 'name' = 'Ana', 'amiga continua vendo');

  -- Atualização de amigo não mostra a estranhos quem está fora da busca.
  perform teste.como(caio);
  perform public.send_friend_request(dino);
  perform teste.como(dino);
  perform public.respond_friend_request(caio, true);
  perform public.set_my_searchable(false);
  perform teste.como(bia);
  perform public.unblock_user(caio);
  perform public.remove_friend(dino);
  perform public.send_friend_request(caio);
  perform teste.como(caio);
  perform public.respond_friend_request(bia, true);
  perform teste.como(bia);
  perform teste.ok(public.home_page()::text not like '%Dino%', 'amizade com quem está fora da busca não vaza');

  -- Pedido de conta suspensa sai da lista e do aviso.
  perform teste.como(nova);
  perform public.send_friend_request(bia);
  perform teste.como(bia);
  perform teste.ok((public.home_page() -> 'pending' ->> 'requests')::int = 1, 'pedido conta');
  reset role;
  update public.profiles set suspended_at = now() where id = nova;
  set local role authenticated;
  perform teste.ok((public.home_page() -> 'pending' ->> 'requests')::int = 0 and jsonb_array_length(public.my_friends() -> 'incoming') = 0, 'pedido de suspensa some');

  -- Sem limite de amigos; até 1000 pedidos a cada 24 horas.
  reset role;
  select array_agg(teste.conta('Extra ' || i)) into extras from generate_series(1, 1003) i;
  insert into public.friendships (requester, addressee, status) select ana, x, 'accepted' from unnest(extras[1:1000]) x;
  perform teste.amigos(ana, extras[1001]);
  insert into public.friend_request_log (requester, addressee) select dino, x from unnest(extras[1:999]) x;
  set local role authenticated;
  perform teste.como(bia);
  perform teste.ok((public.profile_page(ana) -> 'counts' ->> 'friends')::int = 1002, 'passa de 1000 amigos');
  perform teste.como(dino);
  perform teste.ok(public.send_friend_request(extras[1002]) = 'sent', 'o pedido 1000 do dia sai');
  perform teste.falha(format('select public.send_friend_request(%L)', extras[1003]), 'limite de pedidos de hoje');

  -- Nada de leitura direta nem de funções internas.
  perform teste.ok((select count(*) from public.ratings) = 0 and (select count(*) from public.crushes) = 0, 'sem leitura direta');
  perform teste.falha(format('select public.person_head(%L, %L)', ana, bia), 'permission denied');
  raise notice 'perfil ok';
end;
$$;
rollback;
