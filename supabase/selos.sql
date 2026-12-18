-- Friend Mesh: selos ao lado do nome. A pessoa cumpre o requisito, resgata o selo na página "selos" e escolhe se ele aparece.
-- Rode DEPOIS de push.sql e ANTES de perfil.sql (person_head mostra os selos). Pode rodar de novo sem problema.
-- Os requisitos contam coisas de convites, recados, perfil, fotos e comunidades; como a função que conta é plpgsql, só precisa
-- dessas tabelas na hora de usar.
-- O selo da staff não fica aqui: sai de profiles.role e aparece sempre.

create table if not exists public.badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge text not null,
  -- Selos que evoluem (bronze, prata e ouro) guardam o nível resgatado; o dos convites tem só o nível 1.
  level int not null default 1 check (level > 0),
  shown boolean not null default true,
  claimed_at timestamptz not null default now(),
  primary key (user_id, badge)
);
alter table public.badges enable row level security;
-- Sem política: ninguém lê a tabela direto, só pelas funções abaixo.

-- O catálogo: cada selo e as metas de cada nível, na ordem da página.
create or replace function public.badge_list() returns text[] language sql immutable set search_path = '' as $$
  select array['convites', 'amigos', 'scraps', 'depoimentos', 'fas', 'comunidades', 'fotos', 'forum', 'visitas', 'tempo'];
$$;

create or replace function public.badge_goals(which text) returns int[] language sql immutable set search_path = '' as $$
  select case which
    when 'convites' then array[3]
    when 'amigos' then array[100, 500, 1000]
    when 'scraps' then array[100, 1000, 10000]
    when 'depoimentos' then array[5, 20, 50]
    when 'fas' then array[10, 50, 200]
    when 'comunidades' then array[10, 50, 100]
    when 'fotos' then array[10, 100, 500]
    when 'forum' then array[10, 100, 1000]
    when 'visitas' then array[100, 1000, 10000]
    when 'tempo' then array[30, 180, 365]
  end;
$$;

-- Quanto a pessoa já fez para cada selo.
create or replace function public.badge_progress(who uuid, which text)
returns int language plpgsql stable security definer set search_path = ''
as $$
begin
  return case which
    when 'convites' then public.invited_count(who)
    when 'amigos' then (select count(*) from public.friendships f where f.status = 'accepted' and who in (f.requester, f.addressee))
    when 'scraps' then (select count(*) from public.scraps s where s.owner = who and s.author <> who)
    when 'depoimentos' then (select count(*) from public.testimonials t where t.owner = who and t.status = 'accepted')
    when 'fas' then (select count(*) from public.fans f where f.idol = who)
    when 'comunidades' then (select count(*) from public.community_members m where m.person = who and m.status = 'active')
    when 'fotos' then (select count(*) from public.photos p where p.owner = who)
    when 'forum' then (select count(*) from public.topics t where t.author = who) + (select count(*) from public.topic_replies r where r.author = who)
    when 'visitas' then (select count(*) from public.profile_visits v where v.visited = who and v.visitor <> who)
    when 'tempo' then (select (now()::date - p.created_at::date) from public.profiles p where p.id = who)
    else 0
  end;
end;
$$;

-- Os selos que aparecem ao lado do nome de alguém: [{"badge", "level"}].
create or replace function public.shown_badges(who uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('badge', b.badge, 'level', b.level) order by b.claimed_at), '[]')
  from public.badges b where b.user_id = who and b.shown;
$$;

-- A página "selos": cada um com as metas, o progresso, o nível resgatado e se aparece.
create or replace function public.my_badges()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  return jsonb_build_object(
    'staff', public.is_admin(),
    'items', (
      select jsonb_agg(jsonb_build_object(
        'badge', x.k, 'goals', to_jsonb(public.badge_goals(x.k)), 'progress', public.badge_progress(me, x.k),
        'level', coalesce(b.level, 0), 'shown', coalesce(b.shown, false)
      ) order by x.ord)
      from unnest(public.badge_list()) with ordinality as x(k, ord)
      left join public.badges b on b.user_id = me and b.badge = x.k
    )
  );
end;
$$;

-- Resgata o maior nível já alcançado. Devolve o nível novo.
create or replace function public.claim_badge(which text)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  goals int[] := public.badge_goals(which);
  done int;
  reached int;
begin
  if goals is null then
    raise exception 'Selo não encontrado.' using errcode = '42501';
  end if;
  done := public.badge_progress(me, which);
  reached := (select count(*) from unnest(goals) g where g <= done);
  if reached <= coalesce((select b.level from public.badges b where b.user_id = me and b.badge = which), 0) then
    raise exception 'Você ainda não cumpriu o requisito deste selo.' using errcode = '42501';
  end if;
  insert into public.badges (user_id, badge, level) values (me, which, reached)
  on conflict (user_id, badge) do update set level = excluded.level, claimed_at = now();
  return reached;
end;
$$;

-- Mostrar ou ocultar um selo já resgatado.
create or replace function public.show_badge(which text, visible boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  update public.badges b set shown = coalesce(visible, true) where b.user_id = me and b.badge = which;
  if not found then
    raise exception 'Resgate o selo antes.' using errcode = '42501';
  end if;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['badge_list()', 'badge_goals(text)', 'badge_progress(uuid, text)', 'shown_badges(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['my_badges()', 'claim_badge(text)', 'show_badge(text, boolean)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
