-- Friend Mesh: convites entre membros. Só entra quem recebe um link de alguém que já está na rede.
-- Rode DEPOIS de moderacao.sql. Pode rodar de novo sem problema.
-- Usa as tabelas invites e invite_redemptions de admin.sql. Os convites de licença antigos (sem created_by) continuam valendo.

alter table public.invites add column if not exists created_by uuid references auth.users (id) on delete cascade;
create index if not exists invites_created_by on public.invites (created_by, created_at desc);

-- Cada conta tem um link só, que serve para até 3 pessoas. Depois das 3, a conta não convida mais ninguém: quem chegar
-- depois precisa do convite de outro amigo. A equipe cria contas pelo painel (staff_invite), fora dessa conta.
create or replace function public.invite_uses() returns int language sql immutable set search_path = '' as $$ select 3 $$;
drop function if exists public.invite_open_limit(), public.invite_days(), public.create_invite(), public.my_invites(), public.cancel_invite(text);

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

-- Quantas contas já entraram pelos convites desta pessoa (somando links antigos, de antes do link único).
create or replace function public.invited_count(who uuid)
returns int language sql stable security definer set search_path = ''
as $$
  select count(*)::int from public.invite_redemptions r join public.invites i on i.code = r.code where i.created_by = who;
$$;

-- A equipe (administradores) convida quantas pessoas quiser.
create or replace function public.unlimited_inviter(who uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = who and p.role = 'admin');
$$;

-- Vale se existe, não venceu e quem convidou continua na rede (não suspenso nem menor de idade). Link de membro: até 3
-- pessoas no total por conta. Link da equipe: sem limite. Convite sem dono (staff_invite): o limite do próprio link.
create or replace function public.invite_usable(i public.invites)
returns boolean language sql stable security definer set search_path = ''
as $$
  select i.expires_at > now() and case
    when i.created_by is null then (select count(*) from public.invite_redemptions r where r.code = i.code) < i.max_uses
    when public.hidden_account(i.created_by) then false
    when public.unlimited_inviter(i.created_by) then true
    else (select count(*) from public.invite_redemptions r where r.code = i.code) < i.max_uses
      and public.invited_count(i.created_by) < public.invite_uses()
  end;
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
  -- Dois links da mesma pessoa usados ao mesmo tempo também esperam a vez, para a conta não passar de 3.
  if i.created_by is not null then
    perform pg_advisory_xact_lock(hashtextextended('invite:' || i.created_by::text, 0));
  end if;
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
  if claimed is null and (session_user = 'supabase_auth_admin' or current_setting('friendmesh.exigir_convite', true) = 'on') then
    raise exception 'O Friend Mesh é só por convite.' using errcode = '42501';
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

-- O meu convite: o link (criado na primeira vez), quantas pessoas já entraram, o limite (null para a equipe) e quem
-- entrou. Sem vaga, o link não vem: a página só mostra quem entrou.
create or replace function public.my_invite()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.require_member();
  free boolean := public.unlimited_inviter(me);
  used int;
  c text;
begin
  perform pg_advisory_xact_lock(hashtextextended('invite:' || me::text, 0));
  used := public.invited_count(me);
  if free or used < public.invite_uses() then
    select i.code into c from public.invites i where i.created_by = me and i.expires_at = 'infinity' order by i.created_at limit 1;
    if c is null then
      c := public.new_invite_code();
      insert into public.invites (code, days, max_uses, expires_at, created_by) values (c, null, public.invite_uses(), 'infinity', me);
    end if;
  end if;
  return jsonb_build_object(
    'code', c, 'used', used, 'limit', case when free then null else public.invite_uses() end,
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'username', p.username) order by r.used_at)
      from public.invite_redemptions r join public.invites i on i.code = r.code join public.profiles p on p.id = r.user_id
      where i.created_by = me and not public.hidden_account(r.user_id)
    ), '[]')
  );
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
  foreach f in array array['invite_uses()', 'invited_count(uuid)', 'unlimited_inviter(uuid)', 'new_invite_code()', 'invite_usable(public.invites)', 'claim_invite(text, uuid)', 'handle_new_user()', 'staff_invite()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  grant execute on function public.staff_invite() to service_role;
  foreach f in array array['my_invite()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke execute on function public.check_invite(text) from public;
  grant execute on function public.check_invite(text) to anon, authenticated;
end;
$$;
