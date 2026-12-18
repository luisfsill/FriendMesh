-- Friend Mesh: recados (a página pública de cada pessoa) e depoimentos (só de amigos, com aprovação).
-- Rode DEPOIS de perfil.sql. Pode rodar de novo sem problema.
-- As fotos dos recados ficam no bucket público "wall" (o do mural antigo), em <id de quem escreveu>/<nome aleatório>.jpg.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wall', 'wall', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Como em avatars: cada conta só grava, lista e apaga a própria pasta; o link público é lido por quem recebe o post.
drop policy if exists "wall own folder read" on storage.objects;
create policy "wall own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'wall' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "wall own folder insert" on storage.objects;
create policy "wall own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'wall' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "wall own folder delete" on storage.objects;
create policy "wall own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'wall' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table if not exists public.scraps (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) <= 4000),
  image_url text,
  friends_only boolean not null default false,
  created_at timestamptz not null default now(),
  -- Número da publicação no mural antigo (virada.sql).
  legacy_id bigint unique,
  check (char_length(body) > 0 or image_url is not null)
);
create index if not exists scraps_owner on public.scraps (owner, created_at desc);
create index if not exists scraps_author on public.scraps (author, created_at);

create table if not exists public.testimonials (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) <= 4000),
  image_url text,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  legacy_id bigint unique,
  check (owner <> author)
);
create index if not exists testimonials_owner on public.testimonials (owner, status, created_at desc);
create index if not exists testimonials_author on public.testimonials (author, created_at);

-- Sem nenhuma política: só as funções abaixo leem e escrevem.
alter table public.scraps enable row level security;
alter table public.testimonials enable row level security;

-- Tamanho do que se lê: a marcação ([b], [cor=rosa]...) não conta. O texto guardado, com ela, vai até 4000.
create or replace function public.plain_length(t text)
returns int language sql immutable set search_path = ''
as $$
  select char_length(regexp_replace(coalesce(t, ''), '\[/?(b|i|u|cor|link)(=[^\]]*)?\]', '', 'g'));
$$;

-- Recados ------------------------------------------------------------------------------

create or replace function public.can_scrap(what text, uid uuid, viewer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select uid = viewer or (public.visible_to(uid, viewer) and (
    public.are_friends(uid, viewer)
    or (select case when what = 'read' then d.scraps_read else d.scraps_write end from public.profile_details d where d.user_id = uid) = 'all'
  ));
$$;

-- Os recados de uma página que esta pessoa pode ler. Os "só amigos" ficam para o dono, quem escreveu e os amigos do dono.
-- A visibilidade é conferida uma vez por autor, e não por recado.
drop function if exists public.scrap_open(public.scraps, uuid, boolean);
create or replace function public.open_scraps(uid uuid, viewer uuid)
returns setof public.scraps language sql stable security definer set search_path = ''
as $$
  with who as materialized (
    select a.author from (select distinct author from public.scraps where owner = uid) a where public.post_ok(a.author, uid, viewer)
  ), pal as materialized (select public.are_friends(uid, viewer) as yes)
  select s.* from public.scraps s join who on who.author = s.author cross join pal
  where s.owner = uid and (not s.friends_only or pal.yes or viewer in (s.owner, s.author));
$$;

create or replace function public.scraps_of(uid uuid, page int default 1, per int default 10)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  readable boolean;
  size int := least(greatest(coalesce(per, 10), 1), 30);
  result jsonb;
begin
  perform public.require_visible(uid, me);
  readable := public.can_scrap('read', uid, me);
  result := jsonb_build_object(
    'head', public.person_head(me, uid), 'can_read', readable, 'can_write', public.can_scrap('write', uid, me),
    'total', case when readable then (select count(*) from public.open_scraps(uid, me)) else 0 end,
    'items', case when readable then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'body', s.body, 'image_url', s.image_url, 'friends_only', s.friends_only, 'created_at', s.created_at,
        'author', public.person(me, s.author)
      ) order by s.created_at desc, s.id desc)
      from (
        select * from public.open_scraps(uid, me) s
        order by s.created_at desc, s.id desc limit size offset (greatest(page, 1) - 1) * size
      ) s
    ), '[]') else '[]' end
  );
  if uid = me then
    update public.profile_details set scraps_seen_at = now() where user_id = me;
  end if;
  return result;
end;
$$;

create or replace function public.post_scrap(target uuid, scrap_body text, scrap_image text default null)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  b text := coalesce(trim(scrap_body), '');
  new_id bigint;
begin
  if target is null or not public.can_scrap('write', target, me) then
    raise exception 'Esta pessoa só recebe scraps de amigos.' using errcode = '42501';
  end if;
  if char_length(b) > 4000 or public.plain_length(b) > 1024 or (b = '' and scrap_image is null) then
    raise exception 'Escreva até 1024 caracteres ou escolha uma foto.' using errcode = '42501';
  end if;
  if scrap_image is not null
    and scrap_image !~ ('^https?://[^/]+/storage/v1/object/public/wall/' || me::text || '/[A-Za-z0-9_-]+\.jpg$') then
    raise exception 'Foto inválida.' using errcode = '22023';
  end if;
  -- Envios ao mesmo tempo da mesma conta fazem fila: o limite vê o recado anterior.
  perform pg_advisory_xact_lock(hashtextextended('scrap:' || me::text, 0));
  if (select count(*) from public.scraps where author = me and created_at > now() - interval '1 hour') >= 30
    or (target <> me and not public.are_friends(me, target) and (
      select count(*) from public.scraps s where s.author = me and s.owner <> me and s.created_at > now() - interval '1 hour'
        and not public.are_friends(me, s.owner)
    ) >= 10) then
    raise exception 'Muitos scraps seguidos. Tente de novo mais tarde.' using errcode = '42501';
  end if;
  insert into public.scraps (owner, author, body, image_url) values (target, me, b, scrap_image) returning id into new_id;
  if target <> me then
    perform public.queue_social_push(target, 'scrap', '{nome} deixou um scrap para você.', '/recados/' || target::text);
  end if;
  return new_id;
