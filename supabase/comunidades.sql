-- Friend Mesh: comunidades (membros, fórum, enquetes, eventos e relacionadas).
-- Rode DEPOIS de fotos.sql (a foto usa o bucket "photos"). Pode rodar de novo sem problema.

create table if not exists public.communities (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 5000),
  category text not null,
  city text not null default '' check (char_length(city) <= 60),
  photo_url text,
  -- open: entra na hora. moderated: o dono ou um moderador aprova.
  entry text not null default 'open' check (entry in ('open', 'moderated')),
  -- all: qualquer pessoa lê. members: só membros.
  content text not null default 'all' check (content in ('all', 'members')),
  anonymous boolean not null default false,
  owner uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists communities_owner on public.communities (owner);
create index if not exists communities_category on public.communities (category);

create table if not exists public.community_members (
  community bigint not null references public.communities (id) on delete cascade,
  person uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  status text not null default 'active' check (status in ('active', 'pending', 'banned')),
  -- Expulsão a partir de mensagem anônima: as listas e os números continuam mostrando o que havia antes ('member',
  -- 'pending' ou 'absent'), porque qualquer mudança revelaria o autor. Null: nada a disfarçar.
  mask text check (mask in ('member', 'pending', 'absent')),
  shown text not null generated always as (case mask when 'member' then 'active' when 'pending' then 'pending' when 'absent' then 'absent' else status end) stored,
  joined_at timestamptz not null default now(),
  primary key (community, person)
);
create index if not exists community_members_person on public.community_members (person, status);
create index if not exists community_members_shown on public.community_members (community, shown);

create table if not exists public.topics (
  id bigint generated always as identity primary key,
  community bigint not null references public.communities (id) on delete cascade,
  author uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) <= 8000),
  anonymous boolean not null default false,
  pinned boolean not null default false,
  locked boolean not null default false,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create index if not exists topics_community on public.topics (community, pinned desc, last_at desc);
create index if not exists topics_author on public.topics (author);

