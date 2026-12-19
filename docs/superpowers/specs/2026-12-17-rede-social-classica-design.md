# Habitus como rede social clássica: desenho

> Em 17/12/2026, depois deste desenho, o dono trocou o nome para **Kutuko** e a logo para letras geométricas de pontas retas. Onde se lê Habitus, leia Kutuko.

Data: 2026-12-17. Situação: aprovado e construído. O que mudou na construção: a média de confiável, legal e sexy só aparece a partir de 3 votos, e o bloqueio esconde de todos o que a pessoa bloqueada deixou na página de quem bloqueou.

## 1. Intenção

O Habitus deixa de ser um app de hábitos e vira uma rede social com o visual e as dinâmicas do Orkut de 2007 a 2009: recados, depoimentos, fãs, comunidades, visitantes e sorte do dia. O motivo é nostalgia: quem usou o Orkut deve reconhecer cada tela e saber usar sem explicação. Funciona em computador, tablet e celular.

Palavras de quem pediu: "totalmente estruturado, idêntico ao Orkut", "responsivo", "as mesmas dinâmicas que tinha antigamente, de scrap, depoimento, as comunidades", nome mantido, logo refeita em rosa, e os hábitos removidos por completo.

## 2. Objetivos, limites e o que seria fracasso

**Objetivos**

- Uma pessoa que usou o Orkut acha perfil, recados, depoimentos, amigos e comunidades onde espera.
- Todas as dinâmicas da seção 5 funcionam de verdade, gravadas no servidor, entre contas diferentes.
- Nenhuma conta, amizade, conversa, depoimento ou foto de perfil existente se perde.
- A página de entrada tira 100 no PageSpeed nas quatro categorias, em mobile e desktop.

**Fora do escopo**

- Jogos e aplicativos (BuddyPoke, Colheita Feliz).
- Temas de perfil, modo escuro, HTML livre em recados, login com Google, cadastro só por convite.
- "Gatos & gatas", "favoritos" e "enviar cantada", que são da versão de 2004 a 2006.
- Publicação nas lojas da Apple e do Google.

**Fracasso, mesmo funcionando**

- Parecer uma rede social moderna com cores de Orkut: cartões grandes, sombras, pílulas, muito espaço vazio, feed infinito.
- Usar o nome, a logo, os ícones ou imagens originais do Orkut.
- Telas bonitas com dado falso.

## 3. Restrições

- **Marca.** Notícias de outubro de 2026 dizem que o criador do Orkut recuperou a marca e prepara uma rede nova, com prioridade no Brasil. Nome, logo, ícones e frases do Habitus são próprios, e a palavra "Orkut" não aparece no app, nas páginas públicas nem em metadados. A semelhança do layout continua sendo um risco que só um advogado avalia.
- **Idade.** A Lei 15.211/2025 (ECA Digital) vale desde 17 de março de 2026 e, segundo as reportagens consultadas, não aceita autodeclaração de idade. O cadastro é só para maiores de 18, como era no Orkut, e pede a data de nascimento. Isso não basta para cumprir a lei: antes de divulgar para o público é preciso escolher uma forma de verificação com orientação jurídica. O sistema guarda o estado `age_verified_at`, hoje sempre vazio, para receber essa etapa. Contas antigas informam a data no próximo acesso. Até informar, a conta só aparece para quem já é amigo. Quem for menor de 18 fica sem acesso às telas, some para todos e pode excluir a conta. Data digitada errada é corrigida pelo administrador, uma vez, a pedido da pessoa.
- **Dados sensíveis (LGPD).** Religião, etnia, visão política e orientação sexual existiam no perfil. São todos opcionais, começam vazios e ficam visíveis só para amigos até a pessoa mudar. A tela de edição explica isso, e a política de privacidade é atualizada.
- **Produção em uso.** O app está no ar em `habitushub.vercel.app` com contas reais. Toda mudança no banco é aditiva até o app novo estar publicado.
- **Regras do repositório.** Continuam valendo camadas, arquivos de até 350 linhas, `console` só em `log.ts`, regras em `src/domain` com teste e `npm run check` verde.

