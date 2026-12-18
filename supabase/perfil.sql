-- Friend Mesh: perfil completo, fãs, avaliações, visitas, grupos de amigos, paqueras, atualizações e página inicial.
-- Rode DEPOIS de social.sql, chat.sql e selos.sql. Pode rodar de novo sem problema.
-- Cada função "página" devolve um JSON pronto para a tela. Nenhuma tabela daqui tem leitura direta.
-- profile_page e home_page leem também recados.sql, fotos.sql e comunidades.sql: rode os quatro antes de abrir o app.

-- Tabelas -----------------------------------------------------------------------

create table if not exists public.profile_details (
  user_id uuid primary key references auth.users (id) on delete cascade,
  details jsonb not null default '{}',
  visibility jsonb not null default '{}',
  scraps_read text not null default 'all' check (scraps_read in ('all', 'friends')),
  scraps_write text not null default 'all' check (scraps_write in ('all', 'friends')),
  show_visits boolean not null default true,
  share_updates boolean not null default true,
  scraps_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fans (
  fan uuid not null references auth.users (id) on delete cascade,
  idol uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (idol, fan),
  check (fan <> idol)
);
create index if not exists fans_fan on public.fans (fan);

-- Voto de um amigo: 0 a 3 em cada item. Quem votou nunca sai do servidor.
create table if not exists public.ratings (
  rater uuid not null references auth.users (id) on delete cascade,
  target uuid not null references auth.users (id) on delete cascade,
  trusty smallint not null default 0 check (trusty between 0 and 3),
  cool smallint not null default 0 check (cool between 0 and 3),
  sexy smallint not null default 0 check (sexy between 0 and 3),
  primary key (target, rater),
  check (rater <> target)
);
create index if not exists ratings_rater on public.ratings (rater);

-- Quem visitou quem: uma linha por par e dia, apagada depois de 30 dias. A contagem por dia fica.
create table if not exists public.profile_visits (
  visited uuid not null references auth.users (id) on delete cascade,
  visitor uuid not null references auth.users (id) on delete cascade,
  day date not null,
  visited_at timestamptz not null default now(),
  primary key (visited, visitor, day)
);
create index if not exists profile_visits_visitor on public.profile_visits (visitor);
create table if not exists public.profile_views (
  profile uuid not null references auth.users (id) on delete cascade,
  day date not null,
  views int not null default 0,
  primary key (profile, day)
);

create table if not exists public.friend_groups (
  owner uuid not null references auth.users (id) on delete cascade,
  friend uuid not null references auth.users (id) on delete cascade,
  grp text not null check (grp in ('melhores', 'amigos', 'conhecidos', 'familia', 'escola', 'trabalho')),
  primary key (owner, friend, grp)
);
create index if not exists friend_groups_friend on public.friend_groups (friend);

create table if not exists public.crushes (
  admirer uuid not null references auth.users (id) on delete cascade,
  target uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (admirer, target),
  check (admirer <> target)
);
create index if not exists crushes_target on public.crushes (target);

-- Atualizações dos amigos, apagadas depois de 30 dias.
create table if not exists public.updates (
  id bigint generated always as identity primary key,
  actor uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('friend', 'photo', 'video', 'community', 'testimonial', 'avatar')),
  other uuid references auth.users (id) on delete cascade,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists updates_actor on public.updates (actor, created_at desc);
create index if not exists updates_created on public.updates (created_at);
create index if not exists updates_other on public.updates (other);

do $$
declare t text;
begin
  foreach t in array array['profile_details', 'fans', 'ratings', 'profile_visits', 'profile_views', 'friend_groups', 'crushes', 'updates'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Toda conta tem a sua linha de preferências e, se veio no cadastro, a data de nascimento.
create or replace function public.profile_details_row()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare born text := (select raw_user_meta_data ->> 'birth_date' from auth.users where id = new.id);
begin
  insert into public.profile_details (user_id) values (new.id) on conflict do nothing;
  if born ~ '^(19|20)[0-9]{2}-[0-9]{2}-[0-9]{2}$' then
    begin
      update public.profiles set birth_date = born::date where id = new.id and birth_date is null and born::date <= public.today_br();
    exception when others then
      -- Data que não existe (30 de fevereiro): a pessoa informa de novo ao entrar.
      null;
    end;
  end if;
  return new;
end;
$$;
drop trigger if exists profile_details_trg on public.profiles;
create trigger profile_details_trg after insert on public.profiles for each row execute function public.profile_details_row();
insert into public.profile_details (user_id) select id from public.profiles on conflict do nothing;

-- Funções internas ---------------------------------------------------------------

-- Entrada de toda função nova: acesso, conta ativa e maior de 18, mesmo antes da virada.
create or replace function public.require_member()
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  perform public.require_access();
  if exists (select 1 from public.profiles where id = me and (birth_date is null or public.is_minor(birth_date))) then
    raise exception 'O Friend Mesh é só para maiores de 18 anos, com a data de nascimento informada.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = me and username is not null) then
    raise exception 'Escolha seu @ antes de continuar.' using errcode = '42501';
  end if;
  return me;
end;
$$;

create or replace function public.friend_ids(uid uuid)
returns setof uuid language sql stable security definer set search_path = ''
as $$
  select case when f.requester = uid then f.addressee else f.requester end
  from public.friendships f where f.status = 'accepted' and uid in (f.requester, f.addressee);
$$;

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  return exists (
    select 1 from public.friendships
    where status = 'accepted' and ((requester = a and addressee = b) or (requester = b and addressee = a))
  );
end;
$$;

-- Alguém como aparece em listas e ao lado do que escreveu. open: quem vê pode abrir o perfil.
create or replace function public.person(viewer uuid, target uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id, 'name', p.name, 'username', p.username, 'avatar_url', p.avatar_url,
    'friends', (select count(*) from public.friend_ids(p.id)), 'open', public.visible_to(p.id, viewer)
  )
  from public.profiles p where p.id = target;
$$;

-- O que alguém escreveu aparece para quem vê? Some com bloqueio entre os dois, suspensão ou menor de idade.
create or replace function public.author_ok(author uuid, viewer uuid)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  return author = viewer or (not public.blocked_between(author, viewer) and not public.hidden_account(author));
end;
$$;

-- O que alguém deixou na página ou na foto de outra pessoa. Bloqueio entre os dois esconde para todo mundo: quem foi
-- ofendido e bloqueou não fica com a ofensa à vista dos outros.
create or replace function public.post_ok(author uuid, owner uuid, viewer uuid)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  return public.author_ok(author, viewer) and (author = owner or not public.blocked_between(owner, author));
end;
$$;

create or replace function public.require_visible(target uuid, viewer uuid)
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.visible_to(target, viewer) then
    raise exception 'Perfil não encontrado.' using errcode = '42501';
  end if;
end;
$$;

-- Campos aceitos no perfil. A mesma lista está em src/domain/profile-fields.ts.
create or replace function public.profile_fields()
returns text[] language sql immutable set search_path = ''
as $$
  select array[
    'genero', 'cidade', 'pais', 'relacionamento', 'interesses', 'quem_sou_eu', 'filhos', 'etnia', 'idiomas', 'religiao', 'visao_politica',
    'humor', 'orientacao_sexual', 'estilo', 'fumo', 'bebo', 'animais', 'moro', 'cidade_natal', 'pagina_web', 'paixoes', 'esportes',
    'atividades', 'livros', 'musicas', 'tv', 'filmes', 'cozinhas',
    'escolaridade', 'escola', 'faculdade', 'curso', 'ano', 'ocupacao', 'setor', 'empresa', 'descricao_trabalho', 'habilidades',
    'interesses_profissionais',
    'titulo', 'atencao', 'altura', 'olhos', 'cabelo', 'tipo_fisico', 'arte_corpo', 'aparencia', 'gosto_em_mim', 'atrai', 'nao_suporto',
    'primeiro_encontro', 'aprendi', 'cinco_coisas', 'meu_quarto', 'par_perfeito'
  ];
$$;

-- Quem vê um campo: a escolha da pessoa ou o padrão. Dados sensíveis (LGPD) e aniversário começam só para amigos; a idade, só eu.
create or replace function public.field_visibility(chosen jsonb, field text)
returns text language sql immutable set search_path = ''
as $$
  select coalesce(chosen ->> field, case
    when field = 'idade' then 'me'
    when field in ('etnia', 'religiao', 'visao_politica', 'orientacao_sexual', 'aniversario') then 'friends'
    else 'all'
  end);
$$;

create or replace function public.field_open(chosen jsonb, field text, me boolean, friend boolean)
returns boolean language sql immutable set search_path = ''
as $$
  select me or public.field_visibility(chosen, field) = 'all' or (friend and public.field_visibility(chosen, field) = 'friends');
$$;

-- Registra uma atualização, se a pessoa compartilha as dela. Fotos do mesmo álbum na mesma hora viram uma só.
create or replace function public.add_update(who uuid, what text, about uuid default null, extra jsonb default '{}')
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce((select share_updates from public.profile_details where user_id = who), true) then
    return;
  end if;
  if what = 'photo' then
    update public.updates set created_at = now(), data = data || jsonb_build_object('count', (data ->> 'count')::int + 1)
    where id = (
      select id from public.updates
      where actor = who and kind = 'photo' and data ->> 'album' = extra ->> 'album' and created_at > now() - interval '1 hour'
      order by created_at desc limit 1
    );
    if found then
      return;
    end if;
  end if;
  insert into public.updates (actor, kind, other, data) values (who, what, about, extra);
  delete from public.updates where created_at < now() - interval '30 days';
end;
$$;

-- Média dos votos em percentual (0 a 100); null com menos de 3 votos no item: com um ou dois daria para saber quem votou.
create or replace function public.ratings_of(uid uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'trusty', case when count(*) filter (where trusty > 0) >= 3 then round(avg(nullif(trusty, 0)) * 100 / 3) end,
    'cool', case when count(*) filter (where cool > 0) >= 3 then round(avg(nullif(cool, 0)) * 100 / 3) end,
    'sexy', case when count(*) filter (where sexy > 0) >= 3 then round(avg(nullif(sexy, 0)) * 100 / 3) end
  )
  from public.ratings where target = uid;
$$;

-- Amizade: limite de 1000, atualização ao aceitar e limpeza ao desfazer ------------

create or replace function public.friendship_changed()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare a uuid; b uuid;
begin
  if tg_op = 'DELETE' then
    a := old.requester;
    b := old.addressee;
    delete from public.fans where (fan = a and idol = b) or (fan = b and idol = a);
    delete from public.ratings where (rater = a and target = b) or (rater = b and target = a);
    delete from public.friend_groups where (owner = a and friend = b) or (owner = b and friend = a);
    return old;
  end if;
  if new.status = 'accepted' and old.status is distinct from 'accepted' then
    if (select count(*) from public.friend_ids(new.requester)) > 1000 or (select count(*) from public.friend_ids(new.addressee)) > 1000 then
      raise exception 'Lista de amigos lotada: o limite é de 1000 amigos.' using errcode = '42501';
    end if;
    perform public.add_update(new.requester, 'friend', new.addressee);
    perform public.add_update(new.addressee, 'friend', new.requester);
  end if;
  return new;
end;
$$;
drop trigger if exists friendship_changed_trg on public.friendships;
create trigger friendship_changed_trg after update or delete on public.friendships
  for each row execute function public.friendship_changed();

create or replace function public.avatar_changed()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.avatar_url is not null and new.avatar_url is distinct from old.avatar_url
    and not exists (select 1 from public.updates where actor = new.id and kind = 'avatar' and created_at > now() - interval '1 day') then
    perform public.add_update(new.id, 'avatar');
  end if;
  return new;
end;
$$;
drop trigger if exists avatar_changed_trg on public.profiles;
create trigger avatar_changed_trg after update of avatar_url on public.profiles
  for each row execute function public.avatar_changed();

-- Minha conta --------------------------------------------------------------------

-- A pessoa informa a data uma vez. Erro de digitação quem corrige é a equipe (moderacao.sql).
create or replace function public.set_my_birth_date(born date)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or born is null or born > public.today_br() or born < date '1900-01-01' then
    raise exception 'Confira a data de nascimento.' using errcode = '42501';
  end if;
  update public.profiles set birth_date = born where id = auth.uid() and birth_date is null;
  if not found then
    raise exception 'A data de nascimento já foi informada. Para corrigir, fale com a equipe.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.my_details()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  return (
    select jsonb_build_object(
      'details', d.details, 'visibility', d.visibility, 'scraps_read', d.scraps_read, 'scraps_write', d.scraps_write,
      'show_visits', d.show_visits, 'share_updates', d.share_updates, 'birth_date', p.birth_date
    )
    from public.profile_details d join public.profiles p on p.id = d.user_id where d.user_id = me
  );
end;
$$;

-- Troca os campos enviados; texto vazio apaga o campo. Os que não vieram ficam como estavam.
create or replace function public.save_my_details(new_details jsonb, new_visibility jsonb default '{}')
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  allowed text[] := public.profile_fields();
begin
  if jsonb_typeof(coalesce(new_details, '{}')) <> 'object' or jsonb_typeof(coalesce(new_visibility, '{}')) <> 'object'
    or exists (
      select 1 from jsonb_each(coalesce(new_details, '{}')) e
      where e.key <> all (allowed) or jsonb_typeof(e.value) <> 'string' or char_length(e.value #>> '{}') > 2000
    )
    or exists (
      select 1 from jsonb_each_text(coalesce(new_visibility, '{}')) e
      where e.key <> all (allowed || array['aniversario', 'idade']) or e.value not in ('all', 'friends', 'me')
    ) then
    raise exception 'Confira os campos do perfil: cada um aceita até 2000 caracteres.' using errcode = '42501';
  end if;
  update public.profile_details d set
    details = coalesce((
      select jsonb_object_agg(e.key, trim(e.value)) from jsonb_each_text(d.details || coalesce(new_details, '{}')) e where trim(e.value) <> ''
    ), '{}'),
    visibility = d.visibility || coalesce(new_visibility, '{}'),
    updated_at = now()
  where user_id = me;
end;
$$;

create or replace function public.save_my_privacy(read_scraps text, write_scraps text, visits boolean, updates_on boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  if coalesce(read_scraps, '') not in ('all', 'friends') or coalesce(write_scraps, '') not in ('all', 'friends') then
    raise exception 'Opção de privacidade inválida.' using errcode = '42501';
  end if;
  update public.profile_details
  set scraps_read = read_scraps, scraps_write = write_scraps, show_visits = coalesce(visits, true), share_updates = coalesce(updates_on, true)
  where user_id = me;
  if not coalesce(updates_on, true) then
    delete from public.updates where actor = me;
  end if;
  -- Esconder vale também para as visitas já feitas.
  if not coalesce(visits, true) then
    delete from public.profile_visits where visitor = me;
  end if;
end;
$$;

-- Fãs, avaliação, grupos e paqueras --------------------------------------------------

create or replace function public.require_friend(uid uuid)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  if not public.visible_to(uid, me) or not public.are_friends(me, uid) then
    raise exception 'Isso é só entre amigos.' using errcode = '42501';
  end if;
  return me;
end;
$$;

create or replace function public.set_fan(uid uuid, on_fan boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_friend(uid);
begin
  if on_fan then
    insert into public.fans (fan, idol) values (me, uid) on conflict do nothing;
  else
    delete from public.fans where fan = me and idol = uid;
  end if;
end;
$$;

create or replace function public.rate_friend(uid uuid, n_trusty int, n_cool int, n_sexy int)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_friend(uid);
begin
  if least(n_trusty, n_cool, n_sexy) < 0 or greatest(n_trusty, n_cool, n_sexy) > 3 or n_trusty is null or n_cool is null or n_sexy is null then
    raise exception 'A avaliação vai de 0 a 3.' using errcode = '42501';
  end if;
  if n_trusty + n_cool + n_sexy = 0 then
    delete from public.ratings where rater = me and target = uid;
  else
    insert into public.ratings (rater, target, trusty, cool, sexy) values (me, uid, n_trusty, n_cool, n_sexy)
    on conflict (target, rater) do update set trusty = excluded.trusty, cool = excluded.cool, sexy = excluded.sexy;
  end if;
  return public.ratings_of(uid);
end;
$$;

create or replace function public.set_friend_groups(uid uuid, groups text[])
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_friend(uid);
begin
  delete from public.friend_groups where owner = me and friend = uid;
  insert into public.friend_groups (owner, friend, grp)
  select distinct me, uid, g from unnest(coalesce(groups, '{}')) g
  where g in ('melhores', 'amigos', 'conhecidos', 'familia', 'escola', 'trabalho');
end;
$$;

create or replace function public.my_friend_groups()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  return coalesce((
    select jsonb_object_agg(g.friend, g.groups)
    from (select friend, jsonb_agg(grp order by grp) as groups from public.friend_groups where owner = me group by friend) g
  ), '{}');
end;
$$;

-- Marca ou desmarca uma paquera. Devolve true quando os dois se marcaram; aí os dois recebem o aviso.
create or replace function public.set_crush(uid uuid, on_crush boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  mutual boolean;
begin
  if not on_crush then
    delete from public.crushes where admirer = me and target = uid;
    return false;
  end if;
  if uid = me or not public.visible_to(uid, me) then
    raise exception 'Perfil não encontrado.' using errcode = '42501';
  end if;
  if (select count(*) from public.crushes where admirer = me) >= 50 then
    raise exception 'A lista de paqueras vai até 50 pessoas.' using errcode = '42501';
  end if;
  insert into public.crushes (admirer, target) values (me, uid) on conflict do nothing;
  if not found then
    return exists (select 1 from public.crushes where admirer = uid and target = me);
  end if;
  mutual := exists (select 1 from public.crushes where admirer = uid and target = me);
  if mutual then
    perform public.queue_social_push(uid, 'crush', 'Você e {nome} estão na lista de paqueras um do outro!', '/paqueras');
  end if;
  return mutual;
end;
$$;

create or replace function public.my_crushes()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  return coalesce((
    select jsonb_agg(public.person(me, c.target) || jsonb_build_object(
      'mutual', exists (select 1 from public.crushes b where b.admirer = c.target and b.target = me)
    ) order by c.created_at desc)
    from public.crushes c where c.admirer = me and public.visible_to(c.target, me)
  ), '[]');
end;
$$;

-- Listas de pessoas ------------------------------------------------------------------

-- Nome, foto e o que cabe na coluna da esquerda de qualquer página de alguém.
create or replace function public.person_head(viewer uuid, uid uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select public.person(viewer, uid) || jsonb_build_object(
    'relation', public.relation_of(viewer, uid), 'is_admin', p.role = 'admin', 'badges', public.shown_badges(uid),
    'line', (
      select jsonb_object_agg(e.key, e.value) from jsonb_each_text(d.details) e
      where e.key in ('genero', 'relacionamento', 'cidade', 'pais')
        and public.field_open(d.visibility, e.key, viewer = uid, public.are_friends(viewer, uid))
    )
  )
  from public.profiles p join public.profile_details d on d.user_id = p.id where p.id = uid;
$$;

create or replace function public.friends_of(uid uuid, page int default 1)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'total', (select count(*) from public.friend_ids(uid) f where public.visible_to(f, me)),
    'items', coalesce((
      select jsonb_agg(public.person(me, x.id) order by x.seen desc nulls last, x.name)
      from (
        select p.id, p.name, p.last_seen_at as seen from public.friend_ids(uid) f join public.profiles p on p.id = f
        where public.visible_to(f, me)
        order by p.last_seen_at desc nulls last, p.name limit 30 offset (greatest(page, 1) - 1) * 30
      ) x
    ), '[]')
  );
end;
$$;

create or replace function public.fans_of(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  perform public.require_visible(uid, me);
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'items', coalesce((
      select jsonb_agg(public.person(me, f.fan) order by f.created_at desc)
      from public.fans f where f.idol = uid and public.visible_to(f.fan, me)
    ), '[]')
  );
end;
$$;

-- Quem eu bloqueei, para poder desbloquear: é o único lugar em que a pessoa ainda aparece, e só com o nome e o @.
-- A foto e os amigos ficariam à vista de quem foi bloqueado por ela e a bloqueasse de volta.
create or replace function public.my_blocks()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'username', coalesce(p.username, 'sem.arroba')) order by b.created_at desc)
    from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = me
  ), '[]');
end;
$$;

-- Nove quadrinhos: os amigos que entraram por último.
create or replace function public.friends_grid(viewer uuid, uid uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(public.person(viewer, x.id) order by x.seen desc nulls last, x.name), '[]')
  from (
    select p.id, p.name, p.last_seen_at as seen from public.friend_ids(uid) f join public.profiles p on p.id = f
    where public.visible_to(f, viewer) order by p.last_seen_at desc nulls last, p.name limit 9
  ) x;
$$;

-- Páginas ----------------------------------------------------------------------------

-- Números do cabeçalho do perfil e da página inicial: os mesmos que cada página mostra a quem está olhando.
create or replace function public.counts_of(viewer uuid, uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  return jsonb_build_object(
    'scraps', case when public.can_scrap('read', uid, viewer) then (select count(*) from public.open_scraps(uid, viewer)) else 0 end,
    'photos', (select count(*) from public.photos p join public.albums a on a.id = p.album
      where p.owner = uid and (viewer = uid or not a.friends_only or public.are_friends(viewer, uid))),
    'photos_with', (select count(*) from public.tagged_photos(uid, viewer)),
    'videos', (select count(*) from public.videos where owner = uid),
    'fans', (select count(*) from public.fans where idol = uid and public.visible_to(fan, viewer)),
    'friends', (select count(*) from public.friend_ids(uid) f where public.visible_to(f, viewer)),
    'communities', (select count(*) from public.community_members where person = uid and shown = 'active'),
    'testimonials', (select count(*) from public.testimonials where owner = uid and status = 'accepted' and public.post_ok(author, uid, viewer))
  );
end;
$$;

create or replace function public.profile_page(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  pal boolean := public.are_friends(me, uid);
  d public.profile_details;
  born date;
begin
  perform public.require_visible(uid, me);
  select * into d from public.profile_details where user_id = uid;
  select birth_date into born from public.profiles where id = uid;
  return jsonb_build_object(
    'head', public.person_head(me, uid),
    'counts', public.counts_of(me, uid),
    'ratings', public.ratings_of(uid),
    'details', coalesce((
      select jsonb_object_agg(e.key, e.value) from jsonb_each_text(d.details) e where public.field_open(d.visibility, e.key, me = uid, pal)
    ), '{}'),
    'birthday', case when public.field_open(d.visibility, 'aniversario', me = uid, pal) then to_char(born, 'MM-DD') end,
    'age', case when public.field_open(d.visibility, 'idade', me = uid, pal) then extract(year from age(public.today_br(), born))::int end,
    'mine', jsonb_build_object(
      'fan', exists (select 1 from public.fans where fan = me and idol = uid),
      'crush', exists (select 1 from public.crushes where admirer = me and target = uid),
      'trusty', coalesce((select trusty from public.ratings where rater = me and target = uid), 0),
      'cool', coalesce((select cool from public.ratings where rater = me and target = uid), 0),
      'sexy', coalesce((select sexy from public.ratings where rater = me and target = uid), 0),
      'groups', coalesce((select jsonb_agg(grp) from public.friend_groups where owner = me and friend = uid), '[]')
    ),
    'friends', public.friends_grid(me, uid),
    'mutual', (
      select jsonb_build_object('total', count(*), 'items', coalesce(jsonb_agg(public.person(me, m.id)) filter (where m.n <= 6), '[]'))
      from (
        select a as id, row_number() over (order by a) as n from public.friend_ids(me) a
        where uid <> me and a in (select public.friend_ids(uid)) and public.visible_to(a, me)
      ) m
    ),
    'communities', public.communities_grid(me, uid),
    'testimonials', public.testimonials_list(me, uid, 'accepted', 5),
    'can_request', not pal and uid <> me and public.relation_of(me, uid) = 'none' and not exists (
      select 1 from public.friend_request_log where requester = me and addressee = uid and declined_at > now() - interval '30 days'
    )
  );
end;
$$;

-- Abrir o perfil de alguém conta uma visualização. O nome só fica se os dois mostram as visitas.
create or replace function public.visit_profile(uid uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  today date := public.today_br();
begin
  if uid = me or not public.visible_to(uid, me) then
    return;
  end if;
  insert into public.profile_views (profile, day, views) values (uid, today, 1)
  on conflict (profile, day) do update set views = public.profile_views.views + 1;
  if (select count(*) from public.profile_details where user_id in (me, uid) and show_visits) = 2 then
    insert into public.profile_visits (visited, visitor, day) values (uid, me, today)
    on conflict (visited, visitor, day) do update set visited_at = now();
  end if;
  delete from public.profile_visits where visited = uid and day < today - 30;
end;
$$;

create or replace function public.home_page()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  today date := public.today_br();
  d public.profile_details;
begin
  update public.profiles set last_seen_at = now() where id = me;
  select * into d from public.profile_details where user_id = me;
  return jsonb_build_object(
    'head', public.person_head(me, me),
    'counts', public.counts_of(me, me) || jsonb_build_object('messages', (
      select count(*) from public.messages u
      left join public.chat_reads r on r.user_id = me and r.peer_id = u.sender
      where u.recipient = me and u.created_at > coalesce(r.read_at, '-infinity') and public.author_ok(u.sender, me)
    )),
    'ratings', public.ratings_of(me),
    'views', (
      select jsonb_build_object(
        'total', coalesce(sum(views), 0), 'week', coalesce(sum(views) filter (where day > today - 7), 0),
        'yesterday', coalesce(sum(views) filter (where day = today - 1), 0)
      ) from public.profile_views where profile = me
    ),
    'visitors', case when d.show_visits then coalesce((
      select jsonb_agg(public.person(me, v.visitor) || jsonb_build_object('at', v.at) order by v.at desc)
      from (
        select visitor, max(visited_at) as at from public.profile_visits
        where visited = me and public.visible_to(visitor, me) group by visitor order by 2 desc limit 10
      ) v
    ), '[]') end,
    'pending', jsonb_build_object(
      'requests', (select count(*) from public.friendships where addressee = me and status = 'pending' and public.author_ok(requester, me)),
      'testimonials', (select count(*) from public.testimonials where owner = me and status = 'pending' and public.author_ok(author, me)),
      'scraps', (select count(*) from public.scraps s where s.owner = me and s.author <> me and s.created_at > d.scraps_seen_at and public.author_ok(s.author, me))
    ),
    'birthdays', coalesce((
      select jsonb_agg(public.person(me, b.id) || jsonb_build_object('day', b.next) order by b.next, b.name)
      from (
        select p.id, p.name, (case when x.next < today then x.next + interval '1 year' else x.next end)::date as next
        from public.friend_ids(me) f join public.profiles p on p.id = f join public.profile_details pd on pd.user_id = f
        cross join lateral (
          select (p.birth_date + make_interval(years => (extract(year from today) - extract(year from p.birth_date))::int))::date as next
        ) x
        where public.visible_to(f, me) and public.field_visibility(pd.visibility, 'aniversario') <> 'me'
      ) b where b.next <= today + 7
    ), '[]'),
    -- materialized: agrupa antes de conferir a visibilidade, que é cara. Sem isso, 300 amigos levam 7 s.
    'suggestions', coalesce((
      with near as materialized (
        select c as id, count(*) as mutual from public.friend_ids(me) f cross join lateral public.friend_ids(f) c where c <> me group by c
      ), best as materialized (
        select n.id, n.mutual from near n
        where not exists (select 1 from public.friendships x where (x.requester = me and x.addressee = n.id) or (x.requester = n.id and x.addressee = me))
        order by n.mutual desc, n.id limit 60
      )
      select jsonb_agg(public.person(me, s.id) || jsonb_build_object('mutual', s.mutual) order by s.mutual desc)
      from (select * from best b where public.visible_to(b.id, me) order by b.mutual desc, b.id limit 6) s
    ), '[]'),
    'friends', public.friends_grid(me, me),
    'communities', public.communities_grid(me, me),
    'testimonials', public.testimonials_list(me, me, 'accepted', 3),
    -- O feed: posts (feed.sql) e atualizações da rede toda, só de quem a pessoa pode ver e só o que ela já veria no
    -- perfil (foto de álbum só para amigos continua só para amigos).
    'updates', coalesce((
      select jsonb_agg(f.item order by f.at desc) from (
        select * from (
          select jsonb_build_object(
            'id', u.id, 'kind', u.kind, 'data', u.data, 'created_at', u.created_at, 'actor', public.person(me, u.actor),
            'other', case when u.other is not null then public.person(me, u.other) end
          ) as item, u.created_at as at
          from public.updates u
          where public.author_ok(u.actor, me) and public.visible_to(u.actor, me)
            and (u.other is null or (u.other <> me and public.visible_to(u.other, me)))
            -- Amizade nova gera uma atualização de cada lado: o feed mostra uma só.
            and (u.kind <> 'friend' or u.actor < u.other or not exists (
              select 1 from public.updates m where m.kind = 'friend' and m.actor = u.other and m.other = u.actor
            ))
            and (u.kind <> 'photo' or exists (
              select 1 from public.albums a where a.id = (u.data ->> 'album')::bigint and public.album_open(a, me)
            ))
          order by u.created_at desc limit 40
        ) ups
        union all
        select * from (
          select jsonb_build_object(
            'id', p.id, 'kind', 'post', 'data', jsonb_build_object('body', p.body, 'image_url', p.image_url),
            'created_at', p.created_at, 'actor', public.person(me, p.author), 'other', null
          ), p.created_at
          from public.posts p
          where public.author_ok(p.author, me) and public.visible_to(p.author, me)
          order by p.created_at desc limit 40
        ) ps
        order by at desc limit 40
      ) f
    ), '[]')
  );
end;
$$;

-- Permissões --------------------------------------------------------------------------

do $$
declare f text;
begin
  foreach f in array array[
    'profile_details_row()', 'friendship_changed()', 'avatar_changed()', 'friend_ids(uuid)', 'are_friends(uuid, uuid)',
    'person(uuid, uuid)', 'person_head(uuid, uuid)', 'author_ok(uuid, uuid)', 'post_ok(uuid, uuid, uuid)', 'require_visible(uuid, uuid)', 'profile_fields()',
    'field_visibility(jsonb, text)', 'field_open(jsonb, text, boolean, boolean)', 'add_update(uuid, text, uuid, jsonb)', 'ratings_of(uuid)',
    'friends_grid(uuid, uuid)', 'counts_of(uuid, uuid)', 'require_member()', 'require_friend(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'set_my_birth_date(date)', 'my_details()', 'save_my_details(jsonb, jsonb)', 'save_my_privacy(text, text, boolean, boolean)',
    'set_fan(uuid, boolean)', 'rate_friend(uuid, int, int, int)', 'set_friend_groups(uuid, text[])', 'my_friend_groups()',
    'set_crush(uuid, boolean)', 'my_crushes()', 'my_blocks()', 'friends_of(uuid, int)', 'fans_of(uuid)', 'profile_page(uuid)', 'visit_profile(uuid)',
    'home_page()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