create table if not exists public.topic_replies (
  id bigint generated always as identity primary key,
  topic bigint not null references public.topics (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 8000),
  anonymous boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists topic_replies_topic on public.topic_replies (topic, id);
create index if not exists topic_replies_author on public.topic_replies (author, created_at);

create table if not exists public.polls (
  id bigint generated always as identity primary key,
  community bigint not null references public.communities (id) on delete cascade,
  author uuid references auth.users (id) on delete set null,
  question text not null check (char_length(question) between 1 and 200),
  closes_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists polls_community on public.polls (community, created_at desc);
create index if not exists polls_author on public.polls (author);
create table if not exists public.poll_options (
  id bigint generated always as identity primary key,
  poll bigint not null references public.polls (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 100)
);
create index if not exists poll_options_poll on public.poll_options (poll);
create table if not exists public.poll_votes (
  poll bigint not null references public.polls (id) on delete cascade,
  person uuid not null references auth.users (id) on delete cascade,
  option bigint not null references public.poll_options (id) on delete cascade,
  primary key (poll, person)
);
create index if not exists poll_votes_option on public.poll_votes (option);
create index if not exists poll_votes_person on public.poll_votes (person);

create table if not exists public.events (
  id bigint generated always as identity primary key,
  community bigint not null references public.communities (id) on delete cascade,
  author uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  happens_at timestamptz not null,
  place text not null default '' check (char_length(place) <= 120),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists events_community on public.events (community, happens_at);
create index if not exists events_author on public.events (author);

create table if not exists public.community_links (
  community bigint not null references public.communities (id) on delete cascade,
  related bigint not null references public.communities (id) on delete cascade,
  pos int not null default 0,
  primary key (community, related),
  check (community <> related)
);
create index if not exists community_links_related on public.community_links (related);

do $$
declare t text;
begin
  foreach t in array array['communities', 'community_members', 'topics', 'topic_replies', 'polls', 'poll_options', 'poll_votes', 'events', 'community_links'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Funções internas ------------------------------------------------------------------------

-- A mesma lista está em src/domain/community.ts.
create or replace function public.community_categories()
returns text[] language sql immutable set search_path = ''
as $$
  select array[
    'Animais', 'Artes e Entretenimento', 'Atividades', 'Automotivo', 'Cidades e Bairros', 'Computadores e Internet', 'Culinária', 'Cultura',
    'Escolas e Cursos', 'Esportes e Lazer', 'Família e Lar', 'Games', 'Governo e Política', 'História e Ciências', 'Hobbies', 'LGBT',
    'Moda e Beleza', 'Música', 'Negócios', 'Países e Regiões', 'Pessoas', 'Religiões', 'Romances', 'Saúde', 'Viagens', 'Outros'
  ];
$$;

-- 'owner', 'moderator', 'member', 'pending', 'banned' ou null (sem vínculo). O vínculo de verdade, sem disfarce.
create or replace function public.community_role(cid bigint, uid uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select case when status = 'active' then role else status end from public.community_members where community = cid and person = uid;
$$;

create or replace function public.is_mod(cid bigint, uid uuid)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  return coalesce(public.community_role(cid, uid), '') in ('owner', 'moderator');
end;
$$;

create or replace function public.community_readable(cid bigint, viewer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select coalesce(public.community_role(c.id, viewer), '') <> 'banned'
      and (c.content = 'all' or coalesce(public.community_role(c.id, viewer), '') in ('owner', 'moderator', 'member'))
    from public.communities c where c.id = cid
  ), false);
$$;

-- Confere o vínculo e devolve quem chama. need: 'any', 'read', 'member', 'moderator' ou 'owner'.
create or replace function public.require_community(cid bigint, need text)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  r text := coalesce(public.community_role(cid, me), '');
begin
  if not exists (select 1 from public.communities where id = cid) then
    raise exception 'Comunidade não encontrada.' using errcode = '42501';
  end if;
  if need = 'read' and not public.community_readable(cid, me) then
    raise exception 'O conteúdo desta comunidade é só para membros.' using errcode = '42501';
  elsif need = 'member' and r not in ('owner', 'moderator', 'member') then
    raise exception 'Participe da comunidade para fazer isso.' using errcode = '42501';
  elsif need = 'moderator' and r not in ('owner', 'moderator') then
    raise exception 'Só o dono e os moderadores fazem isso.' using errcode = '42501';
  elsif need = 'owner' and r <> 'owner' then
    raise exception 'Só o dono da comunidade faz isso.' using errcode = '42501';
  end if;
  return me;
end;
$$;

create or replace function public.community_card(cid bigint)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'name', c.name, 'category', c.category, 'photo_url', c.photo_url,
    'members', (select count(*) from public.community_members m where m.community = c.id and m.shown = 'active')
  )
  from public.communities c where c.id = cid;
$$;

create or replace function public.communities_grid(viewer uuid, uid uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(public.community_card(x.community) order by x.joined_at desc), '[]')
  from (
    select community, joined_at from public.community_members where person = uid and shown = 'active' order by joined_at desc limit 9
  ) x;
$$;

-- Mensagem de conta suspensa some. De quem tem bloqueio com quem lê, também, com duas exceções: a anônima, porque o sumiço
-- revelaria o autor, e para quem modera, porque bastaria bloquear os moderadores para escapar deles.
drop function if exists public.post_open(uuid, boolean, uuid);
create or replace function public.post_open(author uuid, anon boolean, viewer uuid, mod boolean)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  return author is null or case when anon or mod then not public.hidden_account(author) else public.author_ok(author, viewer) end;
end;
$$;

create or replace function public.post_author(author uuid, anon boolean, viewer uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'anonymous', anon, 'mine', coalesce(author = viewer, false), 'author', case when not anon and author is not null then public.person(viewer, author) end
  );
$$;

create or replace function public.topics_list(cid bigint, viewer uuid, max_rows int, skip int)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id, 'title', t.title, 'pinned', t.pinned, 'locked', t.locked, 'created_at', t.created_at, 'last_at', t.last_at,
    'replies', (select count(*) from public.topic_replies r where r.topic = t.id)
  ) || public.post_author(t.author, t.anonymous, viewer) order by t.pinned desc, t.last_at desc, t.id desc), '[]')
  from (
    select * from public.topics x where x.community = cid and public.post_open(x.author, x.anonymous, viewer, (select public.is_mod(cid, viewer)))
    order by x.pinned desc, x.last_at desc, x.id desc limit max_rows offset skip
  ) t;
$$;

