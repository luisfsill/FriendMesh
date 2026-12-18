-- Friend Mesh: busca geral, denúncias e ferramentas da equipe (suspender conta, corrigir data de nascimento, apagar arquivos).
-- Rode DEPOIS de comunidades.sql. Pode rodar de novo sem problema.

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('profile', 'scrap', 'testimonial', 'photo', 'photo_comment', 'community', 'topic', 'reply', 'message', 'post')),
  ref text not null,
  -- Quem escreveu o que foi denunciado. Some com a conta; a denúncia fica sem alvo.
  target uuid references auth.users (id) on delete set null,
  -- Cópia do texto no momento da denúncia: o autor pode apagar depois.
  excerpt text not null default '',
  reason text not null check (char_length(reason) between 1 and 500),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  unique (reporter, kind, ref)
);
-- Tabela que já existia: o tipo "post" (feed.sql) entra na regra.
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('profile', 'scrap', 'testimonial', 'photo', 'photo_comment', 'community', 'topic', 'reply', 'message', 'post'));
create index if not exists reports_status on public.reports (status, created_at);
create index if not exists reports_target on public.reports (target);
alter table public.reports enable row level security;

-- Busca -----------------------------------------------------------------------------------

-- Até 20 de cada. Pessoas: só quem aparece na busca, e só para quem também aparece (regra de social.sql).
create or replace function public.search_all(q text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  term text := public.fold(trim(regexp_replace(trim(coalesce(q, '')), '^@', '')));
  pat text := replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_');
  listed boolean := (select searchable from public.profiles where id = me);
begin
  if char_length(term) < 2 then
    return jsonb_build_object('people', '[]'::jsonb, 'communities', '[]'::jsonb, 'topics', '[]'::jsonb, 'listed', listed);
  end if;
  return jsonb_build_object(
    'listed', listed,
    'people', case when listed then coalesce((
      select jsonb_agg(public.person_head(me, x.id) order by x.ord, x.name)
      from (
        select p.id, p.name, case when p.username = term then 0 when p.username like pat || '%' then 1 else 2 end as ord
        from public.profiles p
        where p.id <> me and (p.username like pat || '%' or public.fold(p.name) like '%' || pat || '%')
          and public.visible_to(p.id, me) and public.user_has_access(p.id)
        order by 3, 2 limit 20
      ) x
    ), '[]') else '[]' end,
    'communities', coalesce((
      select jsonb_agg(public.community_card(x.id) order by x.n desc, x.name)
      from (
        select c.id, c.name, (select count(*) from public.community_members m where m.community = c.id and m.shown = 'active') as n
        from public.communities c where public.fold(c.name) like '%' || pat || '%' order by 3 desc, 2 limit 20
      ) x
    ), '[]'),
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'last_at', x.last_at, 'community', x.name) order by x.last_at desc)
      from (
        select t.id, t.title, t.last_at, c.name from public.topics t join public.communities c on c.id = t.community
        where public.fold(t.title) like '%' || pat || '%' and public.community_readable(t.community, me) and public.post_open(t.author, t.anonymous, me, false)
        order by t.last_at desc limit 20
      ) x
    ), '[]')
  );
end;
$$;

-- Denunciar ---------------------------------------------------------------------------------

-- Autor e texto do que foi denunciado; null quando não existe.
create or replace function public.report_subject(kind text, ref text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  n bigint := case when ref ~ '^[0-9]{1,18}$' then ref::bigint end;
  u uuid := case when ref ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then ref::uuid end;
begin
  return case kind
    when 'profile' then (select jsonb_build_object('who', id, 'text', name) from public.profiles where id = u)
    when 'scrap' then (select jsonb_build_object('who', author, 'text', body, 'image', image_url) from public.scraps where id = n)
    when 'testimonial' then (select jsonb_build_object('who', author, 'text', body, 'image', image_url) from public.testimonials where id = n)
    when 'photo' then (select jsonb_build_object('who', owner, 'text', caption, 'image', url) from public.photos where id = n)
    when 'photo_comment' then (select jsonb_build_object('who', author, 'text', body) from public.photo_comments where id = n)
    when 'community' then (select jsonb_build_object('who', owner, 'text', name, 'image', photo_url) from public.communities where id = n)
    when 'topic' then (select jsonb_build_object('who', author, 'text', title || E'\n' || body) from public.topics where id = n)
    when 'reply' then (select jsonb_build_object('who', author, 'text', body) from public.topic_replies where id = n)
    when 'message' then (select jsonb_build_object('who', sender, 'text', body) from public.messages where id = u and recipient = auth.uid())
    when 'post' then (select jsonb_build_object('who', author, 'text', body, 'image', image_url) from public.posts where id = n)
  end;
end;
$$;

create or replace function public.report_abuse(kind text, ref text, why text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  subject jsonb;
begin
  perform public.require_access();
  subject := public.report_subject(kind, ref);
  if subject is null then
    raise exception 'O conteúdo denunciado não existe mais.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(why, ''))) not between 1 and 500 then
    raise exception 'Escolha o motivo da denúncia.' using errcode = '42501';
  end if;
  if (select count(*) from public.reports where reporter = me and created_at > now() - interval '1 day') >= 50 then
    raise exception 'Muitas denúncias hoje. Tente de novo amanhã.' using errcode = '42501';
  end if;
  insert into public.reports (reporter, kind, ref, target, excerpt, reason)
  values (me, kind, ref, (subject ->> 'who')::uuid, left(coalesce(subject ->> 'text', ''), 1000), trim(why))
  -- Já arquivada: a denúncia nova reabre, com o motivo e o texto de agora. Ainda aberta: nada muda.
  on conflict on constraint reports_reporter_kind_ref_key do update
  set status = 'open', reason = excluded.reason, excerpt = excluded.excerpt, created_at = now(), handled_at = null
  where public.reports.status = 'closed';
end;
$$;

-- Painel -------------------------------------------------------------------------------------

-- A equipe vê o autor, mesmo de mensagem anônima, e quem denunciou.
create or replace function public.admin_reports(st text default 'open')
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'kind', r.kind, 'ref', r.ref, 'reason', r.reason, 'excerpt', r.excerpt, 'status', r.status, 'created_at', r.created_at,
      'image', public.report_subject(r.kind, r.ref) ->> 'image', 'exists', public.report_subject(r.kind, r.ref) is not null or r.kind = 'message',
      'target', (select jsonb_build_object('id', p.id, 'name', p.name, 'username', p.username, 'suspended', p.suspended_at is not null) from public.profiles p where p.id = r.target),
      'reporter', (select jsonb_build_object('id', p.id, 'name', p.name, 'username', p.username) from public.profiles p where p.id = r.reporter)
    ) order by r.created_at)
    from (select * from public.reports where status = st order by created_at limit 100) r
  ), '[]');
