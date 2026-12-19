# Arquitetura

## Visão geral

```
src/app  ->  src/components  ->  src/state  ->  src/services  ->  Supabase
                     \______________ src/domain (puro) ______________/
```

- `src/domain`: tipos, leitura do JSON do servidor e regras puras, com teste. Não importa nenhuma outra camada.
- `src/services`: chamadas ao Supabase, AsyncStorage, sons e push. Não importa UI nem `state`.
- `src/state`: hooks de dados e sessão.
- `src/components`: apresentação. Pode usar `state`, nunca `services` nem `app`.
- `src/app`: telas do Expo Router.

O ESLint confere essas fronteiras ([quality.md](quality.md)).

## O servidor decide

Toda regra vive em funções Postgres `security definer` com `search_path` vazio. As tabelas têm RLS ligada; as novas não têm política de leitura, então só as funções leem e escrevem. O app nunca calcula permissão: ele mostra o que a função devolveu.

- **Uma função por página.** `home_page`, `profile_page`, `scraps_of`, `community_page` e as demais devolvem um JSON pronto. O leitor correspondente em `src/domain/pages.ts` (ou `community.ts`, `photos.ts`) valida o formato.
- **Uma regra de visibilidade.** `visible_to(target, viewer)` junta bloqueio, suspensão, idade, busca e amizade. O que alguém escreveu na página de outra pessoa passa por `post_ok(author, owner, viewer)`, que esconde de todos quando há bloqueio entre autor e dono. Essas funções são em `plpgsql` de propósito: rodam centenas de vezes por página, e o plano fica guardado.
- **Erros.** Mensagens em português com `errcode = '42501'`. `serviceError` as mostra como estão; qualquer outro erro vira um texto genérico.
- **Entrada.** `require_access()` e `require_member()` abrem as funções: conferem sessão, acesso, suspensão e idade. Nas funções que o app antigo também usa, a idade só passa a valer depois de `virada.sql` (`app_settings.network_open`).

### Arquivos do banco

| Arquivo | O que tem |
|---|---|
| `schema.sql` | Exclusão da própria conta |
| `admin.sql` | Perfis, convites e funções do painel (as tabelas de planos ficaram sem uso) |
| `social.sql` | `@`, amizades, bloqueios, visibilidade, idade e suspensão |
| `chat.sql` | Mensagens, visto, "digitando" e status |
| `push.sql` | Fila de avisos e agendador |
| `selos.sql` | Selos: metas, progresso, resgate e mostrar ou ocultar (`person_head` traz os que aparecem) |
| `perfil.sql` | Perfil, privacidade, fãs, avaliações, visitas, grupos, paqueras e início |
| `recados.sql` | Recados e depoimentos |
| `fotos.sql` | Álbuns, fotos, marcações, comentários e vídeos |
| `comunidades.sql` | Comunidades, fórum, enquetes e eventos |
| `moderacao.sql` | Busca, denúncias e ferramentas da equipe |
| `feed.sql` | Posts do feed do Início (o feed em si sai de `home_page`, em `perfil.sql`) |
| `convites.sql` | Convite obrigatório para criar conta, links dos membros e amizade automática |
| `virada.sql` | Liga `network_open` e copia o mural antigo |
| `limpeza-habitos.sql` | Apaga os dados do app de hábitos. Irreversível |
| `wall.sql`, `legado-habitos.sql` | Só documentam o que existe no banco antigo |

A ordem de aplicação está em [`scripts/banco-local.mjs`](../scripts/banco-local.mjs). `social.sql` precisa vir antes de `chat.sql`, e `perfil.sql` antes de recados, fotos e comunidades.

### Anonimato e votos

- Mensagem anônima: o autor não sai em nenhuma resposta. O moderador expulsa com `kick_author` sem saber quem é. Só a equipe vê o autor, ao abrir uma denúncia.
- Expulsão a partir de mensagem anônima fica disfarçada (`community_members.mask`): listas e contagens não mudam, e a resposta é a mesma quando o autor é o dono ou um moderador.
- Avaliações: o perfil recebe apenas a média, a partir de 3 votos por item. Quem votou não sai por nenhuma função.
- Paqueras: o aviso só nasce quando as duas pessoas se marcam.

### Arquivos enviados

