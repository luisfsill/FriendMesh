-- Friend Mesh: a virada. Abre a rede e copia o mural antigo. Rode UMA VEZ, logo depois de publicar o app novo e de uma cópia de segurança do banco.
-- Antes: social.sql, perfil.sql, recados.sql, fotos.sql, comunidades.sql e moderacao.sql.
-- Rodar de novo não duplica nada nem traz de volta o que foi apagado.

-- Publicações do mural que já foram copiadas. O que for apagado depois continua na lista e não volta.
create table if not exists public.wall_copied (legacy_id bigint primary key);
alter table public.wall_copied enable row level security;

do $$
declare
  first_time boolean := not (select network_open from public.app_settings);
  scraps_n int := 0;
  testimonials_n int := 0;
begin
  -- Banco novo não tem mural para copiar.
  if to_regclass('public.wall_posts') is not null then
    -- Depoimento de amigo entra aceito. Publicação própria vira recado na página da própria pessoa, só para amigos.
    with moved as (
      insert into public.testimonials (owner, author, body, image_url, status, created_at, legacy_id)
      select w.owner, w.author, w.body, w.image_url, 'accepted', w.created_at, w.id from public.wall_posts w
      where w.author <> w.owner and not exists (select 1 from public.wall_copied c where c.legacy_id = w.id)
      on conflict (legacy_id) do nothing returning 1
    )
    select count(*) into testimonials_n from moved;
    with moved as (
      insert into public.scraps (owner, author, body, image_url, friends_only, created_at, legacy_id)
      select w.owner, w.author, w.body, w.image_url, true, w.created_at, w.id from public.wall_posts w
      where w.author = w.owner and not exists (select 1 from public.wall_copied c where c.legacy_id = w.id)
      on conflict (legacy_id) do nothing returning 1
    )
    select count(*) into scraps_n from moved;
    insert into public.wall_copied (legacy_id) select id from public.wall_posts on conflict do nothing;
  end if;

  -- Lembretes antigos, agendados até 60 dias à frente: só os avisos sociais continuam na fila.
  if to_regclass('public.push_queue') is not null then
    execute 'delete from public.push_queue where id not like ''social:%''';
  end if;

  -- Administradores eram invisíveis. Seguem fora da busca até cada um ligar "Aparecer na busca".
  if first_time then
    update public.profiles set searchable = false where role = 'admin';
  end if;

  update public.app_settings set network_open = true;
  raise notice 'virada: % depoimentos e % recados copiados', testimonials_n, scraps_n;
end;
$$;