end;
$$;

-- Suspender esconde a conta e o que ela escreveu. Tirar a suspensão devolve tudo.
create or replace function public.admin_suspend(uid uuid, on_suspend boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_manage(uid);
  if uid = auth.uid() then
    raise exception 'Você não pode suspender a sua própria conta.' using errcode = '42501';
  end if;
  update public.profiles set suspended_at = case when on_suspend then now() end where id = uid;
end;
$$;

-- act: archive (fecha), delete (apaga o conteúdo e fecha) ou suspend (suspende quem escreveu e fecha).
create or replace function public.admin_handle_report(rid bigint, act text)
returns void language plpgsql security definer set search_path = ''
as $$
declare r public.reports;
begin
  perform public.require_admin();
  select * into r from public.reports where id = rid;
  if r.id is null or act not in ('archive', 'delete', 'suspend') then
    raise exception 'Denúncia não encontrada.' using errcode = '42501';
  end if;
  if act <> 'archive' then
    perform public.require_manage(r.target);
  end if;
  if act = 'suspend' then
    if r.target is null then
      raise exception 'A conta denunciada não existe mais.' using errcode = '42501';
    end if;
    perform public.admin_suspend(r.target, true);
  elsif act = 'delete' then
    case r.kind
      when 'scrap' then delete from public.scraps where id = r.ref::bigint;
      when 'testimonial' then delete from public.testimonials where id = r.ref::bigint;
      when 'photo' then delete from public.photos where id = r.ref::bigint;
      when 'photo_comment' then delete from public.photo_comments where id = r.ref::bigint;
      when 'community' then delete from public.communities where id = r.ref::bigint;
      when 'topic' then delete from public.topics where id = r.ref::bigint;
      when 'reply' then delete from public.topic_replies where id = r.ref::bigint;
      when 'message' then delete from public.messages where id = r.ref::uuid;
      when 'post' then delete from public.posts where id = r.ref::bigint;
      else raise exception 'Para um perfil, suspenda a conta.' using errcode = '42501';
    end case;
  end if;
  -- Todas as denúncias do mesmo conteúdo fecham juntas.
  update public.reports set status = 'closed', handled_at = now() where kind = r.kind and ref = r.ref and status = 'open';
end;
$$;

-- Corrige uma data de nascimento digitada errado. Uma vez por conta.
create or replace function public.admin_fix_birth(uid uuid, born date)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_manage(uid);
  if born is null or born > public.today_br() or born < date '1900-01-01' then
    raise exception 'Confira a data de nascimento.' using errcode = '42501';
  end if;
  update public.profiles set birth_date = born, birth_fixed = true where id = uid and not birth_fixed;
  if not found then
    raise exception 'A data desta conta já foi corrigida uma vez.' using errcode = '42501';
  end if;
end;
$$;

-- Arquivos: a equipe lista e apaga as pastas de uma conta que vai ser excluída e as fotos denunciadas. A primeira
-- pasta é o id da conta; as de administradores, só o dono apaga.
create or replace function public.can_manage_folder(folder text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_admin()
    and (public.is_owner() or folder = auth.uid()::text or not exists (select 1 from public.profiles where id::text = folder and role = 'admin'));
$$;
revoke execute on function public.can_manage_folder(text) from public, anon;
grant execute on function public.can_manage_folder(text) to authenticated;
drop policy if exists "admin reads files" on storage.objects;
create policy "admin reads files" on storage.objects for select to authenticated
  using (bucket_id in ('avatars', 'wall', 'photos') and (select public.is_admin()));
drop policy if exists "admin deletes files" on storage.objects;
create policy "admin deletes files" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'wall', 'photos') and public.can_manage_folder((storage.foldername(name))[1]));

do $$
declare f text;
begin
  revoke execute on function public.report_subject(text, text) from public, anon, authenticated;
  foreach f in array array[
    'search_all(text)', 'report_abuse(text, text, text)', 'admin_reports(text)', 'admin_suspend(uuid, boolean)',
    'admin_handle_report(bigint, text)', 'admin_fix_birth(uuid, date)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
