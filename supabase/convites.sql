-- Kutuko: convites entre membros. Só entra quem recebe um link de alguém que já está na rede.
-- Rode DEPOIS de moderacao.sql. Pode rodar de novo sem problema.
-- Usa as tabelas invites e invite_redemptions de admin.sql. Os convites de licença antigos (sem created_by) continuam valendo.

alter table public.invites add column if not exists created_by uuid references auth.users (id) on delete cascade;
create index if not exists invites_created_by on public.invites (created_by, created_at desc);

-- Convites abertos ao mesmo tempo por membro (a equipe não tem limite) e validade de cada link.
create or replace function public.invite_open_limit() returns int language sql immutable set search_path = '' as $$ select 5 $$;
create or replace function public.invite_days() returns int language sql immutable set search_path = '' as $$ select 7 $$;

-- 10 letras e números sem os que se confundem (0/O, 1/I/L), sorteados com bytes aleatórios de verdade.
create or replace function public.new_invite_code()
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  candidate text;
begin
  loop
    bytes := extensions.gen_random_bytes(10);
    candidate := '';
    for i in 0..9 loop
      candidate := candidate || substr(alphabet, 1 + get_byte(bytes, i) % char_length(alphabet), 1);
    end loop;
    exit when not exists (select 1 from public.invites i where i.code = candidate);
  end loop;
  return candidate;
end;
$$;

-- Vale se existe, não venceu, ainda tem vaga e quem convidou continua na rede (não suspenso nem menor de idade).
create or replace function public.invite_usable(i public.invites)
returns boolean language sql stable security definer set search_path = ''
as $$
  select i.expires_at > now()
    and (select count(*) from public.invite_redemptions r where r.code = i.code) < i.max_uses
    and (i.created_by is null or not public.hidden_account(i.created_by));
$$;

-- Gasta a vaga para a conta nova: {"days": n | null, "by": quem convidou | null}, ou null se não vale.
-- O "for update" faz cadastros simultâneos com o mesmo link esperarem a vez: só o primeiro entra.
create or replace function public.claim_invite(invite_code text, uid uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  c text := upper(regexp_replace(coalesce(invite_code, ''), '[^A-Za-z0-9]', '', 'g'));
  i public.invites;
begin
  select * into i from public.invites where code = c for update;
  if i.code is null or not public.invite_usable(i) or exists (select 1 from public.invite_redemptions where code = c and user_id = uid) then
    return null;
  end if;
  insert into public.invite_redemptions (code, user_id) values (c, uid);
  return jsonb_build_object('days', i.days, 'by', i.created_by);
end;
$$;

-- O cadastro confere o link antes de criar a conta: {"from": primeiro nome de quem convidou}, ou null se não vale.
create or replace function public.check_invite(invite_code text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('days', i.days, 'from', nullif(split_part(trim(coalesce(p.name, '')), ' ', 1), ''))
  from public.invites i left join public.profiles p on p.id = i.created_by
  where i.code = upper(regexp_replace(coalesce(invite_code, ''), '[^A-Za-z0-9]', '', 'g')) and public.invite_usable(i);
$$;

-- Conta nova. Pelo Auth (cadastro no app ou criação pela equipe), só nasce com convite válido. SQL direto no banco
-- (cópias, testes) não passa pelo Auth e não precisa. Quem entrou por convite de um membro já vira amigo dele.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  claimed jsonb := public.claim_invite(new.raw_user_meta_data ->> 'invite', new.id);
  inviter uuid := (claimed ->> 'by')::uuid;
begin
  if claimed is null and (session_user = 'supabase_auth_admin' or current_setting('kutuko.exigir_convite', true) = 'on') then
    raise exception 'O Kutuko é só por convite.' using errcode = '42501';
  end if;
  insert into public.profiles (id, name, email, plan, unlimited, access_until)
  values (new.id, left(trim(coalesce(new.raw_user_meta_data ->> 'name', '')), 80), new.email, 'paid', true, null)
  on conflict (id) do nothing;
  if inviter is not null and inviter <> new.id then
    begin
      insert into public.friendships (requester, addressee) values (inviter, new.id);
      update public.friendships set status = 'accepted' where requester = inviter and addressee = new.id;
    exception when others then
      -- Lista de quem convidou lotada (1000 amigos): a conta nasce mesmo assim, só sem a amizade.
      null;
    end;
  end if;
  return new;
end;
$$;

-- Funções do app ----------------------------------------------------------------------------------

create or replace function public.create_invite()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  c text;
  until timestamptz := now() + make_interval(days => public.invite_days());
begin
  perform pg_advisory_xact_lock(hashtextextended('invite:' || me::text, 0));
  if not public.is_admin() and (
    select count(*) from public.invites i
    where i.created_by = me and i.expires_at > now() and not exists (select 1 from public.invite_redemptions r where r.code = i.code)
  ) >= public.invite_open_limit() then
    raise exception 'Você já tem % convites abertos. Espere alguém usar um, ou cancele.', public.invite_open_limit() using errcode = '42501';
  end if;
  c := public.new_invite_code();
  insert into public.invites (code, days, max_uses, expires_at, created_by) values (c, null, 1, until, me);
  return jsonb_build_object('code', c, 'created_at', now(), 'expires_at', until, 'status', 'open');
end;
$$;

-- Os meus convites: abertos, usados (com quem entrou) e os vencidos dos últimos 30 dias.
create or replace function public.my_invites()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  return jsonb_build_object(
    'limit', case when public.is_admin() then null else public.invite_open_limit() end,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'code', x.code, 'created_at', x.created_at, 'expires_at', x.expires_at, 'used_at', x.used_at,
        'status', case when x.used_at is not null then 'used' when x.expires_at <= now() then 'expired' else 'open' end,
        'person', case when x.user_id is not null and not public.hidden_account(x.user_id) then (
          select jsonb_build_object('id', p.id, 'name', p.name, 'username', p.username) from public.profiles p where p.id = x.user_id
        ) end
      ) order by x.created_at desc)
      from (
        select i.code, i.created_at, i.expires_at, r.used_at, r.user_id from public.invites i
        left join public.invite_redemptions r on r.code = i.code
        where i.created_by = me and (r.code is not null or i.expires_at > now() - interval '30 days')
        order by i.created_at desc limit 50
      ) x
    ), '[]')
  );
end;
$$;

create or replace function public.cancel_invite(invite_code text)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.require_member();
begin
  delete from public.invites i
  where i.code = upper(regexp_replace(coalesce(invite_code, ''), '[^A-Za-z0-9]', '', 'g')) and i.created_by = me
    and not exists (select 1 from public.invite_redemptions r where r.code = i.code);
  if not found then
    raise exception 'Convite não encontrado ou já usado.' using errcode = '42501';
  end if;
end;
$$;

-- Convite de uso único que a equipe gera por fora do app (criar usuário no painel, dados de exemplo). Só a chave de
-- serviço chama.
create or replace function public.staff_invite()
returns text language plpgsql security definer set search_path = ''
as $$
declare c text := public.new_invite_code();
begin
  insert into public.invites (code, days, max_uses, expires_at) values (c, null, 1, now() + interval '1 day');
  return c;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['invite_open_limit()', 'invite_days()', 'new_invite_code()', 'invite_usable(public.invites)', 'claim_invite(text, uuid)', 'handle_new_user()', 'staff_invite()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  grant execute on function public.staff_invite() to service_role;
  foreach f in array array['create_invite()', 'my_invites()', 'cancel_invite(text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke execute on function public.check_invite(text) from public;
  grant execute on function public.check_invite(text) to anon, authenticated;
end;
$$;
