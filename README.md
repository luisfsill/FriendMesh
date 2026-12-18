# Friend Mesh

> Chamava-se Habitus e, depois, Kutuko e Linko. O site fica em `friendmeshhub.vercel.app` (antes `habitushub.vercel.app` e `linkohub.vercel.app`, desativados). O repositório e os nomes internos (`habitus:*` no armazenamento, `habitus-push` no agendador, o contêiner local) continuam com o nome antigo de propósito: trocá-los quebraria o que já está instalado.

Rede social no estilo das de 2007 a 2009: recados na página dos amigos, depoimentos com aprovação, fãs, confiável/legal/sexy, visitantes recentes, sorte de hoje, álbuns de fotos e comunidades com fórum, enquetes e eventos. Funciona no navegador do computador, do tablet e do celular, e pode ser instalada como app.

O código é um só, em Expo (web, Android e iOS). Contas, dados e regras ficam no Supabase.

## Requisitos

- Node.js 24 LTS e npm
- Docker Desktop, para o banco local

## Rodar na sua máquina

Nada aqui toca na produção: `.env.development.local` aponta para o Supabase local.

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Suba o Supabase local (a primeira vez baixa as imagens):

   ```bash
   npx supabase start
   ```

3. Crie `.env.development.local` na raiz, com a chave `PUBLISHABLE_KEY` que o comando acima mostra:

   ```
   EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

4. Monte o banco e coloque pessoas, recados, comunidades e fotos de exemplo:

   ```bash
   npm run banco
   npm run banco:exemplo
   ```

5. Abra o app em http://localhost:8081:

   ```bash
   npm run dev
   ```

As contas de exemplo (`marina@exemplo.local`, `bia@exemplo.local`, `equipe@exemplo.local`...) e a senha delas estão em [`scripts/dados-de-exemplo.mjs`](scripts/dados-de-exemplo.mjs). Os e-mails com código de 6 dígitos caem em http://127.0.0.1:54324.

## Comandos

| Comando | Para quê |
|---|---|
| `npm run dev` | App no navegador |
| `npm start` | Expo, para abrir em emulador ou aparelho |
| `npm run banco` | Aplica os arquivos de `supabase/` no banco local, na ordem certa |
| `npm run banco:testes` | Testes SQL (regras, privacidade, virada) |
| `npm run banco:exemplo` | Dados de exemplo |
| `npm run check` | Lint, tipos e Jest |
| `npm run build:web` | Gera `dist/`, o site pronto para publicar |

## Publicar

A Vercel usa `npm run build:web` e a pasta `dist` (já definidos em [`vercel.json`](vercel.json)). As variáveis de ambiente e a ordem dos arquivos do banco estão em [docs/supabase-setup.md](docs/supabase-setup.md). Para trocar o app de hábitos, que está no ar, por este, siga a seção **A virada** desse documento.

Antes de divulgar, preencha `LEGAL_OWNER` e `LEGAL_CONTACT` em [`src/domain/legal.ts`](src/domain/legal.ts) e leia o item **Idade** em [PRODUCT.md](PRODUCT.md).

## Instalar como app

- **Computador, Android:** o navegador oferece a instalação, e Configurações mostra o botão.
- **iPhone e iPad:** Compartilhar, depois "Adicionar à Tela de Início". A Apple só libera avisos para o app instalado (iOS 16.4 ou mais novo).

Instalar é opcional. O site inteiro funciona no navegador.

## Android e iOS nativos

O projeto gera `android/` e `ios/` sob demanda (CNG): nunca edite essas pastas à mão.

```bash
npx expo run:android
```

As versões nativas ainda não foram testadas depois da mudança para rede social.

## Estrutura

```
src/app         telas (Expo Router): auth, boas-vindas, legal e (rede)/*
src/components  componentes visuais
src/domain      regras puras e testadas
src/services    chamadas ao Supabase, armazenamento local, sons e push
src/state       hooks de dados e sessão
src/theme       cores, letras e pontos de quebra
supabase        banco (SQL), testes do banco, e-mails e Edge Functions
scripts         banco local, dados de exemplo, ícones e pós-build
```

Mais detalhes em [PRODUCT.md](PRODUCT.md), [docs/architecture.md](docs/architecture.md), [docs/design.md](docs/design.md) e [docs/quality.md](docs/quality.md).
