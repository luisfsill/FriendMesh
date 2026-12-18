-- Friend Mesh: álbuns, fotos com comentários e marcações, e vídeos do YouTube.
-- Rode DEPOIS de perfil.sql. Pode rodar de novo sem problema.
-- O arquivo fica no bucket público "photos", em <id da conta>/<nome aleatório>.jpg: quem tem o link direto abre a foto,
-- mesmo em álbum só de amigos. As listas passam pelas funções abaixo, que respeitam a privacidade.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos own folder read" on storage.objects;
create policy "photos own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "photos own folder insert" on storage.objects;
create policy "photos own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "photos own folder delete" on storage.objects;
create policy "photos own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table if not exists public.albums (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  friends_only boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists albums_owner on public.albums (owner, created_at desc);

create table if not exists public.photos (
  id bigint generated always as identity primary key,
  album bigint not null references public.albums (id) on delete cascade,
  owner uuid not null references auth.users (id) on delete cascade,
  url text not null,
  caption text not null default '' check (char_length(caption) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists photos_album on public.photos (album, id);
create index if not exists photos_owner on public.photos (owner);

create table if not exists public.photo_comments (
  id bigint generated always as identity primary key,
  photo bigint not null references public.photos (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists photo_comments_photo on public.photo_comments (photo, id);
create index if not exists photo_comments_author on public.photo_comments (author);

create table if not exists public.photo_tags (
  photo bigint not null references public.photos (id) on delete cascade,
  person uuid not null references auth.users (id) on delete cascade,
  primary key (photo, person)
);
create index if not exists photo_tags_person on public.photo_tags (person);

create table if not exists public.videos (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users (id) on delete cascade,
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now()
);
create index if not exists videos_owner on public.videos (owner, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['albums', 'photos', 'photo_comments', 'photo_tags', 'videos'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Fotos por conta. Suba o número conforme o espaço do plano do Supabase.
create or replace function public.photo_limit()
returns int language sql immutable set search_path = ''
as $$ select 100; $$;

create or replace function public.album_open(a public.albums, viewer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select a.owner = viewer or (public.visible_to(a.owner, viewer) and (not a.friends_only or public.are_friends(a.owner, viewer)));
$$;

-- O álbum, se quem chama pode ver; senão, o mesmo erro de um álbum que não existe.
create or replace function public.require_album(aid bigint, viewer uuid)
returns public.albums language plpgsql stable security definer set search_path = ''
as $$
declare a public.albums;
begin
  select * into a from public.albums where id = aid;
  if a.id is null or not public.album_open(a, viewer) then
    raise exception 'Álbum não encontrado.' using errcode = '42501';
  end if;
  return a;
end;
$$;

create or replace function public.albums_of(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid), 'limit', public.photo_limit(),
    'used', case when uid = me then (select count(*) from public.photos where owner = me) end,
    'with_count', (select count(*) from public.photo_tags where person = uid),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'title', a.title, 'friends_only', a.friends_only, 'created_at', a.created_at,
        'photos', (select count(*) from public.photos p where p.album = a.id),
        'cover', (select p.url from public.photos p where p.album = a.id order by p.id limit 1)
      ) order by a.created_at desc)
      from public.albums a where a.owner = uid and public.album_open(a, me)
    ), '[]')
  );
end;
$$;

-- Cria (aid null) ou edita um álbum. Devolve o id.
create or replace function public.save_album(aid bigint, album_title text, only_friends boolean)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  name text := trim(coalesce(album_title, ''));
  saved bigint;
begin
  if char_length(name) not between 1 and 60 then
    raise exception 'O título do álbum precisa ter de 1 a 60 caracteres.' using errcode = '42501';
  end if;
  if aid is null then
    if (select count(*) from public.albums where owner = me) >= 50 then
      raise exception 'Você já tem 50 álbuns.' using errcode = '42501';
    end if;
    insert into public.albums (owner, title, friends_only) values (me, name, coalesce(only_friends, false)) returning id into saved;
  else
    update public.albums set title = name, friends_only = coalesce(only_friends, false) where id = aid and owner = me returning id into saved;
    if saved is null then
      raise exception 'Álbum não encontrado.' using errcode = '42501';
    end if;
  end if;
  return saved;
end;
$$;

-- Devolve os endereços das fotos para o app tirar os arquivos do Storage.
create or replace function public.delete_album(aid bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  urls jsonb;
begin
  select coalesce(jsonb_agg(url), '[]') into urls from public.photos where album = aid and owner = me;
  delete from public.albums where id = aid and owner = me;
  if not found then
    raise exception 'Álbum não encontrado.' using errcode = '42501';
  end if;
  delete from public.updates where actor = me and kind = 'photo' and data ->> 'album' = aid::text;
  return urls;
end;
$$;

create or replace function public.album_page(aid bigint)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  a public.albums := public.require_album(aid, me);
begin
  return jsonb_build_object(
    'id', a.id, 'title', a.title, 'friends_only', a.friends_only, 'head', public.person_head(me, a.owner),
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'url', p.url, 'caption', p.caption) order by p.id) from public.photos p where p.album = a.id
    ), '[]')
  );
