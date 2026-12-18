-- Casos de convites.sql. Esperado: "convites ok".
do $$
declare
  ana uuid := teste.conta('Ana Paula');
  bia uuid := teste.conta('Bia');
  link text;
  velho text := 'VELHO2ABCD';
  nova uuid := gen_random_uuid();
  p jsonb;
  insere text := 'insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values (gen_random_uuid(), %L, %L, %L, %L, %L, now(), now())';
begin
  -- Um link antigo da Ana, de antes do link único: conta junto no limite de 3.
  insert into public.invites (code, max_uses, expires_at, created_by) values (velho, 3, now() + interval '7 days', ana);
  set local role authenticated;

  -- Cada conta tem um link só: pedir de novo devolve o mesmo.
  perform teste.como(ana);
  p := public.my_invite();
  link := p ->> 'code';
  perform teste.ok(char_length(link) = 10 and link ~ '^[A-HJKMNP-Z2-9]+$', 'código de 10 sem letras que confundem');
  perform teste.ok(public.my_invite() ->> 'code' = link and (p ->> 'used')::int = 0 and (p ->> 'limit')::int = 3, 'o mesmo link, 0 de 3');

  -- O cadastro confere o link e mostra quem convidou.
  set local role anon;
  p := jsonb_build_array(public.check_invite(lower(link)), public.check_invite('NAOEXISTE1'));
  reset role;
  perform teste.ok(p -> 0 ->> 'from' = 'Ana', 'link vale para quem não entrou e mostra o primeiro nome');
  perform teste.ok(p -> 1 = 'null', 'código errado não vale');

  -- Pelo Auth, conta sem convite não nasce.
  perform set_config('friendmesh.exigir_convite', 'on', true);
  perform teste.falha(format(insere, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sem@example.invalid', '{"name":"Sem"}'), 'só por convite');

  -- Até 3 pessoas por conta, somando o link antigo: 1 pelo antigo e 2 pelo novo. A quarta não entra por nenhum.
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (nova, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nova@example.invalid', jsonb_build_object('name', 'Nova', 'invite', velho), now(), now());
  perform teste.ok(public.are_friends(ana, nova), 'quem entrou virou amigo de quem convidou');
  for i in 2..3 loop
    execute format(insere, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nova' || i || '@example.invalid', jsonb_build_object('name', 'Nova ' || i, 'invite', link));
  end loop;
  perform teste.ok(public.check_invite(link) is null and public.check_invite(velho) is null, 'depois de 3 pessoas, nenhum link da Ana vale');
  perform teste.falha(format(insere, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'quarta@example.invalid', jsonb_build_object('name', 'Quarta', 'invite', link)), 'só por convite');
  update public.profiles set username = 'nova_teste', birth_date = '1990-01-01' where id = nova;

  -- Sem vaga, a página mostra só quem entrou, sem link.
  set local role authenticated;
  perform teste.como(ana);
  p := public.my_invite();
  perform teste.ok(p ->> 'code' is null and (p ->> 'used')::int = 3 and jsonb_array_length(p -> 'people') = 3 and p -> 'people' -> 0 ->> 'name' = 'Nova', 'convites acabaram e mostra quem entrou');

  -- A equipe convida sem limite: 4 pessoas pelo mesmo link, e o link continua.
  reset role;
  update public.profiles set role = 'admin' where id = bia;
  set local role authenticated;
  perform teste.como(bia);
  link := public.my_invite() ->> 'code';
  reset role;
  for i in 1..4 loop
    execute format(insere, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'equipe' || i || '@example.invalid', jsonb_build_object('name', 'Equipe ' || i, 'invite', link));
  end loop;
  set local role authenticated;
  perform teste.como(bia);
  p := public.my_invite();
  perform teste.ok(p ->> 'code' = link and (p ->> 'used')::int = 4 and p -> 'limit' = 'null', 'a equipe convida sem limite');
  reset role;
  update public.profiles set role = 'user' where id = bia;
  set local role authenticated;

  -- Convite de quem foi suspenso deixa de valer.
  perform teste.como(bia);
  link := public.my_invite() ->> 'code';
  reset role;
  update public.profiles set suspended_at = now() where id = bia;
  perform teste.ok(public.check_invite(link) is null, 'convite de conta suspensa não vale');
  update public.profiles set suspended_at = null where id = bia;

  -- O convite da equipe (chave de serviço) serve uma vez, sem amizade, e só a chave de serviço gera.
  perform teste.ok(public.check_invite(public.staff_invite()) ->> 'from' is null, 'convite da equipe vale');
  set local role authenticated;
  perform teste.falha('select public.staff_invite()', 'permission denied');
  reset role;
  raise notice 'convites ok';
end;
$$;
rollback;
