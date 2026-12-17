# Qualidade

## Comandos

| Comando | O que prova |
|---|---|
| `npm run lint` | Preset `eslint-config-expo` (React, hooks, React Compiler), `typescript-eslint` strict, quality gates e fronteiras de camada |
| `npm run lint:typed` | Regras com tipos: promessas soltas, `no-unsafe-*`, `await-thenable` |
| `npm run lint:rules` | As regras `quality/*` testam a si mesmas |
| `npm run typecheck` | `tsc --noEmit` em modo strict |
| `npm test` | Jest, com fuso fixo `America/New_York` |
| `npm run check` | Todos os anteriores, em sequência |
| `npm run banco:testes` | Regras, privacidade e virada, direto no Postgres local |
| `npx expo-doctor` | Configuração e versões compatíveis com o SDK |

## Regras de base

- TypeScript strict. Até **350 linhas** por arquivo (`quality/max-lines`).
- `console` só em `src/services/log.ts`. Nunca registre texto escrito pelo usuário.
- AsyncStorage só em `src/services/storage.ts`.
- Fronteiras de camada por `import-x/no-restricted-paths` ([architecture.md](architecture.md)).
- Orçamentos de complexidade (`complexity` 12, `max-statements` 20, `max-params` 4) saem como aviso, não como erro.

## Estratégia de testes

- **Servidor:** permissão, privacidade e migração têm teste em `supabase/tests/`. É onde mora o risco: escreva primeiro o caso de quem **não** pode ver.
- **Domínio:** regras puras e leitura do JSON do servidor, em `src/domain/__tests__`, sem mocks.
- **Telas:** conferidas no navegador com os dados de exemplo, em 360, 768 e 1280 px. Não há suíte automática de ponta a ponta.
- **Páginas públicas** (`/`, `/auth/criar`, `/legal/terms`, `/legal/privacy`): Lighthouse no build de produção, em celular e computador. A meta é 100 nas quatro categorias. Última medição, em 17/12/2026, na máquina local: 100 em todas.

## Medir as páginas públicas

```bash
npm run build:web
npx serve dist -l 4173
npx lighthouse http://localhost:4173/auth/criar --view
npx lighthouse http://localhost:4173/auth/criar --preset=desktop --view
```

## Revisão

Escolha o escopo pelo risco do diff. Mudança em `supabase/*.sql` pede teste novo e revisão de quem pode ler o quê. Revisores trabalham somente leitura e reportam achados com um cenário concreto de falha.

## Segurança

O prompt reutilizável está em [prompts/security-review.md](prompts/security-review.md). Guarde o relatório fora do repositório. Os pontos de atenção são:

- função `security definer` sem `revoke` de `public` e `anon`, ou sem conferir quem chama;
- vazamento por contagem, ordem, aviso ou mensagem de erro (pessoa bloqueada, autor anônimo, voto, paquera);
- texto de outra pessoa virando link ou HTML;
- arquivo de foto que sobra depois de apagar a linha.