end;
$$;

create or replace function public.add_photo(aid bigint, photo_url text, words text default '')
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  a public.albums;
  new_id bigint;
begin
  select * into a from public.albums where id = aid and owner = me;
  if a.id is null then
    raise exception 'Álbum não encontrado.' using errcode = '42501';
  end if;
  if photo_url is null or photo_url !~ ('^https?://[^/]+/storage/v1/object/public/photos/' || me::text || '/[A-Za-z0-9_-]+\.jpg$') then
    raise exception 'Foto inválida.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('photo:' || me::text, 0));
  if (select count(*) from public.photos where owner = me) >= public.photo_limit() then
    raise exception 'Você chegou ao limite de fotos. Apague alguma para enviar outra.' using errcode = '42501';
  end if;
  insert into public.photos (album, owner, url, caption) values (aid, me, photo_url, left(trim(coalesce(words, '')), 300)) returning id into new_id;
  if not a.friends_only then
    perform public.add_update(me, 'photo', null, jsonb_build_object('album', aid, 'title', a.title, 'count', 1));
  end if;
  return new_id;
end;
$$;

create or replace function public.edit_photo(pid bigint, words text)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  update public.photos set caption = left(trim(coalesce(words, '')), 300) where id = pid and owner = me;
  if not found then
    raise exception 'Foto não encontrada.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.delete_photo(pid bigint)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  gone text;
begin
  delete from public.photos where id = pid and owner = me returning url into gone;
  if gone is null then
    raise exception 'Foto não encontrada.' using errcode = '42501';
  end if;
  return gone;
end;
$$;

create or replace function public.require_photo(pid bigint, viewer uuid)
returns public.photos language plpgsql stable security definer set search_path = ''
as $$
declare p public.photos;
begin
  select * into p from public.photos where id = pid;
  if p.id is null or not (select public.album_open(a, viewer) from public.albums a where a.id = p.album) then
    raise exception 'Foto não encontrada.' using errcode = '42501';
  end if;
  return p;
end;
$$;

create or replace function public.photo_page(pid bigint)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  p public.photos := public.require_photo(pid, me);
begin
  return jsonb_build_object(
    'id', p.id, 'url', p.url, 'caption', p.caption, 'created_at', p.created_at, 'head', public.person_head(me, p.owner),
    'album', (select jsonb_build_object('id', a.id, 'title', a.title) from public.albums a where a.id = p.album),
    'position', (select count(*) from public.photos x where x.album = p.album and x.id <= p.id),
    'total', (select count(*) from public.photos x where x.album = p.album),
    'prev', (select max(id) from public.photos x where x.album = p.album and x.id < p.id),
    'next', (select min(id) from public.photos x where x.album = p.album and x.id > p.id),
    'tags', coalesce((
      select jsonb_agg(public.person(me, t.person)) from public.photo_tags t
      where t.photo = p.id and not public.blocked_between(p.owner, t.person) and (me = p.owner or public.visible_to(t.person, me))
    ), '[]'),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'created_at', c.created_at, 'author', public.person(me, c.author)) order by c.id)
      from public.photo_comments c where c.photo = p.id and public.post_ok(c.author, p.owner, me)
    ), '[]')
  );
end;
$$;

