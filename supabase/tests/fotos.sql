-- Casos de fotos.sql. Esperado: "fotos ok".
do $$
declare
  ana uuid := teste.conta('Ana');
  bia uuid := teste.conta('Bia');
  caio uuid := teste.conta('Caio');
  aberto bigint;
  fechado bigint;
  f bigint;
  g bigint;
  p jsonb;
  url text;
begin
  perform teste.amigos(ana, bia);
  set local role authenticated;
  perform teste.como(ana);
  url := 'https://x.supabase.co/storage/v1/object/public/photos/' || ana || '/a1.jpg';
  aberto := public.save_album(null, 'Capitólio', false);
  fechado := public.save_album(null, 'Família', true);
  perform teste.falha('select public.save_album(null, '''', false)', 'de 1 a 60');
  perform teste.falha(format('select public.add_photo(%s, %L)', aberto, replace(url, ana::text, bia::text)), 'Foto inválida.');
  f := public.add_photo(aberto, url, 'cachoeira');
  perform public.add_photo(aberto, url, '');
  g := public.add_photo(fechado, url, 'vó');

  -- Álbum só de amigos não aparece nem abre para estranhos.
  perform teste.como(caio);
  perform teste.ok(jsonb_array_length(public.albums_of(ana) -> 'items') = 1, 'estranho vê um álbum');
  perform teste.falha(format('select public.album_page(%s)', fechado), 'Álbum não encontrado.');
  perform teste.falha(format('select public.photo_page(%s)', g), 'Foto não encontrada.');
  perform teste.falha(format('select public.add_photo(%s, %L)', aberto, url), 'Álbum não encontrado.');
  perform teste.ok((public.profile_page(ana) -> 'counts' ->> 'photos')::int = 2, 'contagem respeita a privacidade');

  -- Amiga vê, comenta; duas fotos seguidas viram uma atualização só.
  perform teste.como(bia);
  perform teste.ok(jsonb_array_length(public.albums_of(ana) -> 'items') = 2, 'amiga vê os dois');
  perform teste.ok((public.home_page() -> 'updates' -> 0 -> 'data' ->> 'count')::int = 2, 'fotos agrupadas na atualização');
  perform public.comment_photo(f, 'que lindo');
  p := public.photo_page(f);
  perform teste.ok(jsonb_array_length(p -> 'comments') = 1 and (p ->> 'total')::int = 2 and p ->> 'next' is not null and p ->> 'prev' is null, 'página da foto');
  perform teste.falha(format('select public.delete_photo(%s)', f), 'Foto não encontrada.');

  -- Marcação: só o dono marca, só amigos; a pessoa tira a própria.
  perform teste.falha(format('select public.tag_photo(%s, %L, true)', f, bia), 'Só o dono da foto');
  perform teste.como(ana);
  perform teste.falha(format('select public.tag_photo(%s, %L, true)', f, caio), 'Só o dono da foto');
  perform public.tag_photo(f, bia, true);
  perform teste.ok(jsonb_array_length(public.photos_with(bia) -> 'photos') = 1, 'fotos comigo');
  perform teste.como(bia);
  perform public.tag_photo(f, bia, false);
  perform teste.ok(jsonb_array_length(public.photos_with(bia) -> 'photos') = 0, 'marcação retirada');

  -- Marcação de quem está fora da busca não aparece para estranhos. Bloqueio esconde marcação e comentário de todos, e a
  -- pessoa marcada ainda consegue tirar a marcação.
  perform teste.como(ana);
  perform public.tag_photo(f, bia, true);
  perform teste.como(bia);
  perform public.set_my_searchable(false);
  perform teste.como(caio);
  perform teste.ok(jsonb_array_length(public.photo_page(f) -> 'tags') = 0, 'marcação de quem está fora da busca');
  perform teste.ok(jsonb_array_length(public.photo_page(f) -> 'comments') = 1, 'comentário aparece');
  perform teste.como(bia);
  perform public.set_my_searchable(true);
  perform public.block_user(ana);
  perform teste.como(caio);
  perform teste.ok(jsonb_array_length(public.photo_page(f) -> 'comments') = 0 and jsonb_array_length(public.photo_page(f) -> 'tags') = 0, 'bloqueio esconde de todos');
  perform teste.ok((public.profile_page(bia) -> 'counts' ->> 'photos_with')::int = 0, 'fotos comigo sem a foto de quem foi bloqueado');
  perform teste.como(bia);
  perform public.tag_photo(f, bia, false);
  reset role;
  perform teste.ok(not exists (select 1 from public.photo_tags where person = bia), 'marcação retirada depois do bloqueio');
  set local role authenticated;

  -- Limite de fotos por conta.
  perform teste.como(ana);
  for i in 1..97 loop
    perform public.add_photo(aberto, url);
  end loop;
  perform teste.falha(format('select public.add_photo(%s, %L)', aberto, url), 'limite de fotos');
  perform teste.ok(jsonb_array_length(public.delete_album(aberto)) = 99, 'apagar o álbum devolve os arquivos');

  -- Vídeo do YouTube.
  perform teste.falha('select public.add_video(''http://x'', ''Título'')', 'link de um vídeo');
  perform public.add_video('dQw4w9WgXcQ', 'Clássico');
  perform teste.ok(jsonb_array_length(public.videos_of(ana) -> 'items') = 1, 'vídeo');
  raise notice 'fotos ok';
end;
$$;
rollback;
