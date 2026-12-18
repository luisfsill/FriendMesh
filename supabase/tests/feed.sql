-- Casos de feed.sql e do feed do Início (home_page). Esperado: "feed ok".
do $$
declare
  ana uuid := teste.conta('Ana Paula');
  bia uuid := teste.conta('Bia');
  cris uuid := teste.conta('Cris');
  chefe uuid := teste.conta('Equipe');
  aberto bigint;
  fechado bigint;
  post bigint;
  feed jsonb;
begin
  perform teste.amigos(ana, cris);
  update public.profiles set role = 'admin' where id = chefe;
  insert into public.albums (owner, title) values (ana, 'Praia') returning id into aberto;
  insert into public.albums (owner, title, friends_only) values (ana, 'Família', true) returning id into fechado;
  perform public.add_update(ana, 'photo', null, jsonb_build_object('album', aberto, 'title', 'Praia', 'count', 1));
  perform public.add_update(ana, 'photo', null, jsonb_build_object('album', fechado, 'title', 'Família', 'count', 1));

  -- Escrever: texto com formatação ou foto da própria pasta.
  set local role authenticated;
  perform teste.como(ana);
  post := public.create_post('Oi, <b>rede</b>!');
  perform teste.falha('select public.create_post('''')', 'Escreva até 1024');
  perform teste.falha('select public.create_post(''oi'', ''https://x.com/foto.jpg'')', 'Foto inválida');

  -- Quem não é amigo vê o post e o álbum aberto, mas não o álbum só para amigos; não apaga o post, mas denuncia.
  perform teste.como(bia);
  feed := public.home_page() -> 'updates';
  perform teste.ok(exists (select 1 from jsonb_array_elements(feed) x where x ->> 'kind' = 'post' and (x ->> 'id')::bigint = post and x -> 'data' ->> 'body' = 'Oi, <b>rede</b>!'), 'quem não é amigo vê o post');
  perform teste.ok(exists (select 1 from jsonb_array_elements(feed) x where x ->> 'kind' = 'photo' and (x -> 'data' ->> 'album')::bigint = aberto), 'e a foto do álbum aberto');
  perform teste.ok((select count(*) from jsonb_array_elements(feed) x where x ->> 'kind' = 'friend' and x -> 'actor' ->> 'id' in (ana::text, cris::text)) = 1, 'amizade nova aparece uma vez só');
  perform teste.ok(not exists (select 1 from jsonb_array_elements(feed) x where x ->> 'kind' = 'photo' and (x -> 'data' ->> 'album')::bigint = fechado), 'mas não a do álbum só para amigos');
  perform teste.falha(format('select public.delete_post(%s)', post), 'Post não encontrado');
  perform public.report_abuse('post', post::text, 'Spam ou golpe');

  -- Amigo vê o álbum só para amigos.
  perform teste.como(cris);
  feed := public.home_page() -> 'updates';
  perform teste.ok(exists (select 1 from jsonb_array_elements(feed) x where x ->> 'kind' = 'photo' and (x -> 'data' ->> 'album')::bigint = fechado), 'amigo vê o álbum só para amigos');

  -- A equipe apaga.
  perform teste.como(chefe);
  perform public.delete_post(post);
  reset role;
  perform teste.ok(not exists (select 1 from public.posts where id = post), 'a equipe apaga o post');
  perform teste.ok(exists (select 1 from public.reports where kind = 'post' and ref = post::text), 'a denúncia do post ficou registrada');
  raise notice 'feed ok';
end;
$$;
rollback;