Buckets públicos `avatars`, `wall` (fotos de recados) e `photos`, em `<id da conta>/<nome aleatório>.jpg`. Cada conta só grava, lista e apaga a própria pasta. Quem tem o link direto abre a foto, mesmo em álbum só de amigos; a política de privacidade avisa. Excluir a conta apaga os arquivos antes das linhas.

**Rosto na miniatura.** Ao enviar foto para um álbum pela web, `src/services/faces.web.ts` procura rostos no próprio aparelho; a foto não vai para nenhum serviço e nada do rosto é guardado. `focusOn` (`src/domain/focus.ts`) escolhe o corte 4:3, que viaja no nome do arquivo (`..._50x12.jpg`), por isso toda lista que tem o endereço sabe enquadrar sem mudar o banco. Foto antiga, sem rosto ou enviada pelos apps mostra a parte de cima. O reconhecimento usa `@vladmandic/face-api` 1.7.15 (MIT), copiado em `public/rosto` e carregado só no envio; para atualizar, troque os arquivos dessa pasta pelos do pacote do npm (`dist/face-api.js` e `model/tiny_face_detector_model*`).

## App

- **Rotas.** `useHome` (`src/app/_layout.tsx`) decide onde a pessoa pode estar: `/auth` sem sessão, `/boas-vindas` (data de nascimento, `@`, conta suspensa ou menor de 18), `/renovar` sem acesso e o resto com tudo em ordem. `legal/*` abre sempre.
- **Dados de página.** `useRemote(key, load)` lê ao abrir e ao voltar para a tela, guarda a última resposta em memória e ignora respostas atrasadas. `useAction` trava a ação enquanto roda e guarda o erro. Trocar de conta limpa a memória.
- **Casca.** `Page` e `AppFrame` desenham a barra do topo, as colunas e o rodapé e, no celular, o menu de baixo (`BottomBar`); o menu da conta é a rota `/menu`, que só existe no celular. `useLayout` escolhe celular (até 639 px), tablet (até 959 px) ou computador.
- **Texto com formatação.** `src/domain/rich-text.ts` lê uma marcação simples (`[b]`, `[i]`, `[u]`, `[cor=...]`, `[link=...]`) e devolve uma lista de trechos. Nada vira HTML, e link só aceita `http` e `https`.
- **Mensagens.** Realtime nas tabelas `messages` e `chat_reads`; "digitando" e presença vão por um canal privado do par.

## Web

- **Entrada e cadastro em HTML.** `public/index.html` já traz a tela de login e o aviso de cadastro (sem link de convite não há formulário) prontos, por isso abrem rápido. `scripts/pos-build.mjs` faz o app carregar só no primeiro toque, tecla ou foco. Quando a tela do app monta, ela lê o que foi digitado (`src/services/entry-html.ts`), assume o lugar e, se a pessoa já tinha enviado, envia. Com sessão aberta, ou em outro endereço, o app carrega na hora.
- **Convite em HTML.** Com `?convite=`, o app carrega na hora, e o HTML (classe `com-convite`) já mostra o texto e a imagem (`public/tela.webp`) que a tela do app repete (`EntryFrame` com `intro`). Mudou um, mude o outro.
- **Contagem de visitas.** Vercel Web Analytics, só na entrada e no cadastro, só sem conta aberta e só em `friendmeshhub.vercel.app`. O `beforeSend` de `public/index.html` tira o código do convite do endereço. Ao trocar de domínio, troque o endereço ali.
- **Termos e privacidade em HTML.** O mesmo script lê `src/domain/legal.ts` e gera `dist/legal/*/index.html`, sem o app. Dentro do app, as rotas `legal/*` mostram o mesmo texto. A Vercel serve o arquivo pronto antes de aplicar o rewrite para `index.html`.
- **Todas as telas no arquivo principal.** O Expo SDK 58 separa cada tela em um arquivo baixado só no clique; se a rede falha nessa hora, a página fica vazia. Por isso `app.json` usa `asyncRoutes: false`, e `scripts/pos-build.mjs` para o build se sobrar tela separada. Se uma tela quebra ao desenhar, o `ErrorBoundary` de `src/app/_layout.tsx` mostra uma mensagem com "Voltar ao início".
- **Service worker** (`public/sw.js`): arquivos com hash no nome vêm do cache; páginas vêm da rede, com cópia de reserva depois de 3 s. Também mostra os avisos e abre o endereço ao tocar.
- **Ícones de interface.** `assets/fonts/icons.ttf` é um recorte dos Material Symbols. Ícone novo: `node scripts/build-icon-font.mjs` (precisa de `pip install fonttools`). O teste `icon-glyphs.test.ts` acusa quando falta.
- **Avisos.** Web Push: o banco grava em `push_queue` e a função `push-send` entrega. Pedido de amizade, recado, depoimento, paquera e mensagem geram aviso.

