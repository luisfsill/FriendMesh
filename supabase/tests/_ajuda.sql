-- Ajuda dos testes SQL. scripts/banco-local.mjs junta este arquivo antes de cada teste; tudo é desfeito no fim (rollback).
begin;
set local client_min_messages = notice;
update public.app_settings set network_open = true;
-- O que já existe no banco local não entra nas contagens (volta no rollback).
delete from public.reports;

create schema teste;
grant usage on schema teste to authenticated;

-- Conta maior de idade, com @ e acesso liberado.
create function teste.conta(nome text, nascimento date default '1990-03-21') returns uuid language plpgsql security definer as $$
declare u uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u || '@example.invalid', jsonb_build_object('name', nome), now(), now());
  update public.profiles set unlimited = true, birth_date = nascimento, username = 't_' || left(replace(u::text, '-', ''), 14) where id = u;
  return u;
end;
$$;

-- Daqui em diante, age como esta conta.
create function teste.como(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated')::text, true);
end;
$$;

create function teste.amigos(a uuid, b uuid) returns void language plpgsql security definer as $$
begin
  insert into public.friendships (requester, addressee) values (a, b);
  update public.friendships set status = 'accepted' where requester = a and addressee = b;
end;
$$;

create function teste.ok(certo boolean, caso text) returns void language plpgsql as $$
begin
  if certo is not true then
    raise exception 'FALHOU: %', caso;
  end if;
end;
$$;

-- O comando precisa falhar com a mensagem (ou parte dela).
create function teste.falha(comando text, mensagem text) returns void language plpgsql as $$
declare deu_certo boolean := false;
begin
  begin
    execute comando;
    deu_certo := true;
  exception when others then
    if position(mensagem in sqlerrm) = 0 then
      raise exception 'FALHOU: "%" devolveu "%", esperado "%"', comando, sqlerrm, mensagem;
    end if;
  end;
  if deu_certo then
    raise exception 'FALHOU: "%" passou, esperado "%"', comando, mensagem;
  end if;
end;
$$;