create or replace function public.comment_photo(pid bigint, words text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  p public.photos := public.require_photo(pid, me);
  b text := trim(coalesce(words, ''));
begin
  if char_length(b) not between 1 and 1000 then
    raise exception 'O comentário precisa ter de 1 a 1000 caracteres.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('comment:' || me::text, 0));
  if (select count(*) from public.photo_comments where author = me and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Muitos comentários seguidos. Tente de novo mais tarde.' using errcode = '42501';
  end if;
  insert into public.photo_comments (photo, author, body) values (pid, me, b);
  if p.owner <> me then
    perform public.queue_social_push(p.owner, 'comment', '{nome} comentou uma foto sua.', '/foto/' || pid::text);
  end if;
end;
$$;

create or replace function public.delete_photo_comment(cid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  delete from public.photo_comments c using public.photos p where c.id = cid and p.id = c.photo and me in (c.author, p.owner);
  if not found then
    raise exception 'Comentário não encontrado.' using errcode = '42501';
  end if;
end;
$$;

-- O dono marca amigos; cada pessoa tira a própria marcação.
create or replace function public.tag_photo(pid bigint, uid uuid, on_tag boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  p public.photos;
begin
  if on_tag then
    p := public.require_photo(pid, me);
    if p.owner <> me or not (uid = me or public.are_friends(me, uid)) then
      raise exception 'Só o dono da foto marca os amigos dele.' using errcode = '42501';
    end if;
    if (select count(*) from public.photo_tags where photo = pid) >= 30 then
      raise exception 'Uma foto aceita até 30 marcações.' using errcode = '42501';
    end if;
    insert into public.photo_tags (photo, person) values (pid, uid) on conflict do nothing;
    if found and uid <> me then
      perform public.queue_social_push(uid, 'tag', '{nome} marcou você em uma foto.', '/foto/' || pid::text);
    end if;
  else
    -- Sem conferir a foto: depois de um bloqueio a pessoa marcada não a abre mais, e ainda assim tira a marcação.
    delete from public.photo_tags t using public.photos x where x.id = pid and t.photo = pid and t.person = uid and me in (x.owner, uid);
  end if;
end;
$$;

create or replace function public.tagged_photos(uid uuid, viewer uuid)
returns setof public.photos language sql stable security definer set search_path = ''
as $$
  select p.* from public.photo_tags t join public.photos p on p.id = t.photo join public.albums a on a.id = p.album
  where t.person = uid and not public.blocked_between(p.owner, uid) and public.album_open(a, viewer);
$$;

create or replace function public.photos_with(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'url', p.url, 'caption', p.caption) order by p.id desc)
      from public.tagged_photos(uid, me) p
    ), '[]')
  );
end;
$$;

create or replace function public.videos_of(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', v.id, 'youtube_id', v.youtube_id, 'title', v.title, 'created_at', v.created_at) order by v.id desc)
      from public.videos v where v.owner = uid
    ), '[]')
  );
end;
$$;

create or replace function public.add_video(youtube text, video_title text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  name text := trim(coalesce(video_title, ''));
begin
  if coalesce(youtube, '') !~ '^[A-Za-z0-9_-]{11}$' then
    raise exception 'Cole o link de um vídeo do YouTube.' using errcode = '42501';
  end if;
  if char_length(name) not between 1 and 120 then
    raise exception 'O título do vídeo precisa ter de 1 a 120 caracteres.' using errcode = '42501';
  end if;
  if (select count(*) from public.videos where owner = me) >= 100 then
    raise exception 'Você já tem 100 vídeos.' using errcode = '42501';
  end if;
  insert into public.videos (owner, youtube_id, title) values (me, youtube, name);
  perform public.add_update(me, 'video', null, jsonb_build_object('title', name));
end;
$$;

create or replace function public.delete_video(vid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  delete from public.videos where id = vid and owner = me;
  if not found then
    raise exception 'Vídeo não encontrado.' using errcode = '42501';
  end if;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['album_open(public.albums, uuid)', 'require_album(bigint, uuid)', 'require_photo(bigint, uuid)', 'photo_limit()', 'tagged_photos(uuid, uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'albums_of(uuid)', 'save_album(bigint, text, boolean)', 'delete_album(bigint)', 'album_page(bigint)', 'add_photo(bigint, text, text)',
    'edit_photo(bigint, text)', 'delete_photo(bigint)', 'photo_page(bigint)', 'comment_photo(bigint, text)', 'delete_photo_comment(bigint)',
    'tag_photo(bigint, uuid, boolean)', 'photos_with(uuid)', 'videos_of(uuid)', 'add_video(text, text)', 'delete_video(bigint)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
