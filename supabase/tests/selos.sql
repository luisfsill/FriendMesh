-- Casos de selos.sql. Esperado: "selos ok".
do $$
declare
  ana uuid := teste.conta('Ana Paula');
  bia uuid := teste.conta('Bia');
  link text;
  p jsonb;
  insere text := 'insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values (gen_random_uuid(), %L, %L, %L, %L, %L, now(), now())';
begin
  -- Começa sem selo nenhum, e nada se resgata antes do requisito.
  set local role authenticated;
  perform teste.como(ana);
  p := public.my_badges() -> 'items' -> 0;
  perform teste.ok(p ->> 'badge' = 'convites' and (p ->> 'progress')::int = 0 and (p ->> 'level')::int = 0 and p -> 'goals' = '[3]', 'começa sem selo');
  perform teste.falha('select public.claim_badge(''convites'')', 'ainda não cumpriu');
  perform teste.falha('select public.claim_badge(''nada'')', 'Selo não encontrado');
  perform teste.ok(jsonb_array_length(public.my_badges() -> 'items') = 10
    and not exists (select 1 from jsonb_array_elements(public.my_badges() -> 'items') x where jsonb_typeof(x -> 'progress') <> 'number'), 'conta todos os selos');
  perform teste.falha('select public.show_badge(''convites'', false)', 'Resgate o selo antes');
  link := public.my_invite() ->> 'code';
  reset role;

  -- 3 pessoas entram pelo link da Ana, e ela recebe 100 scraps da Bia.
  for i in 1..3 loop
    execute format(insere, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selo' || i || '@example.invalid', jsonb_build_object('name', 'Selo ' || i, 'invite', link));
  end loop;
  insert into public.scraps (owner, author, body) select ana, bia, 'oi ' || g from generate_series(1, 100) g;
  insert into public.scraps (owner, author, body) values (ana, ana, 'recado para mim mesma não conta');

  set local role authenticated;
  perform teste.como(ana);
  perform teste.ok(public.claim_badge('convites') = 1, 'resgata o selo dos convites');
  perform teste.ok(public.claim_badge('scraps') = 1, 'scraps: nível 1 com 100 recebidos');
  perform teste.falha('select public.claim_badge(''scraps'')', 'ainda não cumpriu');
  reset role;
  p := public.person_head(bia, ana) -> 'badges';
  perform teste.ok(jsonb_array_length(p) = 2 and p -> 1 = '{"badge": "scraps", "level": 1}', 'quem visita vê os selos ao lado do nome');

  -- Ocultar tira do nome, e a página continua mostrando o selo.
  set local role authenticated;
  perform teste.como(ana);
  perform public.show_badge('convites', false);
  perform teste.ok((select x ->> 'shown' from jsonb_array_elements(public.my_badges() -> 'items') x where x ->> 'badge' = 'convites') = 'false', 'a página mostra o selo oculto');
  reset role;
  perform teste.ok(public.person_head(bia, ana) -> 'badges' = '[{"badge": "scraps", "level": 1}]', 'selo oculto some do nome');

  -- Só quem tem conta usa.
  set local role anon;
  begin
    perform public.my_badges();
    p := '"chamou"';
  exception when insufficient_privilege then
    p := '"negado"';
  end;
  reset role;
  perform teste.ok(p = '"negado"', 'anônimo não usa os selos');
  raise notice 'selos ok';
end;
$$;
rollback;