create or replace function public.polls_list(cid bigint, viewer uuid, max_rows int)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'question', p.question, 'closes_at', p.closes_at, 'created_at', p.created_at,
    'closed', p.closes_at is not null and p.closes_at <= now(),
    'mine', coalesce(p.author = viewer, false),
    'my_vote', (select v.option from public.poll_votes v where v.poll = p.id and v.person = viewer),
    'options', (
      select jsonb_agg(jsonb_build_object(
        'id', o.id, 'label', o.label, 'votes', (select count(*) from public.poll_votes v where v.option = o.id)
      ) order by o.id)
      from public.poll_options o where o.poll = p.id
    )
  ) order by p.created_at desc), '[]')
  from (select * from public.polls where community = cid order by created_at desc limit max_rows) p;
$$;

create or replace function public.events_list(cid bigint, viewer uuid, max_rows int)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id, 'title', e.title, 'happens_at', e.happens_at, 'place', e.place, 'body', e.body, 'mine', coalesce(e.author = viewer, false)
  ) order by e.happens_at), '[]')
  from (select * from public.events where community = cid and happens_at > now() - interval '1 day' order by happens_at limit max_rows) e;
$$;

-- O que as páginas de dentro de uma comunidade mostram na coluna da esquerda.
create or replace function public.community_head(cid bigint, viewer uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select public.community_card(cid) || jsonb_build_object(
    'role', public.community_role(cid, viewer), 'anonymous', c.anonymous, 'entry', c.entry, 'content', c.content,
    'can_read', public.community_readable(cid, viewer)
  )
  from public.communities c where c.id = cid;
$$;

-- Páginas -----------------------------------------------------------------------------------

create or replace function public.communities_of(uid uuid, page int default 1)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'total', (select count(*) from public.community_members where person = uid and shown = 'active'),
    'items', coalesce((
      select jsonb_agg(public.community_card(x.community) || jsonb_build_object('role', x.role) order by x.name)
      from (
        select m.community, m.role, c.name from public.community_members m join public.communities c on c.id = m.community
        where m.person = uid and m.shown = 'active' order by c.name limit 30 offset (greatest(page, 1) - 1) * 30
      ) x
    ), '[]')
  );
end;
$$;

-- Por categoria, por nome ou as maiores.
create or replace function public.browse_communities(cat text default null, q text default '', page int default 1)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  term text := public.fold(trim(coalesce(q, '')));
  pat text := '%' || replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform public.require_member();
  return jsonb_build_object(
    'total', (select count(*) from public.communities c where (cat is null or c.category = cat) and (term = '' or public.fold(c.name) like pat)),
    'items', coalesce((
      select jsonb_agg(public.community_card(x.id) order by x.n desc, x.name)
      from (
        select c.id, c.name, (select count(*) from public.community_members m where m.community = c.id and m.shown = 'active') as n
        from public.communities c where (cat is null or c.category = cat) and (term = '' or public.fold(c.name) like pat)
        order by 3 desc, 2 limit 30 offset (greatest(page, 1) - 1) * 30
      ) x
    ), '[]')
  );
end;
$$;

create or replace function public.community_page(cid bigint)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, 'any');
  readable boolean := public.community_readable(cid, me);
  c public.communities;
begin
  select * into c from public.communities where id = cid;
  return public.community_head(cid, me) || jsonb_build_object(
    'description', c.description, 'city', c.city, 'created_at', c.created_at,
    -- Com bloqueio entre os dois, o dono não aparece.
    'owner', case when public.author_ok(c.owner, me) then public.person(me, c.owner) end,
    'moderators', coalesce((
      select jsonb_agg(public.person(me, m.person) order by m.joined_at) from public.community_members m
      where m.community = cid and m.role = 'moderator' and m.status = 'active' and public.visible_to(m.person, me)
    ), '[]'),
    'members_grid', coalesce((
      select jsonb_agg(public.person(me, x.person) order by x.joined_at desc)
      from (
        select m.person, m.joined_at from public.community_members m
        where m.community = cid and m.shown = 'active' and public.visible_to(m.person, me) order by m.joined_at desc limit 9
      ) x
    ), '[]'),
    'related', coalesce((
      select jsonb_agg(public.community_card(l.related) order by l.pos) from public.community_links l where l.community = cid
    ), '[]'),
    'waiting', case when public.is_mod(cid, me)
      then (select count(*) from public.community_members where community = cid and shown = 'pending' and not public.hidden_account(person)) else 0 end,
    'topics', case when readable then public.topics_list(cid, me, 5, 0) else '[]' end,
    'polls', case when readable then public.polls_list(cid, me, 2) else '[]' end,
    'events', case when readable then public.events_list(cid, me, 3) else '[]' end
  );