## 4. Caminhos considerados

| Caminho | Prós | Contras |
|---|---|---|
| **A. Refazer dentro do projeto atual (escolhido)** | Mantém contas, amizades, conversas, login, e-mails, push e painel. Um código serve navegador, celular instalado e nativo | Exige remover com cuidado o que é de hábitos |
| B. Projeto novo em Next.js, só web | Página pública mais leve e HTML comum | Perde o app nativo e obriga a reescrever login, chat, push e painel |
| C. Trocar só o visual | Rápido | Não entrega recados, comunidades, fãs e visitantes, que são o pedido |

O caminho A foi apresentado como escolha do construtor na conversa e não teve objeção.

## 5. Dinâmicas

Cada regra vale no servidor. O app só mostra o resultado.

### 5.1 Recados (scraps)

- Cada pessoa tem uma página de recados. Por padrão qualquer conta lê e escreve nela, mesmo sem ser amiga ("só add com scrap").
- Em Configurações, o dono escolhe quem lê e quem escreve: todos ou só amigos.
- Texto de até 1024 caracteres, com negrito, itálico, sublinhado, cor, link e emoticons, e uma foto opcional. A formatação é guardada como marcação simples (`[b]`, `[i]`, `[u]`, `[cor=rosa]`, `[link=...]`) e nunca como HTML.
- "Responder" abre a caixa ali mesmo e grava o recado na página de quem escreveu, como no original.
- O dono e quem escreveu apagam. O dono pode marcar vários e usar "excluir recados selecionados".
- Página com 10, 20 ou 30 recados e os links "primeira | anterior | próxima | última".
- Limite de 30 recados por hora por conta, e 10 por hora para quem não é amigo.
- Um recado pode ser marcado como "só amigos". É assim que entram as publicações antigas do mural, que hoje só amigos leem.

### 5.2 Depoimentos

- Só amigos escrevem, até 1024 caracteres, sem foto.
- Fica pendente até o dono aceitar ou recusar. Só depoimento aceito aparece no perfil.
- Recusar apaga sem avisar quem escreveu.
- Quem escreveu pode apagar ou editar. Editar volta para pendente.
- O dono pode remover um depoimento aceito a qualquer momento.

### 5.3 Fãs, confiável, legal e sexy

- Só de amigos. No perfil de um amigo, a estrela vira fã ou deixa de ser. O número e a lista de fãs são públicos.
- Cada amigo dá de 0 a 3 carinhas (confiável), cubos de gelo (legal) e corações (sexy). Pode mudar ou tirar.
- O perfil mostra a média em três ícones preenchidos por percentual. Quem avaliou nunca é informado, nem por função do servidor.
- Desfazer a amizade apaga o voto de fã e a avaliação dos dois lados.

### 5.4 Visitantes e visualizações

- Abrir o perfil de alguém registra a visita: uma por par de pessoas por dia.
- A página inicial mostra os últimos 10 visitantes e "Visualizações de perfil: Total, Última semana, Ontem".
- Quem desliga "mostrar minhas visitas" não aparece para os outros e também não vê os próprios visitantes.
- As visitas são apagadas depois de 30 dias. A contagem por dia continua.

### 5.5 Amigos

- O pedido com aceite, recusa e bloqueio já existe e fica. Sem limite de amigos. Cada conta manda até 1000 pedidos a cada 24 horas.
- Grupos particulares: melhores amigos, amigos, conhecidos, família, escola e trabalho. Um amigo pode estar em mais de um.
- Amigos em comum no perfil dos outros, e sugestões de amigos (amigos de amigos, até 6) na página inicial.
- Paqueras: lista particular. Se os dois se marcarem, os dois recebem o aviso. Senão, ninguém fica sabendo.

### 5.6 Comunidades

