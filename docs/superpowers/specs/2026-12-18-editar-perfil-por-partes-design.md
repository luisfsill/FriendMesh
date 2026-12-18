# Editar perfil por partes

Aprovado pelo dono em 18/12/2026, a partir de dois desenhos (computador e celular).

## Por quê

A aba "social" mostrava 30 itens de uma vez em até 5 colunas, e cada item repetia 3 botões de "quem vê". O dono achou confuso e pediu algo separado por seção.

## O que muda

- Oito partes, uma aberta por vez: foto e nome, o básico, sobre mim, gostos, crenças e identidade, estudo e trabalho, aparência, encontros. Cada uma mostra quantos itens já têm resposta ("6 de 10").
- Um item por linha: nome, resposta e quem vê, sempre na mesma posição.
- Menus de escolher no lugar dos botões, nas respostas e em "quem vê".
- "Próxima parte" ao lado de salvar. Trocar de parte não perde o que foi digitado.
- A partir de 960 px, as partes ficam à esquerda do formulário. Abaixo disso, viram uma lista em que cada parte abre no lugar.
- "Foto e nome" é a primeira parte, com o mesmo botão de salvar das outras. Por escolha do dono, não há miniatura: a foto da coluna da esquerda troca na hora, e nessa linha ficam só os botões.
- Um @ em uso, reservado ou ainda em verificação não deixa salvar, e o aviso diz onde corrigir.

## O que não muda

Os campos, as chaves no servidor, quem vê por padrão e o perfil que os outros veem, que segue com social, profissional e pessoal.

## Caminhos considerados

- **Partes, uma por vez (escolhido).** Poucos itens na tela e dá para ir direto ao que interessa.
- **Títulos separando tudo na mesma página.** Menos código, mas a página ficaria enorme.
- **Passo a passo.** Obrigaria a passar por tudo para mudar um item.

## Como

- `EDIT_PARTS`, em `src/domain/profile-fields.ts`, diz quais campos ficam em cada parte. Há teste de que todo campo está em uma parte, e só em uma.
- `Select`: na web é o `<select>` do navegador (teclado, leitor de tela e seletor do celular já vêm prontos); nos apps, uma lista numa janela.