end;
$$;

-- st: 'active', 'pending' ou 'banned' (as duas últimas só para dono e moderadores). Quem modera vê também quem está fora da
-- busca ou tem bloqueio com ele: sem isso, não aprovaria nem expulsaria essas pessoas.
create or replace function public.community_members_page(cid bigint, st text default 'active', page int default 1)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, case when st = 'active' then 'any' else 'moderator' end);
  mod boolean := public.is_mod(cid, me);
begin
  return jsonb_build_object(
    'head', public.community_head(cid, me),
    'total', (select count(*) from public.community_members m where m.community = cid and m.shown = st
      and case when mod then not public.hidden_account(m.person) else public.visible_to(m.person, me) end),
    'items', coalesce((
      select jsonb_agg(public.person(me, x.person) || jsonb_build_object('role', x.role) order by x.rank, x.joined_at)
      from (
        select m.person, m.role, m.joined_at, case m.role when 'owner' then 0 when 'moderator' then 1 else 2 end as rank
        from public.community_members m
        where m.community = cid and m.shown = st
      and case when mod then not public.hidden_account(m.person) else public.visible_to(m.person, me) end
        order by 4, m.joined_at limit 30 offset (greatest(page, 1) - 1) * 30
      ) x
    ), '[]')
  );
end;
$$;

-- Criar, editar e excluir --------------------------------------------------------------------

-- Cria (cid null) ou edita. data: name, description, category, city, photo_url, entry, content, anonymous.
create or replace function public.save_community(cid bigint, data jsonb)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := case when cid is null then public.require_member() else public.require_community(cid, 'owner') end;
  c_name text := trim(coalesce(data ->> 'name', ''));
  photo text := data ->> 'photo_url';
  saved bigint := cid;
