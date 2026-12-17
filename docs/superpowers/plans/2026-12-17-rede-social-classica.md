# Habitus como rede social clássica: plano de construção

> O nome mudou para **Kutuko** em 17/12/2026.

> **Para agentes:** executar com superpowers:executing-plans, tarefa por tarefa. Os passos usam caixas (`- [x]`).

**Objetivo:** trocar o app de hábitos por uma rede social com as dinâmicas e o visual do Orkut de 2007 a 2009, mantendo contas, amizades e conversas.

**Arquitetura:** toda regra vive em funções `security definer` no Postgres, uma função por página, que devolve um JSON pronto. O app tem `domain` (tipos, leitura do JSON, regras puras), `services` (chamadas), `state` (hooks) e `components` (apresentação). Uma casca única (barra azul e colunas) envolve todas as telas.

**Tecnologia:** Expo SDK 58, React Native 0.88 e react-native-web, Expo Router, Supabase (Postgres, Auth, Storage, Realtime), Jest, Supabase local em Docker.

**Desenho:** [2026-12-17-rede-social-classica-design.md](../specs/2026-12-17-rede-social-classica-design.md)

## Regras gerais

- A palavra "Orkut" não aparece em `src/`, `public/`, `assets/` nem em metadados.
- Interface em português do Brasil. Arquivos de até 350 linhas. `console` só em `src/services/log.ts`.
- `src/domain` é puro. `src/components` não importa `services` nem `app`. `src/services` não importa UI nem `state`.
- Nada de produção: `.env.development.local` aponta para `http://127.0.0.1:54321`.
- SQL que pode rodar de novo, sem leitura direta de tabela, mensagens em português com `errcode = '42501'`.
- Sem commit: o usuário ainda não pediu.

**Situação em 17/12/2026:** tudo construído e testado na web, com o banco local. Falta publicar (seção "A virada" de `docs/supabase-setup.md`) e testar o app nativo.

## Pontos de atenção na revisão

1. Recado com marcação quebrada (`[b]` sem fechar, `[link=javascript:...]`): aparece como texto, sem link perigoso. Teste em `src/domain/__tests__/rich-text.test.ts`.
2. Duas pessoas abrindo a mesma ação ao mesmo tempo (aceitar depoimento já recusado, votar em enquete encerrada): mensagem clara, sem erro cru. Testes em `supabase/tests/recados.sql` e `supabase/tests/comunidades.sql`.
3. Pessoa bloqueada tentando ler ou escrever por endereço direto: "Perfil não encontrado." Teste em `supabase/tests/perfil.sql`.
4. Rodar a virada duas vezes, com recado apagado no meio: o apagado não volta. Teste em `supabase/tests/virada.sql`.
5. Aniversário em 29 de fevereiro e idade no dia do aniversário. Teste em `src/domain/__tests__/person.test.ts`.

## Tarefas

### 1. Banco local e perfil

**Arquivos:** `supabase/config.toml`, `supabase/perfil.sql`, `supabase/tests/perfil.sql`, `scripts/banco-local.mjs`, `.env.development.local`.

**Produz:** `visible_to(target, viewer)`, `hidden_account(uid)`, `person(viewer, target)`, `require_member()`, `add_update(actor, kind, data)` (internas); `profile_page(uid)`, `my_details()`, `save_my_details(new_details, new_visibility)`, `save_my_privacy(read_scraps, write_scraps, visits, updates)`, `set_my_birth_date(d)`, `set_fan(uid, on_fan)`, `rate_friend(uid, t, c, s)`, `fans_of(uid)`, `friends_of(uid)`, `set_crush(uid, on_crush)`, `my_crushes()`, `set_friend_groups(uid, groups)`, `my_friend_groups()`, `home_page()`.

- [x] Subir o Supabase local e aplicar os SQL atuais na ordem
- [x] Escrever o teste SQL: visita, fã, voto, bloqueio, conta sem data, menor de 18
- [x] Escrever `perfil.sql` e rodar até sair `perfil ok`

### 2. Recados e depoimentos

**Arquivos:** `supabase/recados.sql`, `supabase/tests/recados.sql`.

**Produz:** `scraps_of(uid, page, per)`, `post_scrap(target, scrap_body, scrap_image)`, `delete_scraps(ids)`, `testimonials_of(uid)`, `write_testimonial(target, words)`, `edit_testimonial(tid, words)`, `answer_testimonial(tid, accept)`, `delete_testimonial(tid)`.