## Convites

- Só entra quem tem convite. A regra mora em `handle_new_user` (`supabase/convites.sql`), o gatilho que cria o perfil: quando a conta chega pelo Auth (`session_user = 'supabase_auth_admin'`), sem convite válido a conta não nasce. SQL direto no banco (cópias, testes) não passa por ali.
- O convite vem no cadastro em `raw_user_meta_data.invite`. Cada conta tem um link só, sem validade, que `my_invite()` cria na primeira vez. No total, 3 pessoas entram pelos convites de uma conta (`invite_uses()`, contadas em `invited_count`, que soma também links antigos); sem vaga, `my_invite()` não devolve link. `claim_invite` trava o convite e a conta de quem convidou, então cadastros ao mesmo tempo não passam do limite. Convite de quem foi suspenso deixa de valer.
- Quem entrou por convite de um membro já vira amigo dele. Se a amizade falhar, a conta nasce sem ela.
- A equipe (administradores, `unlimited_inviter`) convida sem limite pelo próprio link. Para criar usuário pelo painel, `admin-users` pede um convite de uso único a `staff_invite()`, que só a chave de serviço chama. Os dados de exemplo fazem o mesmo.
- Os convites de licença antigos (sem `created_by`) continuam valendo até vencer.

## Feed

- O feed do Início (`home_page`, campo `updates`) junta os posts de `posts` (`feed.sql`) e as atualizações de `updates` da rede toda, até 40, mais novos primeiro.
- Só entra o que a pessoa já veria: autor visível e sem bloqueio, foto de álbum só para amigos só para amigos e, na amizade nova, uma linha por par. Quem desliga "Mostrar minhas atualizações no feed" para de gerar atualizações e apaga as que tinha.
- Posts seguem as regras do scrap (1024 caracteres visíveis, foto da pasta `wall`, 10 por hora). Apaga quem escreveu ou a equipe; dá para denunciar (`post`).

## Selos

- O catálogo e as metas de cada nível ficam em `badge_list()` e `badge_goals()` (`supabase/selos.sql`); `src/domain/badges.ts` repete nomes e metas (há teste que compara). `badge_progress` conta cada requisito na hora, e `claim_badge` só grava o nível que a pessoa já alcançou.
- O que foi resgatado fica em `badges` (sem leitura direta). `person_head` devolve os selos à mostra; o Fundador (chave `staff`) vem de `profiles.role = 'admin'` e aparece sempre.
- Selo novo: uma entrada em `badge_list`, `badge_goals` e `badge_progress`, outra em `BADGES` e um desenho em `src/components/badge.tsx`.

## Acesso

- O Friend Mesh é gratuito. `AccessProvider` (`src/state/access.tsx`) lê o próprio perfil ao abrir e ao voltar ao primeiro plano, e guarda uma cópia local. Sem cópia e sem rede, mostra "Sem conexão".
- No servidor, `has_access()` continua existindo, sempre verdadeiro porque `app_settings.free_access` está ligado. Não há tela para desligar.
- Edge Functions em Deno: `admin-users` (criar usuário, trocar e-mail, gerar senha) e `push-send`. A chave `service_role` só existe no Supabase.
- Os pagamentos saíram do código em 17/12/2026. O banco de produção ainda guarda as tabelas `payments`, `billing_info`, `app_config` e `plans`, sem uso. As funções `pix-checkout` e `pagbank-webhook` foram apagadas da produção no mesmo dia.

## Notas de plataforma

- Filho de `<Link asChild>` só aceita estilo achatado (`StyleSheet.flatten`), nunca lista ou função.
- `TextField` dentro de coluna não pode ter `flexBasis`: ele vira altura.
- Rotas tipadas: `.expo/types` nasce quando o servidor de desenvolvimento sobe. Num clone novo, rode `npm run dev` uma vez antes de `npm run typecheck`.
