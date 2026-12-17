-- Casos de convites.sql. Esperado: "convites ok".
do $$
declare
  ana uuid := teste.conta('Ana Paula');
  bia uuid := teste.conta('Bia');
  equipe uuid := teste.conta('Equipe');
  links text[] := '{}';
  c text;
  nova uuid := gen_random_uuid();
  p jsonb;
begin
  update public.profiles set role = 'admin' where id = equipe;
  set local role authenticated;

  -- Até 5 abertos por membro; cancelar libera a vaga; a equipe não tem limite.
  perform teste.como(ana);
  for i in 1..5 loop
    links := links || (public.create_invite() ->> 'code');
  end loop;
  perform teste.ok(char_length(links[1]) = 10 and links[1] ~ '^[A-HJKMNP-Z2-9]+$', 'código de 10 sem letras que confundem');
  perform teste.falha('select public.create_invite()', 'já tem 5 convites abertos');
  perform public.cancel_invite(links[5]);
  perform teste.ok(jsonb_array_length(public.my_invites() -> 'items') = 4, 'cancelado some');
  perform teste.ok(public.check_invite(links[5]) is null, 'cancelado não vale');
  perform teste.como(bia);
  perform teste.falha(format('select public.cancel_invite(%L)', links[1]), 'não encontrado');
  perform teste.como(equipe);
  for i in 1..6 loop
    perform public.create_invite();
  end loop;
  perform teste.ok(public.my_invites() -> 'limit' = 'null', 'equipe sem limite');

  -- O cadastro confere o link e mostra quem convidou.
  set local role anon;
  p := jsonb_build_array(public.check_invite(lower(links[1])), public.check_invite('NAOEXISTE1'));
  reset role;
  perform teste.ok(p -> 0 ->> 'from' = 'Ana', 'link vale para quem não entrou e mostra o primeiro nome');
  perform teste.ok(p -> 1 = 'null', 'código errado não vale');

  -- Pelo Auth, conta sem convite não nasce.
  perform set_config('kutuko.exigir_convite', 'on', true);
  perform teste.falha(format(
    'insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values (%L, %L, %L, %L, %L, %L, now(), now())',
    gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sem@example.invalid', '{"name":"Sem"}'
  ), 'só por convite');

  -- Com convite: a conta nasce, já amiga de quem convidou, e o link não serve de novo.
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (nova, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nova@example.invalid', jsonb_build_object('name', 'Nova', 'invite', links[1]), now(), now());
  perform teste.ok(public.are_friends(ana, nova), 'quem entrou virou amigo de quem convidou');
  perform teste.ok(public.check_invite(links[1]) is null, 'link usado não vale mais');
  perform teste.falha(format(
    'insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values (%L, %L, %L, %L, %L, %L, now(), now())',
    gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'outra@example.invalid', jsonb_build_object('name', 'Outra', 'invite', links[1])
  ), 'só por convite');
  update public.profiles set username = 'nova_teste', birth_date = '1990-01-01' where id = nova;

  -- Usado aparece com quem entrou; não dá para cancelar.
  set local role authenticated;
  perform teste.como(ana);
  p := (select x from jsonb_array_elements(public.my_invites() -> 'items') x where x ->> 'code' = links[1]);
  perform teste.ok(p ->> 'status' = 'used' and p -> 'person' ->> 'name' = 'Nova', 'convite usado mostra quem entrou');
  perform teste.falha(format('select public.cancel_invite(%L)', links[1]), 'já usado');

  -- Convite de quem foi suspenso deixa de valer.
  reset role;
  update public.profiles set suspended_at = now() where id = ana;
  perform teste.ok(public.check_invite(links[2]) is null, 'convite de conta suspensa não vale');
  update public.profiles set suspended_at = null where id = ana;

  -- O convite da equipe (chave de serviço) serve uma vez, sem amizade.
  c := public.staff_invite();
  perform teste.ok(public.check_invite(c) ->> 'from' is null, 'convite da equipe vale');
  set local role authenticated;
  perform teste.falha('select public.staff_invite()', 'permission denied');
  reset role;
  raise notice 'convites ok';
end;
$$;
rollback;