- [x] Teste: recado de não amigo, privacidade "só amigos", pendente invisível, aceitar, recusar, editar volta a pendente
- [x] Implementar e rodar até `recados ok`

### 3. Comunidades

**Arquivos:** `supabase/comunidades.sql`, `supabase/tests/comunidades.sql`.

**Produz:** `communities_of(uid)`, `browse_communities(cat, q, page)`, `community_page(cid)`, `save_community(cid, data)`, `delete_community(cid)`, `join_community(cid)`, `leave_community(cid)`, `community_members(cid, page)`, `manage_member(cid, uid, act)`, `topics_of(cid, page)`, `topic_page(tid, page)`, `create_topic(cid, t_title, t_body, anon)`, `reply_topic(tid, r_body, anon)`, `manage_topic(tid, act)`, `delete_reply(rid)`, `kick_author(kind, ref)`, `polls_of(cid)`, `create_poll(cid, q, opts, closes)`, `vote_poll(pid, opt)`, `delete_poll(pid)`, `events_of(cid)`, `create_event(cid, e_title, e_at, e_place, e_body)`, `delete_event(eid)`, `set_related(cid, ids)`.

- [x] Teste: moderada exige aprovação, não membro não escreve, anônimo não vaza, voto muda, sucessão do dono
- [x] Implementar e rodar até `comunidades ok`

### 4. Fotos, vídeos, busca, denúncias e virada

**Arquivos:** `supabase/fotos.sql`, `supabase/moderacao.sql`, `supabase/virada.sql`, `supabase/limpeza-habitos.sql` e testes.

**Produz:** `albums_of(uid)`, `save_album(aid, a_title, only_friends)`, `delete_album(aid)`, `album_page(aid)`, `add_photo(aid, p_url, p_caption)`, `edit_photo(pid, p_caption)`, `delete_photo(pid)`, `photo_page(pid)`, `comment_photo(pid, words)`, `delete_photo_comment(cid)`, `tag_photo(pid, uid, on_tag)`, `photos_with(uid)`, `videos_of(uid)`, `add_video(yt, v_title)`, `delete_video(vid)`, `search_all(q)`, `report_abuse(kind, ref, reason)`, `admin_reports(st)`, `admin_handle_report(rid, act)`, `admin_suspend(uid, on_suspend)`, `admin_fix_birth(uid, d)`.

- [x] Teste: álbum só de amigos, limite de fotos, denúncia anônima, suspensão, virada duas vezes
- [x] Implementar e rodar até `ok` em todos

### 5. Casca e remoção dos hábitos

**Arquivos:** `src/theme/index.ts`, `src/app/_layout.tsx`, `src/app/(rede)/_layout.tsx`, `src/components/{page,card,top-bar,text-link,logo,pix-icon,grid,rows,pager,crumbs,small-button}.tsx`; componentes mantidos redesenhados com a mesma interface.

**Produz:** `Page({ left, right, children })`, `Card({ main, title, count, more, children })`, `TextLink({ href, children })`, `useWide()`, `useRemote(load, deps)`.

- [x] Remover telas, domínio, serviços, sons e dependências de hábitos
- [x] Tema e casca; entrada, código, senha, data de nascimento e @ no visual novo
- [x] Amigos e mensagens na casca nova
- [x] `npm run check` verde

### 6. Páginas da pessoa

**Arquivos:** `src/domain/{person,profile-fields,rich-text,scraps,luck,home}.ts` com testes; telas `index`, `perfil/[id]`, `perfil/editar`, `recados/[id]`, `depoimentos/[id]`, `amigos/*`, `paqueras`.

- [x] Testes de domínio primeiro: idade, aniversário, marcação, sorte por dia e pessoa, paginação
- [x] Telas conferidas no navegador com dados do banco local

### 7. Comunidades, fotos, vídeos e busca

**Arquivos:** `src/domain/{community,photos}.ts` com testes; telas `comunidades/*`, `comunidade/*`, `topico/[id]`, `fotos/*`, `foto/[id]`, `videos/[id]`, `busca`.

- [x] Testes de domínio e telas conferidas

### 8. Fechamento

**Arquivos:** `src/domain/legal.ts`, `src/app/(rede)/admin/reports.tsx`, `public/*`, `assets/images/*`, `supabase/email/*`, documentos.

- [x] Denúncias no painel, termos, política, e-mails e ícones
- [x] Página de entrada com HTML pronto
- [x] Roteiro de três contas, telas em 360, 768 e 1280 px, Lighthouse
- [x] Documentos e memória de design atualizados