- Qualquer conta cria, com nome, descrição, categoria, foto, local e tipo. Até 100 por dono.
- **Entrada:** pública (entra na hora) ou moderada (o dono ou moderador aprova).
- **Conteúdo:** aberto a todos ou só a membros. Nos dois casos, só membro escreve.
- **Papéis:** dono, moderador e membro. Moderador aprova membros, apaga, fixa e tranca tópicos, e expulsa. Só o dono edita os dados, nomeia moderadores, transfere a comunidade e a exclui.
- **Fórum:** tópicos com respostas, ordenados pela última resposta, com fixados no topo. O dono pode permitir mensagens anônimas; nesse caso o autor aparece como "anônimo" para todos. Só o administrador do Habitus vê o autor, e só ao abrir uma denúncia. O moderador apaga a mensagem e pode expulsar quem a escreveu sem saber quem é. O bloqueio entre pessoas não esconde mensagem anônima, porque o sumiço revelaria o autor.
- **Enquetes:** de 2 a 10 opções, um voto por pessoa, que pode ser mudado até o encerramento. Resultado em barras.
- **Eventos:** título, data, local e descrição.
- **Comunidades relacionadas:** até 9, escolhidas pelo dono.
- Se a conta do dono for excluída, a comunidade passa para o moderador mais antigo ou, sem moderador, para o membro mais antigo. Sem membros, é apagada.
- O perfil e a página inicial mostram 9 comunidades e "ver todas".

Categorias: Animais; Artes e Entretenimento; Atividades; Automotivo; Cidades e Bairros; Computadores e Internet; Culinária; Cultura; Escolas e Cursos; Esportes e Lazer; Família e Lar; Games; Governo e Política; História e Ciências; Hobbies; LGBT; Moda e Beleza; Música; Negócios; Países e Regiões; Pessoas; Religiões; Romances; Saúde; Viagens; Outros.

### 5.7 Fotos e vídeos

- Álbuns com título, visíveis para todos ou só para amigos. Legenda e comentários por foto. Amigos podem ser marcados, e isso alimenta "fotos comigo".
- Até 100 fotos por conta, reduzidas para 1440 px. O número fica em um só lugar no servidor, para subir conforme o plano do Supabase.
- O arquivo fica em um endereço aleatório, como já é hoje no mural. Quem tiver o link direto abre a foto mesmo em álbum de amigos. Isso vai na política de privacidade.
- Vídeos são links do YouTube com título. O player só carrega depois do toque.

### 5.8 Página inicial, sorte e atualizações

- "Bem-vindo(a), Nome", contadores (recados, fotos, fotos comigo, fãs, mensagens), visualizações e a sorte do dia.
- **Sorte de hoje:** uma frase por pessoa por dia, de uma lista própria de pelo menos 150 frases.
- **Atualizações dos amigos:** novas amizades, fotos, vídeos, comunidades, depoimentos aceitos e foto de perfil trocada. As últimas 30, guardadas por 30 dias. Cada pessoa pode desligar as próprias.
- Avisos no topo: pedidos de amizade, depoimentos a aprovar, recados novos e aniversários da semana.

### 5.9 Perfil

Três abas, como no original, em linhas listradas. Campo vazio não aparece para os outros.

- **Social:** relacionamento, aniversário, idade, interesses na rede, quem sou eu, filhos, etnia, idiomas, religião, visão política, humor, orientação sexual, estilo, fumo, bebo, animais de estimação, moro, cidade natal, página web, paixões, esportes, atividades, livros, músicas, programas de tv, filmes, cozinhas.
- **Profissional:** escolaridade, escola, faculdade, curso, ano, ocupação, setor, empresa, descrição do trabalho, habilidades, interesses profissionais.
- **Pessoal:** título, o que mais chama atenção em mim, altura, cor dos olhos, cor do cabelo, tipo físico, arte no corpo, aparência, do que mais gosto em mim, o que me atrai, não suporto, primeiro encontro ideal, com os relacionamentos anteriores aprendi, cinco coisas sem as quais não consigo viver, no meu quarto você encontra, par perfeito.

