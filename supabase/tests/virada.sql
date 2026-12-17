-- Casos de virada.sql e limpeza-habitos.sql, a partir do banco antigo. Esperado: "virada ok".
-- Os arquivos entram no lugar dos marcadores (scripts/banco-local.mjs).
-- <<legado-habitos.sql>>
-- <<wall.sql>>
update public.app_settings set network_open = false;

do $$
declare
  ana uuid := teste.conta('Ana', null);
  bia uuid := teste.conta('Bia', null);
  chefe uuid := teste.conta('Chefe', null);
begin
  update public.profiles set role = 'admin' where id = chefe;
  insert into public.friendships (requester, addressee, status) values (ana, bia, 'accepted');
  -- Antes da virada, o app atual segue funcionando sem data de nascimento.
  set local role authenticated;
  perform teste.como(ana);
  perform public.post_on_wall(ana, 'publicação no meu mural');
  perform public.post_on_wall(bia, 'depoimento antigo');
  perform teste.ok(jsonb_typeof(public.get_user_profile(bia) -> 'level') = 'number', 'app atual ainda recebe o nível');
  reset role;
  insert into public.push_queue (user_id, id, send_at, title, body) values (ana, 'trick:1', now(), 't', 'b'), (ana, 'social:msg:x', now(), 't', 'b');
end;
$$;

-- <<virada.sql>>

do $$
declare
  ana uuid := (select id from public.profiles where name = 'Ana' order by created_at desc limit 1);
  bia uuid := (select id from public.profiles where name = 'Bia' order by created_at desc limit 1);
begin
  update public.profiles set birth_date = '1990-01-01' where id in (ana, bia);
  set local role authenticated;
  perform teste.como(bia);
  perform teste.ok(jsonb_array_length(public.testimonials_of(bia) -> 'items') = 1, 'depoimento antigo entra aceito');
  perform teste.ok((public.scraps_of(ana) -> 'items' -> 0 ->> 'friends_only')::boolean, 'publicação vira recado só para amigos');
  perform public.delete_testimonial((public.testimonials_of(bia) -> 'items' -> 0 ->> 'id')::bigint);
  reset role;
  perform teste.ok((select count(*) from public.push_queue where id = 'trick:1') = 0, 'lembrete antigo sai da fila');
  perform teste.ok((select count(*) from public.push_queue where id = 'social:msg:x') = 1, 'aviso social fica');
  perform teste.ok((select not searchable from public.profiles where name = 'Chefe' order by created_at desc limit 1), 'administrador fora da busca');
  update public.profiles set searchable = true where name = 'Chefe';
end;
$$;

-- <<virada.sql>>

do $$
begin
  perform teste.ok((select count(*) from public.testimonials where legacy_id is not null) = 0, 'apagado não volta');
  perform teste.ok((select count(*) from public.scraps where legacy_id is not null) = 1, 'rodar de novo não duplica');
  perform teste.ok((select bool_and(searchable) from public.profiles where name = 'Chefe'), 'escolha do administrador fica');
end;
$$;

-- <<limpeza-habitos.sql>>

do $$
declare
  ana uuid := (select id from public.profiles where name = 'Ana' order by created_at desc limit 1);
begin
  perform teste.ok(to_regclass('public.user_data') is null and to_regclass('public.wall_posts') is null, 'dados de hábitos apagados');
  set local role authenticated;
  perform teste.como(ana);
  perform teste.ok(jsonb_array_length(public.my_friends() -> 'friends') = 1, 'amigos continuam depois da limpeza');
  perform teste.ok(jsonb_array_length(public.my_conversations()) = 1, 'conversas continuam depois da limpeza');
  perform teste.ok((public.home_page() -> 'head' ->> 'name') = 'Ana', 'página inicial continua depois da limpeza');
  reset role;
  raise notice 'virada ok';
end;
$$;
rollback;