begin
  if char_length(c_name) not between 2 and 60 then
    raise exception 'O nome da comunidade precisa ter de 2 a 60 caracteres.' using errcode = '42501';
  end if;
  if coalesce(data ->> 'category', '') <> all (public.community_categories()) then
    raise exception 'Escolha uma categoria.' using errcode = '42501';
  end if;
  if coalesce(data ->> 'entry', '') not in ('open', 'moderated') or coalesce(data ->> 'content', '') not in ('all', 'members') then
    raise exception 'Escolha como as pessoas entram e quem lê.' using errcode = '42501';
  end if;
  if char_length(coalesce(data ->> 'description', '')) > 5000 or char_length(coalesce(data ->> 'city', '')) > 60 then
    raise exception 'A descrição vai até 5000 caracteres e o local, até 60.' using errcode = '42501';
  end if;
  if photo is not null and photo is distinct from (select photo_url from public.communities where id = cid)
    and photo !~ ('^https?://[^/]+/storage/v1/object/public/photos/' || me::text || '/[A-Za-z0-9_-]+\.jpg$') then
    raise exception 'Foto inválida.' using errcode = '22023';
  end if;
  if cid is null then
    perform pg_advisory_xact_lock(hashtextextended('community:' || me::text, 0));
    if (select count(*) from public.communities where owner = me) >= 100 then
      raise exception 'Você já é dono de 100 comunidades.' using errcode = '42501';
    end if;
    if (select count(*) from public.communities where owner = me and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Você já criou 10 comunidades hoje. Tente de novo amanhã.' using errcode = '42501';
    end if;
    insert into public.communities (name, category, owner) values (c_name, data ->> 'category', me) returning id into saved;
    insert into public.community_members (community, person, role) values (saved, me, 'owner');
    perform public.add_update(me, 'community', null, jsonb_build_object('community', saved, 'name', c_name));
  end if;
  update public.communities set
    name = c_name, description = trim(coalesce(data ->> 'description', '')), category = data ->> 'category',
    city = trim(coalesce(data ->> 'city', '')), photo_url = photo, entry = data ->> 'entry', content = data ->> 'content',
    anonymous = coalesce((data ->> 'anonymous')::boolean, false)
  where id = saved;
  return saved;
end;
$$;

create or replace function public.delete_community(cid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_community(cid, 'owner');
  delete from public.communities where id = cid;
  delete from public.updates where kind = 'community' and data ->> 'community' = cid::text;
end;
$$;

create or replace function public.set_related(cid bigint, ids bigint[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_community(cid, 'owner');
  if coalesce(array_length(ids, 1), 0) > 9 then
    raise exception 'Escolha até 9 comunidades relacionadas.' using errcode = '42501';
  end if;
  delete from public.community_links where community = cid;
  insert into public.community_links (community, related, pos)
  select cid, c.id, min(i.pos) from unnest(coalesce(ids, '{}')) with ordinality i (id, pos)
  join public.communities c on c.id = i.id where c.id <> cid group by c.id;
end;
$$;

-- Membros --------------------------------------------------------------------------------------

-- Devolve 'active' (entrou) ou 'pending' (espera aprovação).
create or replace function public.join_community(cid bigint)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, 'any');
  c public.communities;
  r text := public.community_role(cid, me);
  st text;
begin
  select * into c from public.communities where id = cid;
  if r = 'banned' then
    raise exception 'Você não pode participar desta comunidade.' using errcode = '42501';
  elsif r is not null then
    return case when r = 'pending' then 'pending' else 'active' end;
  end if;
  if (select count(*) from public.community_members where person = me) >= 1000 then
    raise exception 'Você já participa de 1000 comunidades.' using errcode = '42501';
  end if;
  st := case when c.entry = 'moderated' then 'pending' else 'active' end;
  insert into public.community_members (community, person, status) values (cid, me, st) on conflict do nothing;
  if st = 'active' then
    perform public.add_update(me, 'community', null, jsonb_build_object('community', cid, 'name', c.name));
  else
    perform public.queue_social_push(c.owner, 'join', '{nome} quer participar de ' || c.name || '.', '/comunidade/' || cid::text || '/membros');
  end if;
  return st;
end;
$$;

create or replace function public.leave_community(cid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, 'any');
  r text := public.community_role(cid, me);
begin
  if r = 'owner' then
    raise exception 'Transfira a comunidade para outra pessoa antes de sair.' using errcode = '42501';
  end if;
  -- A expulsão continua valendo: sair não a apaga.
  delete from public.community_members where community = cid and person = me and status <> 'banned';
end;
$$;

-- act: approve, reject, kick, unban (dono e moderadores); promote, demote, transfer (só o dono).
-- Vale o vínculo que a lista mostra. Com uma expulsão disfarçada, aprovar, promover ou transferir a desfaz, e expulsar a abre.
create or replace function public.manage_member(cid bigint, uid uuid, act text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, case when act in ('promote', 'demote', 'transfer') then 'owner' else 'moderator' end);
  mine text := public.community_role(cid, me);
  theirs text := (select case shown when 'active' then role else shown end from public.community_members where community = cid and person = uid);
  done boolean := false;
begin
  if act = 'approve' and theirs = 'pending' then
    update public.community_members set status = 'active', mask = null, joined_at = now() where community = cid and person = uid;
    perform public.add_update(uid, 'community', null, jsonb_build_object('community', cid, 'name', (select name from public.communities where id = cid)));
    done := true;
  elsif (act = 'reject' and theirs = 'pending') or (act = 'unban' and theirs = 'banned') then
    delete from public.community_members where community = cid and person = uid and mask is null;
    update public.community_members set mask = 'absent' where community = cid and person = uid;
    done := true;
  elsif act = 'kick' and (theirs = 'member' or (theirs = 'moderator' and mine = 'owner')) then
    update public.community_members set status = 'banned', role = 'member', mask = null where community = cid and person = uid;
    done := true;
  elsif act = 'promote' and theirs = 'member' then
    update public.community_members set role = 'moderator', status = 'active', mask = null where community = cid and person = uid;
    done := true;
  elsif act = 'demote' and theirs = 'moderator' then
    update public.community_members set role = 'member' where community = cid and person = uid;
    done := true;
  elsif act = 'transfer' and theirs in ('member', 'moderator') then
    update public.community_members set role = 'moderator' where community = cid and person = me;
    update public.community_members set role = 'owner', status = 'active', mask = null where community = cid and person = uid;
    update public.communities set owner = uid where id = cid;
    done := true;
  end if;
  if not done then
    raise exception 'Não deu para fazer isso com esta pessoa. Atualize a página.' using errcode = '42501';
  end if;
end;
$$;

-- Fórum ------------------------------------------------------------------------------------------

create or replace function public.topics_of(cid bigint, page int default 1)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_community(cid, 'read');
begin
  return jsonb_build_object(
    'head', public.community_head(cid, me),
    'total', (select count(*) from public.topics t where t.community = cid and public.post_open(t.author, t.anonymous, me, (select public.is_mod(cid, me)))),
    'items', public.topics_list(cid, me, 20, (greatest(page, 1) - 1) * 20)
  );
end;
$$;

create or replace function public.require_topic(tid bigint, need text)
returns public.topics language plpgsql stable security definer set search_path = ''
as $$
declare t public.topics;
begin
  select * into t from public.topics where id = tid;
  if t.id is null or not public.post_open(t.author, t.anonymous, auth.uid(), public.is_mod(t.community, auth.uid())) then
    raise exception 'Tópico não encontrado.' using errcode = '42501';
  end if;
  perform public.require_community(t.community, need);
  return t;
end;
$$;

create or replace function public.topic_page(tid bigint, page int default 1)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.topics := public.require_topic(tid, 'read');
  me uuid := auth.uid();
  mod boolean := public.is_mod(t.community, me);
begin
  return jsonb_build_object(
    'head', public.community_head(t.community, me),
    'topic', jsonb_build_object(
      'id', t.id, 'title', t.title, 'body', t.body, 'pinned', t.pinned, 'locked', t.locked, 'created_at', t.created_at
    ) || public.post_author(t.author, t.anonymous, me),
    'total', (select count(*) from public.topic_replies r where r.topic = tid and public.post_open(r.author, r.anonymous, me, mod)),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'body', r.body, 'created_at', r.created_at)
        || public.post_author(r.author, r.anonymous, me) order by r.id)
      from (
        select * from public.topic_replies x where x.topic = tid and public.post_open(x.author, x.anonymous, me, mod)
        order by x.id limit 20 offset (greatest(page, 1) - 1) * 20
      ) r
    ), '[]')
  );
