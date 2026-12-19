# Friend Mesh: produto

Chama-se Friend Mesh desde 18/12/2026. Antes foi Habitus, Kutuko e Linko.

## Para quem

Quem sente falta das redes sociais de antes do feed infinito: entrar, ver quem deixou recado, responder na página do amigo, escrever um depoimento, discutir numa comunidade. A pessoa deve reconhecer cada tela e usar sem explicação.

Este documento diz o que o produto faz hoje. As decisões e os motivos estão no [desenho](docs/superpowers/specs/2026-12-17-rede-social-classica-design.md).

## O que tem

| Área | Como funciona |
|---|---|
| **Início** | Contadores, visualizações do perfil, sorte de hoje, visitantes recentes, aviso de scraps e mensagens novas, aniversários, sugestões, pedidos de amizade e depoimentos a aprovar (com aceitar e recusar ali mesmo, entre o bem-vindo e o feed) e o **feed**: posts de quem quiser escrever (texto com formatação e foto) e atualizações da rede toda, só com o que cada um já veria no perfil |
| **Perfil** | Três abas (social, profissional, pessoal). Cada campo tem visibilidade: todos, amigos ou só eu |
| **Scraps** (recados) | Página de cada pessoa. Por padrão qualquer conta lê e escreve; o dono restringe a amigos em Configurações. Texto de até 1024 caracteres com negrito, itálico, sublinhado, cor, link e emoticons, e foto |
| **Depoimentos** | Só de amigos. Ficam pendentes até o dono aceitar. Editar volta para pendente |
| **Fãs e avaliações** | Só entre amigos. Confiável, legal e sexy, de 0 a 3. O perfil mostra a média a partir de 3 votos, e nunca quem votou |
| **Visitantes** | Uma visita por par de pessoas por dia. Quem esconde as próprias visitas também não vê as que recebe |
| **Amigos** | Pedido com aceite, grupos particulares, amigos em comum, limite de 1000 |
| **Paqueras** | Lista particular. Os dois só ficam sabendo se marcarem um ao outro |
| **Comunidades** | Públicas ou moderadas, conteúdo aberto ou só para membros, fórum com opção de mensagem anônima, enquetes, eventos e relacionadas. Papéis: dono, moderador e membro |
| **Fotos e vídeos** | Álbuns para todos ou para amigos, legendas, comentários, marcações e vídeos do YouTube. Até 100 fotos por conta |
| **Mensagens** | Conversa entre amigos com figurinhas, "chamar atenção", "digitando" e status (bolinha verde, amarela ou vermelha no canto da foto). No computador, a lista ocupa um terço e a conversa abre ao lado; no celular, abre na tela inteira |
| **Selos** | Desenhos ao lado do nome. A pessoa cumpre o requisito, resgata o selo na página **selos** e escolhe se ele aparece. Trouxe a turma (3 convites, o anel da logo) tem um nível; os outros (amigos, scraps, depoimentos, fãs, comunidades, fotos, fórum, visitas e tempo de casa) têm bronze, prata e ouro. Administradores têm o selo Fundador (escudo dourado e azul), sempre à mostra |
| **Busca** | Pessoas, comunidades e tópicos |
| **Denúncias** | Em perfil, recado, depoimento, foto, comentário, comunidade, tópico e resposta. Um ponto vermelho em "equipe" e em "denúncias" avisa a equipe enquanto houver denúncia aberta. Ela apaga, suspende ou arquiva |

## Regras que valem em tudo

- Só entra quem é convidado. Na página **convidar**, cada conta tem um link de convite só, que serve para 3 pessoas, e manda pelo WhatsApp ou copia. Depois que 3 pessoas entram, a conta não convida mais ninguém (a equipe convida sem limite). Quem entra pelo link já vira amigo de quem convidou. A página do convite conta o que é o Friend Mesh e mostra uma tela antes do formulário.
- Conta obrigatória, com e-mail confirmado por código de 6 dígitos.
- Só para maiores de 18 anos.
- Bloqueio vale nos dois sentidos e em todas as telas. O que a pessoa bloqueada deixou na página, nas fotos ou nos depoimentos de quem bloqueou some para todo mundo. Há duas exceções, nas comunidades: a mensagem anônima continua visível, porque sumir com ela revelaria o autor, e quem modera continua vendo quem o bloqueou.
- Quem desliga "Aparecer na busca" some, para quem não é amigo, da busca, das sugestões e das listas.
- Conta suspensa some para todos. O dono ainda entra para ver o aviso e excluir a conta.
- Se o dono de uma comunidade sai do Friend Mesh, ela passa para o moderador mais antigo ou, sem moderador, para o membro mais antigo.
- Gratuito para todos. Não há planos nem cobrança.

## Antes de divulgar

- **Idade.** O cadastro pede a data de nascimento e barra menores de 18. Isso é autodeclaração, que a Lei 15.211/2025 (ECA Digital), segundo as reportagens consultadas, não aceita. É preciso escolher uma forma de verificação com orientação jurídica. O campo `profiles.age_verified_at` já existe para guardar o resultado.
- **Marca.** Nome, logo, ícones e frases são próprios. O nome da rede que serviu de referência não aparece no app nem nas páginas públicas. A semelhança do layout é um risco que só um advogado avalia.
- **Nome.** Em 17/12/2026 o nome mudou de Kutuko para Linko e, em 18/12/2026, para Friend Mesh: Linko já é marca registrada de outra empresa na classe 38 do INPI. A busca por "friendmesh" e "friend mesh" no INPI, em 17/12/2026, não achou marca igual. `friendmesh.com.br` aparecia livre e `friendmesh.com` tem dono. Falta confirmar com um advogado de marcas e pedir o registro. O site fica em `friendmeshhub.vercel.app`. Quando houver domínio próprio, troque `SITE_URL` (`src/domain/invites.ts`), `SITE` (`scripts/pos-build.mjs`) e o endereço em `public/` (`index.html`, `robots.txt`, `sitemap.xml`).
- **Responsável legal.** Os termos trazem só nome e e-mail (`LEGAL_OWNER` e `LEGAL_CONTACT`, em `src/domain/legal.ts`). Se houver empresa, troque pela razão social e pelo CNPJ.

## Fora do escopo

Jogos e aplicativos, temas de perfil, modo escuro, HTML em recados, login com Google, cadastro só por convite e publicação nas lojas.