Cada campo tem visibilidade: todos, amigos ou só eu. O ano do nascimento fica oculto por padrão.

### 5.10 Mensagens e presença

A conversa atual fica: texto, figurinhas, "chamar atenção", "digitando" e status estilo MSN. Muda só o visual, e o nome passa para "mensagens". A presença online aparece como bolinha verde nos amigos.

### 5.11 Busca, denúncia e bloqueio

- Uma busca no topo com as abas pessoas, comunidades e tópicos.
- "Denunciar abuso" em perfil, recado, foto, comunidade, tópico e resposta. Cai em uma aba nova do painel de administração, onde o administrador apaga o conteúdo, suspende a conta ou arquiva a denúncia.
- Bloqueio já existe e passa a valer em tudo: quem foi bloqueado não vê nem escreve para quem bloqueou.
- "Aparecer na busca" continua. Quem desliga some, para quem não é amigo, da busca, das sugestões e das listas de amigos, fãs, visitantes e membros. O que a pessoa escreve em comunidade aparece com o nome dela.
- Administradores são invisíveis hoje. Na virada, as contas deles ficam com "Aparecer na busca" desligado, e cada um liga se quiser.
- Uma única regra de visibilidade no servidor (bloqueio, suspensão, idade, busca e amizade) atende a todas as leituras.

## 6. Aparência

### 6.1 Estrutura

```
COMPUTADOR (a partir de 960 px, miolo de até 1000 px)
┌─────────────────────────────────────────────────────────────┐
│ habitus  Início  Recados  Amigos  Comunidades   Sair [busca] │ barra azul
├──────────┬──────────────────────────────────┬───────────────┤
│ [foto]   │ Nome                           ╮ │ amigos (51)   │
│ Nome     │ recados fotos vídeos fãs ★      │ │ ▢ ▢ ▢         │
│ cidade   │ confiável 🙂🙂  legal 🧊  sexy ♥  │ │ ▢ ▢ ▢         │
│ + amigo  │ [social][profissional][pessoal]  │ │ ▢ ▢ ▢ ver todos│
│ ──────── │ relacionamento: solteiro(a)      │ ├───────────────┤
│ perfil   │ aniversário:    21 março         │ │ comunidades   │
│ recados  │ quem sou eu:    ...              │ │ ▢ ▢ ▢         │
│ fotos    ├──────────────────────────────────┤ │ ▢ ▢ ▢         │
│ vídeos   │ depoimentos (4)                  │ │ ver todas     │
│ depoim.  │ [foto] Ana: melhor amiga...      │ │               │
└──────────┴──────────────────────────────────┴───────────────┘

TABLET (640 a 959 px): esquerda + miolo; amigos e comunidades
descem lado a lado para baixo do miolo.

CELULAR (até 639 px), revisto em 18/12/2026
┌───────────────────────────┐
│ Friend Mesh    🔍  ✉  [eu]│ a minha foto abre o menu da conta
├───────────────────────────┤
│ [foto] Nome, cidade       │ nas minhas páginas sem aba, não aparece
│ [ação principal] [mais]   │
│ perfil scraps fotos ...   │ páginas em abas
├───────────────────────────┤
│ confiável legal sexy      │
│ abas e linhas listradas   │
│ depoimentos               │
├───────────────────────────┤
│ Início Scraps Amigos Com. │ sempre embaixo da janela
└───────────────────────────┘
```

O menu de baixo entrou no celular por escolha do dono, entre ele e a barra azul em cima: fica ao alcance do polegar e não some ao rolar. Detalhes em [design.md](../../design.md). Não há vidro, água nem animação de entrada.

### 6.2 Cores, medidas em capturas reais

