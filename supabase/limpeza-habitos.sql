-- Habitus: APAGA PARA SEMPRE os dados do antigo app de hábitos e o mural já copiado. NÃO TEM VOLTA.
-- Rode só depois da virada, com uma cópia de segurança do banco em mãos e quando ninguém mais usar a versão antiga do app.
-- O que some: histórico de dicas, água, lembretes, frases de gratidão, XP, medalhas, ranking e as publicações do mural antigo
-- (que já viraram recados e depoimentos em virada.sql).

begin;

do $$
begin
  if not (select network_open from public.app_settings) then
    raise exception 'Rode virada.sql antes: o mural ainda não foi copiado.';
  end if;
  if to_regclass('public.wall_posts') is not null
    and exists (select 1 from public.wall_posts w where not exists (select 1 from public.wall_copied c where c.legacy_id = w.id)) then
    raise exception 'Há publicações do mural sem cópia. Rode virada.sql de novo.';
  end if;
end;
$$;

drop table if exists public.user_data, public.public_stats, public.ranking_tricks, public.ranking_water, public.ranking_days,
  public.ranking_settings, public.wall_posts cascade;
drop function if exists public.global_ranking(date), public.week_xp(uuid, date), public.ranking_ingest_row(), public.ranking_ingest(uuid, jsonb),
  public.week_xp_of(jsonb, jsonb, smallint[], date, date, jsonb), public.tricks_done_of(jsonb), public.day_of(text);
drop function if exists public.post_on_wall(uuid, text, text), public.delete_wall_post(bigint), public.edit_wall_post(bigint, text),
  public.wall_of(uuid), public.wall_feed();

commit;