end;
$$;

-- Apaga os recados da lista que são meus ou estão na minha página. Devolve as fotos que eu posso tirar do Storage.
create or replace function public.delete_scraps(ids bigint[])
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  photos jsonb;
  n int;
begin
  with gone as (
    delete from public.scraps where id = any (ids) and me in (owner, author) returning author, image_url
  )
  select coalesce(jsonb_agg(image_url) filter (where author = me and image_url is not null), '[]'), count(*) into photos, n from gone;
  if n = 0 then
    raise exception 'Scrap não encontrado.' using errcode = '42501';
  end if;
  return photos;
end;
$$;

-- Depoimentos -----------------------------------------------------------------------------

create or replace function public.testimonials_list(viewer uuid, uid uuid, st text, max_rows int)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id, 'body', t.body, 'image_url', t.image_url, 'status', t.status, 'created_at', t.created_at,
    'author', public.person(viewer, t.author)
  ) order by t.created_at desc, t.id desc), '[]')
  from (
    select * from public.testimonials x
    where x.owner = uid and x.status = st and public.post_ok(x.author, uid, viewer)
    order by x.created_at desc, x.id desc limit max_rows
  ) t;
$$;

-- pending: os que esperam a minha resposta. mine: os meus para esta pessoa, ainda sem resposta.
create or replace function public.testimonials_of(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'can_write', public.are_friends(me, uid),
    'items', public.testimonials_list(me, uid, 'accepted', 200),
    'pending', case when uid = me then public.testimonials_list(me, uid, 'pending', 200) else '[]' end,
    'mine', case when uid = me then '[]' else coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'body', t.body, 'image_url', t.image_url, 'status', t.status, 'created_at', t.created_at, 'author', public.person(me, me)
      ) order by t.created_at desc)
      from public.testimonials t where t.owner = uid and t.author = me and t.status = 'pending'
    ), '[]') end
  );
end;
$$;

create or replace function public.check_testimonial(words text)
returns text language plpgsql immutable set search_path = ''
as $$
declare b text := coalesce(trim(words), '');
begin
  if b = '' or char_length(b) > 4000 or public.plain_length(b) > 1024 then
    raise exception 'O depoimento precisa ter de 1 a 1024 caracteres.' using errcode = '42501';
  end if;
  return b;
end;
$$;

create or replace function public.write_testimonial(target uuid, words text)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  b text := public.check_testimonial(words);
  me uuid;
  new_id bigint;
begin
  me := public.require_friend(target);
  perform pg_advisory_xact_lock(hashtextextended('testimonial:' || me::text, 0));
  if (select count(*) from public.testimonials where author = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Muitos depoimentos hoje. Tente de novo amanhã.' using errcode = '42501';
  end if;
  insert into public.testimonials (owner, author, body) values (target, me, b) returning id into new_id;
  perform public.queue_social_push(target, 'testimonial', '{nome} escreveu um depoimento para você aprovar.', '/depoimentos/' || target::text);
  return new_id;
end;
$$;

-- Editar devolve o depoimento para aprovação.
create or replace function public.edit_testimonial(tid bigint, words text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  b text := public.check_testimonial(words);
  me uuid := public.require_member();
begin
  update public.testimonials set body = b, status = 'pending' where id = tid and author = me;
  if not found then
    raise exception 'Depoimento não encontrado.' using errcode = '42501';
  end if;
end;
$$;

-- Recusar apaga sem avisar quem escreveu.
create or replace function public.answer_testimonial(tid bigint, accept boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  who uuid;
begin
  if accept then
    update public.testimonials set status = 'accepted' where id = tid and owner = me and status = 'pending' returning author into who;
  else
    delete from public.testimonials where id = tid and owner = me and status = 'pending' returning author into who;
  end if;
  if who is null then
    raise exception 'Este depoimento não está mais esperando resposta.' using errcode = '42501';
  end if;
  if accept then
    perform public.add_update(me, 'testimonial', who);
  end if;
end;
$$;

create or replace function public.delete_testimonial(tid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  delete from public.testimonials where id = tid and me in (owner, author);
  if not found then
    raise exception 'Depoimento não encontrado.' using errcode = '42501';
  end if;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'plain_length(text)', 'can_scrap(text, uuid, uuid)', 'open_scraps(uuid, uuid)', 'testimonials_list(uuid, uuid, text, int)', 'check_testimonial(text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'scraps_of(uuid, int, int)', 'post_scrap(uuid, text, text)', 'delete_scraps(bigint[])', 'testimonials_of(uuid)',
    'write_testimonial(uuid, text)', 'edit_testimonial(bigint, text)', 'answer_testimonial(bigint, boolean)', 'delete_testimonial(bigint)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
