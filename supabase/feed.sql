-- Friend Mesh: posts do feed do Início. O feed (home_page, em perfil.sql) junta estes posts às atualizações da rede toda.
-- Rode DEPOIS de moderacao.sql. Pode rodar de novo sem problema.
-- O texto segue as regras dos scraps: até 1024 caracteres visíveis, com formatação, e uma foto opcional da pasta "wall".

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  author uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) <= 4000),
  image_url text,
  created_at timestamptz not null default now(),
  check (char_length(body) > 0 or image_url is not null)
);
create index if not exists posts_created on public.posts (created_at desc);
create index if not exists posts_author on public.posts (author, created_at desc);
alter table public.posts enable row level security;
-- Sem política: os posts só saem pelo feed, que já confere quem pode ver quem.

create or replace function public.create_post(post_body text, post_image text default null)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  b text := coalesce(trim(post_body), '');
  new_id bigint;
begin
  if char_length(b) > 4000 or public.plain_length(b) > 1024 or (b = '' and post_image is null) then
    raise exception 'Escreva até 1024 caracteres ou escolha uma foto.' using errcode = '42501';
  end if;
  if post_image is not null
    and post_image !~ ('^https?://[^/]+/storage/v1/object/public/wall/' || me::text || '/[A-Za-z0-9_-]+\.jpg$') then
    raise exception 'Foto inválida.' using errcode = '22023';
  end if;
  -- Posts ao mesmo tempo da mesma conta fazem fila: o limite vê o anterior.
  perform pg_advisory_xact_lock(hashtextextended('post:' || me::text, 0));
  if (select count(*) from public.posts where author = me and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Muitos posts seguidos. Tente de novo mais tarde.' using errcode = '42501';
  end if;
  insert into public.posts (author, body, image_url) values (me, b, post_image) returning id into new_id;
  return new_id;
end;
$$;

-- Apaga um post: quem escreveu ou a equipe. Devolve a foto, para o app apagar o arquivo.
create or replace function public.delete_post(post bigint)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  photo text;
begin
  if public.is_admin() then
    perform public.require_manage((select author from public.posts where id = post));
  end if;
  delete from public.posts p where p.id = post and (p.author = me or public.is_admin()) returning p.image_url into photo;
  if not found then
    raise exception 'Post não encontrado.' using errcode = '42501';
  end if;
  return photo;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['create_post(text, text)', 'delete_post(bigint)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