| Uso | Valor | Observação |
|---|---|---|
| Fundo da página | `#D8E4F4` | medido |
| Fundo da entrada | `#D4DDED` | medido |
| Barra do topo | `#4F7BB6` para `#426DA6` | o original é `#7098CC`; escurece para o texto branco ter contraste 4,5:1 |
| Cartão | `#FFFFFF` | medido |
| Linhas listradas | `#DEEBF9` e `#ECF6FC` | medido |
| Aba | `#869FC4` inativa, linha ativa | medido; texto escuro quando inativa |
| Link | `#1F6296` | próximo do original, com contraste |
| Texto e rótulo | `#333333` e `#5E6670` | |
| Rodapé | `#B9CBE7` | medido |
| Rosa da marca | `#E6258C`, texto rosa `#C4167B` | próprio, da mesma família |

### 6.3 Forma e letra

- Cartão branco de raio 6, com o canto superior direito do cartão principal bem arredondado (cerca de 40), que é a marca visual da época. Sombra de 1 px, quase imperceptível.
- Verdana, depois Tahoma e sans-serif na web; fonte do sistema no nativo. Corpo de 12 a 13 px no computador e 15 px no celular. Campos com 16 px no celular, para o iPhone não dar zoom.
- Botões pequenos cinza-claros com borda. Alvo de toque de 44 px no celular, com a área maior que o desenho.
- Ícones próprios de 16 px, coloridos, em SVG.

### 6.4 Logo

Palavra "habitus" em minúsculas, geométrica e arredondada, em rosa, desenhada do zero em SVG. O ícone do app é o anel de progresso do ícone antigo, em rosa, sem a gota e sobre branco, a pedido do dono depois de ver o "h" rosa pronto. O desenho inicial vetava anel rosa, por ser o ícone do Orkut; o dono foi avisado da semelhança. O trecho claro do anel fica para diferenciar. Saem favicon, ícones de instalação, splash, ícone de notificação e modelos de e-mail na identidade nova.

### 6.5 Entrada

Página branca sobre azul, com a logo e três frases à esquerda e a caixa de acesso à direita: e-mail, senha, entrar, recuperar senha e criar conta. No celular, a caixa vem logo abaixo da logo. Sai a landing atual e sai a trava que obriga a instalar o app no celular: o site passa a funcionar no navegador, e instalar vira um convite discreto.

## 7. Banco de dados

Continua o padrão da casa: tabelas com RLS ligada, sem leitura direta, e funções `security definer` como único caminho, com limites e mensagens em português. Cada arquivo SQL pode rodar de novo sem erro e tem teste em `supabase/tests`.

| Arquivo novo | Conteúdo |
|---|---|
| `perfil.sql` | dados do perfil com visibilidade, data de nascimento, preferências de privacidade, visitas, contagem por dia, fãs, avaliações, grupos, paqueras, atualizações e a regra única de visibilidade |
| `recados.sql` | recados e depoimentos com aprovação, e a migração do mural |
| `fotos.sql` | álbuns, fotos, comentários, marcações, vídeos e o local dos arquivos |
| `comunidades.sql` | comunidades, membros, tópicos, respostas, enquetes, eventos e relacionadas |
| `moderacao.sql` | denúncias, suspensão e funções do painel |

**Virada única.** As etapas da seção 9 são mostradas no ambiente local. A produção muda uma vez só, no fim, quando denúncias, política de privacidade e exclusão de fotos também estiverem prontas. A ordem é:

1. Cópia de segurança do banco.
2. SQL aditivo. O app atual continua funcionando: `public_user` segue devolvendo `level`, porque o app atual descarta a pessoa sem esse campo.
3. Publicação do app novo.
4. Cópia do mural e limpeza dos avisos antigos, logo depois da publicação.
5. Limpeza dos dados de hábitos, dias depois e com autorização própria.

Cada um desses passos em produção é confirmado com o dono na hora.

**Migração do mural.** Depoimento recebido de um amigo entra como depoimento já aceito. Publicação própria vira recado na página da própria pessoa, com a foto, marcado como "só amigos". Cada linha guarda o número de origem, e o que for apagado depois não volta se a cópia rodar de novo. O servidor aceita depoimento com foto, embora a tela não crie: antes de migrar, conta-se quantos existem, e a foto desses é preservada.

