# Friend Mesh

Rede social no estilo das de 2007 a 2009: recados, depoimentos, fãs, álbuns e comunidades. Um código só para web (instalável), Android e iOS. Conta obrigatória (e-mail e senha, maiores de 18). Todas as regras ficam em funções Postgres no Supabase. Interface 100% em português do Brasil.

## Produto e stack

- Expo SDK 58 + React Native 0.88 + TypeScript (strict) + Expo Router (`src/app`).
- Supabase (Postgres, Auth, Storage, Realtime, Edge Functions), AsyncStorage, Reanimated 4, `react-native-svg`, `expo-image`, `expo-audio`, Web Push.
- Detalhes: [PRODUCT.md](PRODUCT.md), [docs/architecture.md](docs/architecture.md), [docs/design.md](docs/design.md).

## Comandos canônicos

```bash
npm start              # expo start (Expo Go / dev build)
npm run dev            # app no navegador / PWA (http://localhost:8081)
npm run lint           # ESLint rápido (preset Expo + quality gates)
npm run lint:typed     # ESLint com informação de tipos
npm run lint:rules     # self-check das regras quality/*
npm run typecheck      # tsc --noEmit
npm test               # Jest (jest-expo), fuso fixo America/New_York
npm run check          # tudo acima em sequência
npm run banco          # sobe o Supabase local (Docker) e aplica supabase/*.sql
npm run banco:testes   # testes SQL: regras, privacidade e virada
npm run banco:exemplo  # pessoas, recados e comunidades de exemplo
npm run build:web      # gera dist/, o site de produção
npx expo install <pkg> # SEMPRE use para dependências (versões do SDK)
npx expo-doctor        # diagnóstico de config/dependências
```

Rode `npm run check` antes de declarar qualquer tarefa pronta.

## Acordos de trabalho

- Leia as instruções e o código relevante antes de agir. Separe observação, suposição, decisão e evidência.
- Defina critério de aceite e comando de verificação antes de implementar. Correções trazem reprodução e teste de regressão quando viável.
- Toda regra de permissão e privacidade vive no servidor (`supabase/*.sql`), com teste em `supabase/tests`. Regra de apresentação vive em `src/domain` como função pura com teste. Mudou a regra, mudou o teste.
- Nunca aponte o desenvolvimento para a produção. `.env.development.local` usa o Supabase local; `.env.local` é a produção.
- O produto se chama **Friend Mesh** (antes Kutuko e Linko). `habitus` só continua em nomes internos (chaves de armazenamento, `habitus-push`, contêiner local): não troque esses, nem use os nomes antigos em texto visível. O site fica em `friendmeshhub.vercel.app` até haver domínio próprio; `habitushub.vercel.app` e `linkohub.vercel.app` foram desativados.
- O nome da rede social que serviu de referência não aparece em `src/`, `public/`, `assets/` nem em metadados. Logo, ícones e frases são próprios.
- Atualize o documento responsável junto com a mudança (comportamento, comandos, configuração).
- Expo muda a cada SDK: consulte `https://docs.expo.dev/versions/v58.0.0/` (ou Context7) antes de usar uma API Expo/RN; não confie em memória.
- Nunca crie ou edite `ios/` e `android/` à mão (CNG). Configure via `app.json` e config plugins.

## Camadas (verificadas pelo ESLint)

- `src/domain` é puro: não importa de `app`, `components`, `services` nem `state`.
- `src/components` é apresentacional: não importa `services` nem `app` (pode usar `state`).
- `src/services` não importa UI nem `state`. AsyncStorage só em `src/services/storage.ts`.
- `console` só em `src/services/log.ts`. Arquivos com no máximo 350 linhas.
- Banco e servidor ficam em `supabase/` (SQL para colar no Supabase e Edge Functions em Deno, fora do lint/tsc do app). Passo a passo: [docs/supabase-setup.md](docs/supabase-setup.md).

## Ferramentas e skills

- Skills do projeto em `.agents/skills` (cópias em `.claude/skills`, instaladas com `--copy` por ser Windows): `vercel-react-native-skills`, `vercel-react-best-practices`, `vercel-composition-patterns`, `writing-guidelines`, `find-skills`. Plugin de projeto: `ui-ux-pro-max`.
- Superpowers para design/planos proporcionais, Ponytail para a menor mudança completa, Caveman para conversa concisa (código, docs e commits em texto normal), Context7 para documentação atual.
- Revisão de segurança reutilizável: [docs/prompts/security-review.md](docs/prompts/security-review.md).

## Delegação e revisão

Delegue só trabalho independente, com escopo e critério de aceite claros; o coordenador confere o diff e roda `npm run check`. Revisores são somente leitura. Política completa em [docs/quality.md](docs/quality.md).

## Git

Não há hooks nem bloqueios de branch. Commit e push só quando o usuário pedir.