end;
$$;

create or replace function public.create_topic(cid bigint, topic_title text, topic_body text, anon boolean default false)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, 'member');
  h text := trim(coalesce(topic_title, ''));
  b text := trim(coalesce(topic_body, ''));
  new_id bigint;
begin
  if char_length(h) not between 1 and 120 or char_length(b) not between 1 and 8000 then
    raise exception 'O tópico precisa de título (até 120 caracteres) e de mensagem.' using errcode = '42501';
  end if;
  if anon and not (select anonymous from public.communities where id = cid) then
    raise exception 'Esta comunidade não aceita mensagem anônima.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('topic:' || me::text, 0));
  if (select count(*) from public.topics where author = me and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Muitos tópicos seguidos. Tente de novo mais tarde.' using errcode = '42501';
  end if;
  insert into public.topics (community, author, title, body, anonymous) values (cid, me, h, b, coalesce(anon, false)) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.reply_topic(tid bigint, words text, anon boolean default false)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  t public.topics := public.require_topic(tid, 'member');
  me uuid := auth.uid();
  b text := trim(coalesce(words, ''));
begin
  if t.locked then
    raise exception 'Este tópico está trancado.' using errcode = '42501';
  end if;
  if char_length(b) not between 1 and 8000 then
    raise exception 'Escreva a resposta.' using errcode = '42501';
  end if;
  if anon and not (select anonymous from public.communities where id = t.community) then
    raise exception 'Esta comunidade não aceita mensagem anônima.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('topic:' || me::text, 0));
  if (select count(*) from public.topic_replies where author = me and created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Muitas respostas seguidas. Tente de novo mais tarde.' using errcode = '42501';
  end if;
  insert into public.topic_replies (topic, author, body, anonymous) values (tid, me, b, coalesce(anon, false));
  update public.topics set last_at = now() where id = tid;
  -- O aviso leva o nome de quem respondeu: resposta anônima não avisa.
  if not coalesce(anon, false) and t.author is not null and t.author <> me then
    perform public.queue_social_push(t.author, 'topic', '{nome} respondeu ao seu tópico "' || left(t.title, 60) || '".', '/topico/' || tid::text);
  end if;
end;
$$;

-- act: pin, unpin, lock, unlock (dono e moderadores); delete (também quem escreveu).
create or replace function public.manage_topic(tid bigint, act text)
returns void language plpgsql security definer set search_path = ''
as $$
declare t public.topics := public.require_topic(tid, 'member');
begin
  if act = 'delete' then
    if t.author is distinct from auth.uid() then
      perform public.require_community(t.community, 'moderator');
    end if;
    delete from public.topics where id = tid;
    return;
  end if;
  perform public.require_community(t.community, 'moderator');
  if act not in ('pin', 'unpin', 'lock', 'unlock') then
    raise exception 'Ação inválida.' using errcode = '42501';
  end if;
  update public.topics set
    pinned = case act when 'pin' then true when 'unpin' then false else pinned end,
    locked = case act when 'lock' then true when 'unlock' then false else locked end
  where id = tid;
end;
$$;

create or replace function public.delete_reply(rid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  r public.topic_replies;
begin
  select * into r from public.topic_replies where id = rid;
  if r.id is null then
    raise exception 'Resposta não encontrada.' using errcode = '42501';
  end if;
  if r.author <> me then
    perform public.require_community((select community from public.topics where id = r.topic), 'moderator');
  end if;
  delete from public.topic_replies where id = rid;
end;
$$;

-- Expulsa quem escreveu um tópico ou uma resposta. De mensagem anônima, a resposta é sempre a mesma e nada muda nas listas:
-- um erro para dono e moderador, ou um nome a menos entre os membros, diria quem é.
create or replace function public.kick_author(kind text, ref bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  cid bigint;
  who uuid;
  anon boolean;
begin
  if kind = 'topic' then
    select t.community, t.author, t.anonymous into cid, who, anon from public.topics t where t.id = ref;
  else
    select t.community, r.author, r.anonymous into cid, who, anon from public.topic_replies r join public.topics t on t.id = r.topic where r.id = ref;
  end if;
  perform public.require_community(cid, 'moderator');
  if who is null or public.is_mod(cid, who) then
    if anon then
      return;
    end if;
    raise exception 'Não é possível expulsar quem escreveu esta mensagem.' using errcode = '42501';
  end if;
  insert into public.community_members as m (community, person, status, mask) values (cid, who, 'banned', case when anon then 'absent' end)
  on conflict (community, person) do update set status = 'banned', role = 'member', mask = case
    when not anon then null
    when m.status = 'banned' then m.mask
    when m.status = 'pending' then 'pending'
    else 'member'
  end;
end;
$$;

-- Enquetes e eventos ------------------------------------------------------------------------------

create or replace function public.polls_of(cid bigint)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_community(cid, 'read');
begin
  return jsonb_build_object('head', public.community_head(cid, me), 'items', public.polls_list(cid, me, 50));
end;
$$;

create or replace function public.create_poll(cid bigint, poll_question text, labels text[], closes timestamptz default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_community(cid, 'member');
  clean text[];
  new_id bigint;
begin
  select array_agg(trim(l) order by i) into clean from unnest(coalesce(labels, '{}')) with ordinality x (l, i) where trim(l) <> '';
  if char_length(trim(coalesce(poll_question, ''))) not between 1 and 200 or coalesce(array_length(clean, 1), 0) not between 2 and 10
    or exists (select 1 from unnest(clean) l where char_length(l) > 100) then
    raise exception 'A enquete precisa de uma pergunta e de 2 a 10 opções, com até 100 caracteres cada.' using errcode = '42501';
  end if;
  if closes is not null and closes <= now() then
    raise exception 'A data de encerramento precisa ser no futuro.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('poll:' || me::text, 0));
  if (select count(*) from public.polls where author = me and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Muitas enquetes hoje. Tente de novo amanhã.' using errcode = '42501';
  end if;
  insert into public.polls (community, author, question, closes_at) values (cid, me, trim(poll_question), closes) returning id into new_id;
  insert into public.poll_options (poll, label) select new_id, l from unnest(clean) with ordinality x (l, i) order by i;
end;
$$;

create or replace function public.vote_poll(pid bigint, choice bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  p public.polls;
  me uuid;
begin
  select * into p from public.polls where id = pid;
  if p.id is null then
    raise exception 'Enquete não encontrada.' using errcode = '42501';
  end if;
  me := public.require_community(p.community, 'member');
  if p.closes_at is not null and p.closes_at <= now() then
    raise exception 'Esta enquete já foi encerrada.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.poll_options where id = choice and poll = pid) then
    raise exception 'Escolha uma das opções.' using errcode = '42501';
  end if;
  insert into public.poll_votes (poll, person, option) values (pid, me, choice)
  on conflict (poll, person) do update set option = excluded.option;
end;
$$;

create or replace function public.delete_poll(pid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  p public.polls;
begin
  select * into p from public.polls where id = pid;
  if p.id is null then
    raise exception 'Enquete não encontrada.' using errcode = '42501';
  end if;
  if p.author is distinct from me then
    perform public.require_community(p.community, 'moderator');
  end if;
  delete from public.polls where id = pid;
end;
$$;

create or replace function public.events_of(cid bigint)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_community(cid, 'read');
begin
  return jsonb_build_object('head', public.community_head(cid, me), 'items', public.events_list(cid, me, 50));
end;
$$;

create or replace function public.create_event(cid bigint, event_title text, event_at timestamptz, event_place text, event_body text)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_community(cid, 'member');
begin
  if char_length(trim(coalesce(event_title, ''))) not between 1 and 120 or char_length(coalesce(event_place, '')) > 120
    or char_length(coalesce(event_body, '')) > 2000 then
    raise exception 'O evento precisa de um título com até 120 caracteres.' using errcode = '42501';
  end if;
  if event_at is null or event_at <= now() then
    raise exception 'A data do evento precisa ser no futuro.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('event:' || me::text, 0));
  if (select count(*) from public.events where author = me and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Muitos eventos hoje. Tente de novo amanhã.' using errcode = '42501';
  end if;
  insert into public.events (community, author, title, happens_at, place, body)
  values (cid, me, trim(event_title), event_at, trim(coalesce(event_place, '')), trim(coalesce(event_body, '')));
end;
$$;

create or replace function public.delete_event(eid bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  e public.events;
begin
  select * into e from public.events where id = eid;
  if e.id is null then
    raise exception 'Evento não encontrado.' using errcode = '42501';
  end if;
  if e.author is distinct from me then
    perform public.require_community(e.community, 'moderator');
  end if;
  delete from public.events where id = eid;
end;
$$;

-- Conta excluída -------------------------------------------------------------------------------------
-- As comunidades da pessoa passam para o moderador mais antigo ou, sem moderador, para o membro mais antigo. Sem ninguém,
-- somem com a conta. Os tópicos dela ficam pelas respostas dos outros, sem o texto e sem o nome.

create or replace function public.hand_over_communities()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  c record;
  heir uuid;
begin
  for c in select id from public.communities where owner = old.id loop
    select person into heir from public.community_members
    where community = c.id and status = 'active' and person <> old.id and not public.hidden_account(person)
    order by (role = 'moderator') desc, joined_at limit 1;
    if heir is not null then
      update public.communities set owner = heir where id = c.id;
      update public.community_members set role = 'owner' where community = c.id and person = heir;
    end if;
  end loop;
  -- Foto de comunidade que estava na pasta desta conta some com ela, mesmo que a comunidade já fosse de outra pessoa.
  update public.communities set photo_url = null where photo_url like '%/photos/' || old.id::text || '/%';
  update public.topics set body = '(mensagem apagada)', anonymous = false where author = old.id;
  return old;
end;
$$;
drop trigger if exists hand_over_communities_trg on auth.users;
create trigger hand_over_communities_trg before delete on auth.users for each row execute function public.hand_over_communities();

do $$
declare f text;
begin
  foreach f in array array[
    'community_categories()', 'community_role(bigint, uuid)', 'community_readable(bigint, uuid)', 'require_community(bigint, text)',
    'community_card(bigint)', 'communities_grid(uuid, uuid)', 'post_open(uuid, boolean, uuid, boolean)', 'is_mod(bigint, uuid)', 'post_author(uuid, boolean, uuid)',
    'topics_list(bigint, uuid, int, int)', 'polls_list(bigint, uuid, int)', 'events_list(bigint, uuid, int)', 'community_head(bigint, uuid)',
    'require_topic(bigint, text)', 'hand_over_communities()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'communities_of(uuid, int)', 'browse_communities(text, text, int)', 'community_page(bigint)', 'community_members_page(bigint, text, int)',
    'save_community(bigint, jsonb)', 'delete_community(bigint)', 'set_related(bigint, bigint[])', 'join_community(bigint)', 'leave_community(bigint)',
    'manage_member(bigint, uuid, text)', 'topics_of(bigint, int)', 'topic_page(bigint, int)', 'create_topic(bigint, text, text, boolean)',
    'reply_topic(bigint, text, boolean)', 'manage_topic(bigint, text)', 'delete_reply(bigint)', 'kick_author(text, bigint)', 'polls_of(bigint)',
    'create_poll(bigint, text, text[], timestamptz)', 'vote_poll(bigint, bigint)', 'delete_poll(bigint)', 'events_of(bigint)',
    'create_event(bigint, text, timestamptz, text, text)', 'delete_event(bigint)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
