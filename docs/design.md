# Design

## Direção

Rede social de 2007 a 2009: cartões brancos sobre azul-claro, barra azul no topo, linhas listradas, letra pequena e muita informação por tela. As cores saíram de capturas da época; o texto foi escurecido até ter contraste de 4,5:1 (WCAG AA). Só existe o tema claro.

O que não fazer: cartão grande com sombra, pílulas, muito espaço vazio, feed infinito, vidro, animação de entrada. Também não usar nome, logo, ícones ou imagens originais da rede que serviu de referência.

Medidas, esquemas de tela e motivos: [desenho de 17/12/2026](superpowers/specs/2026-12-17-rede-social-classica-design.md).

## Tokens

Tudo em [`src/theme/index.ts`](../src/theme/index.ts).

| Uso | Token | Valor |
|---|---|---|
| Fundo | `background` | `#D8E4F4` |
| Barra do topo | `barTop`, `barDeep` | `#4F7BB6`, `#426DA6` |
| Cartão | `surface` | `#FFFFFF` |
| Linhas listradas | `zebra`, `fill` | `#DEEBF9`, `#ECF6FC` |
| Link | `accentText` | `#1F6296` |
| Botão cheio | `accent` | `#2F62A0` |
| Texto | `label`, `secondaryLabel` | `#333333`, `#5A626C` |
| Marca | `pink`, `pinkText` | `#E6258C`, `#B8136F` |

- **Letra:** Verdana, Tahoma, sans-serif na web; fonte do sistema no nativo. Corpo de 12 px no computador e no tablet, 15 px no celular. Campos com 16 px no celular, senão o iPhone aproxima a página. Na web, emojis saem 40% maiores que a letra, em textos e campos, pela fonte `emoji-grande` de `public/index.html`.
- **Mouse:** todo link e toda ação em texto ou menu ganha sublinhado quando o ponteiro passa. Campos têm ponteiro de texto próprio, escuro com borda branca: o do sistema pode ser branco e sumir.
- **Cartão:** raio 6, e o canto superior direito do cartão principal com raio 40 (`BIG_CORNER`). Sombra de 1 px (`cardShadow`).
- **Toque:** alvo de 44 px no celular (`HIT`), com a área maior que o desenho quando preciso. Ações em texto (apagar, denunciar) têm 36 px.

## Pontos de quebra

| Largura | Estrutura |
|---|---|
| até 639 px | Uma coluna, com o menu principal embaixo (veja "Celular") |
| 640 a 959 px | Menu à esquerda e miolo. Amigos e comunidades descem, lado a lado |
| a partir de 960 px | Três colunas na largura toda da janela. Entrada, conta e textos legais também ocupam a janela toda |

Use `useLayout()` e `useWide()`. Não meça a janela nas telas.

**Celular.** Escolha do dono em 18/12/2026, no lugar do menu que ocupava metade da tela antes do conteúdo:

- **Topo:** uma linha branca com a logo, a lupa (abre `/busca`, onde fica o campo), as mensagens e a minha foto. A foto abre `/menu`, com o menu da conta em duas colunas iguais e "sair da conta" separado no fim.
- **Embaixo:** Início, Scraps, Amigos e Comunidades (`BottomBar`), sempre à vista. Some na conversa e com o teclado aberto. Os ícones são de traço branco (`LineIcon`): os coloridos somem no azul.
- **Pessoa e comunidade:** `PhoneHead`, com foto, nome, a ação principal (`main` no item do menu), "mais" com as outras e as páginas em abas. As minhas páginas sem aba (Início, mensagens, configurações) abrem direto no conteúdo.
- **Números do cabeçalho:** quatro colunas iguais. O das mensagens não aparece: já está no topo.
- **App instalado no iPhone:** o topo respeita `env(safe-area-inset-top)` mais 10 px, porque o iOS 26 desfoca um pouco abaixo do relógio (`src/state/web-safe-area.tsx`).

**Conteúdo e painel.** Tela com uma coisa para ver ou preencher e ações em volta (foto, formulário de comunidade): o conteúdo ocupa o meio e um painel de 272 px, à direita, junta o resto em blocos com título. No tablet os blocos descem lado a lado; no celular, empilhados. A ação que apaga fica sozinha no fim, depois de uma linha.

## Marca

- Logo "Friend Mesh", com F e M maiúsculos, em rosa: na fonte Paytone One (licença SIL Open Font, livre também para uso comercial), escolhida pelo dono entre as gratuitas, convertida em desenho com fontTools: o site não carrega a fonte. O desenho fica em dois lugares, `src/components/logo.tsx` e `public/index.html`. Os textos legais em HTML copiam o do `index.html`.
- Ícone do app, por escolha do dono: o anel de progresso do ícone antigo, em rosa, vazio no meio e sobre branco. O trecho claro do anel faz parte do desenho: é o que o diferencia de um anel rosa inteiro, que era o ícone da rede que serviu de referência. Fonte em `assets/images/icon.svg`; `python scripts/icones.py` gera os PNGs, e `assets/expo.icon` (iOS 26) tem o anel como camada.
- Ícones de 16 px coloridos e próprios: `src/components/pix-icons.ts`.

## Componentes de base

`Page` (título, colunas, carregamento), `Card`, `SideMenu`, `PhoneHead`, `BottomBar`, `Cells` (quadrinhos de 3 por 3), `SmallButton`, `Select` (na web, o `<select>` do navegador), `TextLink`, `SegmentedTabs`, `Pager`, `RichView` e `RichEditor`, `ConfirmDialog`, `ReportDialog`. Antes de criar um componente, veja se um destes resolve.

## Página pública

Entrada, cadastro, termos e privacidade precisam tirar 100 no PageSpeed nas quatro categorias, em celular e computador. Os quatro são HTML pronto, então uma mudança visual deles é feita em dois lugares:

| Página | HTML | App |
|---|---|---|
| Entrada e cadastro | `public/index.html` | `src/components/entry-frame.tsx`, `src/app/auth/index.tsx`, `src/app/auth/criar.tsx` |
| Termos e privacidade | `scripts/pos-build.mjs` (o texto vem de `src/domain/legal.ts`) | `src/components/legal-page.tsx` |
