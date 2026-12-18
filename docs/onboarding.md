# Começando no código

1. Siga **Rodar na sua máquina** no [README](../README.md).
2. `npm run check` deve terminar sem erros.
3. `npm run banco:testes` deve dizer `ok` em cada arquivo.

## Onde mexer

| Quero mudar... | Arquivo |
|---|---|
| Quem pode ver quem | `visible_to` em `supabase/social.sql` |
| Regras do convite (um link por conta, 3 pessoas, amizade) | `supabase/convites.sql` e `src/domain/invites.ts` |
| Selos (metas, níveis, resgate) | `supabase/selos.sql`, `src/domain/badges.ts` e os desenhos em `src/components/badge.tsx` |
| O que o perfil ou o início mostram | `profile_page` e `home_page` em `supabase/perfil.sql`, e o leitor em `src/domain/pages.ts` |
| Campos do perfil e as partes da tela de edição | `src/domain/profile-fields.ts` (`PROFILE_SECTIONS` e `EDIT_PARTS`) |
| Frases da sorte | `src/domain/luck.ts` |
| Formatação dos recados | `src/domain/rich-text.ts` |
| Termos e privacidade | `src/domain/legal.ts` (mudou o texto, mude `TERMS_VERSION`) |
| Cores, letras e pontos de quebra | `src/theme/index.ts` |
| Tela de login | `public/index.html` e `src/components/entry-frame.tsx` |
| Barra do topo e colunas | `src/components/top-bar.tsx`, `app-frame.tsx`, `page.tsx` |

## Mudar uma regra do servidor

1. Escreva o caso em `supabase/tests/<arquivo>.sql`. As ajudas (`teste.conta`, `teste.como`, `teste.amigos`) ficam em `_ajuda.sql`, e cada teste desfaz tudo no fim.
2. Mude o arquivo em `supabase/`. Todos podem rodar de novo sem problema, menos `limpeza-habitos.sql`.
3. `node scripts/banco-local.mjs perfil` aplica só aquele arquivo no banco local.
4. `npm run banco:testes`.

Função nova precisa de `security definer`, `set search_path = ''`, `revoke ... from public, anon` e, se for para o app, `grant execute ... to authenticated`.

## Armadilhas conhecidas

- Não nomeie componentes com nomes de globais (`Symbol`, `Map`): o React Compiler gera `Symbol.for(...)` e quebra em tempo de execução.
- TypeScript 6 usa `types: []` por padrão; os globais do Jest vêm de `"types": ["jest"]` no `tsconfig.json`.
- Em shared values do Reanimated use `.get()` e `.set()`: o lint do React Compiler reprova `.value =`.
- Depois de `npm uninstall`, reinicie o servidor de desenvolvimento.
- No Windows, o build nativo precisa do CMake 3.31 ou mais novo do SDK, por causa de caminhos com mais de 260 caracteres.
