# Setup e evidências

## Origem

- Projeto criado em 24/10/2026 com `create-expo-app` (Expo SDK 58), como app de hábitos. Em 17/12/2026 virou rede social, na branch `rede-social-classica`.
- Toolkit: `soumatheusgomes/vibe-coding-toolkit`, revisão `790a895304e0c08b70a5b215c9d334f1c86b816c`. Dele vêm as regras `eslint-rules/*.cjs`, a estrutura de `docs/` e o prompt de revisão de segurança.
- Skills do projeto em `.agents/skills` e `.claude/skills` (fora do git).

## Ambiente local

| Peça | Onde | Observação |
|---|---|---|
| App na web | http://localhost:8081 | `npm run dev` |
| Supabase (API) | http://127.0.0.1:54321 | `npm run banco` |
| Postgres | porta 54322 | contêiner `supabase_db_habitus` |
| E-mails | http://127.0.0.1:54324 | os códigos de 6 dígitos chegam aqui |
| Android SDK, JDK 17, AVD `habitus` | `D:\Android` | desligue o emulador antes de gerar um build: falta memória |

`supabase/config.jsonc` descreve o ambiente local. O banco é montado pelos arquivos `.sql`, não por migrations.

O `pg_cron` e o `pg_net` não entram no banco local: `scripts/banco-local.mjs` corta de `push.sql` o agendamento, que chamaria a produção.

## Pendências

1. Testar em aparelhos Android e iOS nativos. Depois da mudança para rede social, só a web foi testada.
2. O identificador das lojas passou a ser `br.com.friendmesh.app`. Confirme o domínio antes da primeira publicação: depois ele não muda.
3. Os itens de **Antes de divulgar** em [PRODUCT.md](../PRODUCT.md).