**Avisos antigos.** A fila de push guarda dicas e lembretes pessoais de até 60 dias à frente. A virada apaga da fila tudo que não for aviso social. Senão, quem não abrir o app novo continuaria recebendo lembretes.

**Dados de hábitos.** O app novo não lê nem grava `user_data`, `public_stats` nem as tabelas de ranking. Apagar não tem volta, por isso fica em um arquivo separado, `limpeza-habitos.sql`, que só roda depois da cópia de segurança e de um "sim" específico do dono. Antes dele, `my_friends`, `my_conversations`, `get_user_profile` e `public_user` são reescritas, porque hoje dependem de `public_stats`.

**Arquivos SQL atuais.** `schema.sql`, `admin.sql`, `social.sql`, `chat.sql` e `push.sql` são atualizados junto, para que rodar qualquer um de novo não traga de volta uma função antiga. `wall.sql` e `ranking.sql` saem do repositório depois da limpeza.

**Exclusão de conta.** Passa a apagar também os arquivos da pessoa (hoje as fotos ficam no servidor) e a passar as comunidades adiante, tanto em "Excluir conta" quanto no painel.

## 8. O que sai e o que fica no código

- **Sai:** as 6 dicas e suas cenas, água, lembretes, histórico, medalhas, níveis, ranking, agendamento local de notificações, câmera e microfone, sons de água, navbar de vidro, landing com maquete, onboarding de horários, tema escuro e as dependências usadas só por isso.
- **Fica:** login, código por e-mail, @, foto de perfil, amizades, bloqueio, conversas, push na web, convites, planos, Pix e painel de administração.
- **Planos e Pix:** continuam desligados como hoje pela chave "App liberado para todos". Recebem as cores novas e nenhuma outra mudança.
- **Documentos:** `PRODUCT.md`, `docs/design.md`, `docs/architecture.md`, `AGENTS.md`, `docs/supabase-setup.md`, termos e política são reescritos.

## 9. Etapas

Cada etapa termina funcionando e verificada no ambiente local, com uma demonstração. A produção só muda no fim (seção 7).

1. **Casca:** remoção dos hábitos, tema, logo, topo, três colunas, entrada, amigos e mensagens no visual novo.
2. **Perfil e recados:** perfil completo, recados, depoimentos, fãs, avaliações, visitantes, sorte e página inicial.
3. **Comunidades:** criação, membros, fórum, enquetes, eventos e relacionadas.
4. **Fotos e vínculos:** álbuns, vídeos, grupos, paqueras, sugestões, atualizações e busca.
5. **Fechamento:** denúncias, textos legais, e-mails, ícones, documentos e PageSpeed.

## 10. Como saber que está pronto

- `npm run check` verde e testes SQL passando em um banco local.
- Roteiro com três contas no banco local: pedir amizade, deixar recado sem ser amigo, responder, aceitar e recusar depoimento, virar fã, avaliar, visitar, criar comunidade moderada, aprovar membro, abrir tópico, votar em enquete, bloquear e denunciar.
- Todas as telas conferidas em 360, 768 e 1280 px, sem rolagem lateral.
- Lighthouse da página de entrada medido em mobile e desktop, com as notas informadas.
- Busca pela palavra "Orkut" no app publicado não encontra nada.

## 11. Fica a critério de quem constrói

- Nomes de tabelas, funções, rotas e componentes.
- Como a página de entrada chega a 100 (sugestão: HTML pronto no carregamento, com o app só quando há sessão ou interação).
- Intervalo de atualização de recados e contadores.
- Redação das frases da sorte e desenho exato dos ícones.

## 12. Decisões que dependem do dono antes da virada

Não impedem a construção:

1. **Idade.** Publicar com a data declarada, assumindo o risco, ou contratar uma verificação antes. Recomendado: falar com um advogado antes de divulgar.
2. **Limpeza dos hábitos.** Autorizar a exclusão definitiva, depois da cópia de segurança.

Amostra visual da página inicial: [2026-12-17-rede-social-classica-amostra.html](2026-12-17-rede-social-classica-amostra.html).
