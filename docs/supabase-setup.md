# Configurar o Supabase do Kutuko

São dois casos:

- **Projeto novo:** siga os passos de 1 a 9 na ordem.
- **Projeto que já está no ar com o app de hábitos:** siga só a seção [A virada](#a-virada).

Os nomes dos menus podem mudar um pouco no painel do Supabase; procure pelo nome mais parecido. Para desenvolver, você não precisa de nada disto: use o banco local ([README](../README.md)).

## 1. Chaves no app

Em **Project Settings**, copie a **Project URL** (Data API) e a chave **publishable** (API Keys) para:

- `.env.local` na raiz do projeto (fica fora do git);
- **Vercel → Settings → Environment Variables** (Production e Preview), seguido de um Redeploy.

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Nunca use a chave `secret` (ou `service_role`) no app, na Vercel ou no repositório.

## 2. Banco de dados

Para cada arquivo abaixo, nesta ordem: abra **SQL Editor → New query**, cole todo o conteúdo e clique em **Run**. Todos podem rodar de novo.

1. [`schema.sql`](../supabase/schema.sql)
2. [`admin.sql`](../supabase/admin.sql)
3. [`social.sql`](../supabase/social.sql)
4. [`chat.sql`](../supabase/chat.sql)
5. [`push.sql`](../supabase/push.sql), só depois de trocar `SEU_PROJECT_REF` (passo 7)
6. [`payments.sql`](../supabase/payments.sql)
7. [`perfil.sql`](../supabase/perfil.sql)
8. [`recados.sql`](../supabase/recados.sql)
9. [`fotos.sql`](../supabase/fotos.sql)
10. [`comunidades.sql`](../supabase/comunidades.sql)
11. [`moderacao.sql`](../supabase/moderacao.sql)
12. [`virada.sql`](../supabase/virada.sql), que liga a exigência de idade em todas as funções. Sem ele, conta sem data de nascimento ainda usa as amizades e as mensagens.

Se aparecer erro dizendo que `extensions.unaccent` não existe, a extensão foi ligada em outro esquema: em **Database → Extensions**, desligue `unaccent` e rode o arquivo de novo.

`wall.sql`, `legado-habitos.sql` e `limpeza-habitos.sql` são só para o banco do app antigo.

## 3. E-mail com código de 6 dígitos

Em **Authentication → Sign In / Providers → Email**:

- **Confirm email**: ligado.
- **Email OTP Length**: `6`.
- **Email OTP Expiration**: `3600` (1 hora) está bom.

Em **Authentication → URL Configuration**, troque o **Site URL** de `http://localhost:3000` para `https://habitushub.vercel.app`. É para lá que o Supabase manda quem clicar em algum link antigo.

Em **Authentication → Emails → Templates**, troque o conteúdo de dois modelos. O app usa o código, não o link: no iPhone, um link abriria o Safari em vez do app instalado.

Os modelos ficam em [`supabase/email/`](../supabase/email), na identidade do app. Abra o arquivo, copie tudo e cole na aba **Source** do modelo, apagando o que estava lá:

| Modelo no Supabase | Assunto | Arquivo |
|---|---|---|
| **Confirm signup** | `Seu código do Kutuko` | [`confirm-signup.html`](../supabase/email/confirm-signup.html) |
| **Reset password** | `Código para trocar a senha do Kutuko` | [`reset-password.html`](../supabase/email/reset-password.html) |

Clique em **Save changes** em cada modelo. Se chegar um e-mail em inglês "Confirm your email address" com um link em vez do código, o modelo não foi salvo: volte aqui. O Supabase só deixa editar os modelos com SMTP próprio ligado ("Set up custom SMTP to edit templates"): faça antes o passo 4 e depois volte.

## 4. Envio de e-mails pelo Gmail

O envio padrão do Supabase só entrega para os e-mails da equipe do projeto, e poucos por hora. Serve para testar com o seu próprio e-mail. Para outras pessoas receberem o código, configure um Gmail só do Kutuko.

1. Crie a conta Gmail do Kutuko.
2. Em [myaccount.google.com/security](https://myaccount.google.com/security), ligue a **Verificação em duas etapas**.
3. Em [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), crie uma **senha de app** com o nome "Supabase". O Google mostra 16 letras: copie (sem os espaços).
4. No Supabase (se já estava configurado, só troque o **Sender name**), **Authentication → Emails → SMTP Settings**, ligue **Enable custom SMTP** e preencha:
   - **Sender email**: o Gmail do Kutuko
   - **Sender name**: `Kutuko`
   - **Host**: `smtp.gmail.com`
   - **Port**: `465`
   - **Username**: o Gmail do Kutuko
   - **Password**: a senha de app do passo 3
5. Salve. Em **Authentication → Rate Limits**, ajuste "emails sent per hour" para algo como `100`.

A senha de app é só sua: ela fica no painel do Supabase e nunca entra no código. O Gmail permite cerca de 500 e-mails por dia. Quando o Kutuko tiver usuários, compre um domínio e troque para um serviço como o Resend.

## 5. Conferir

- **Authentication → Users**: as contas criadas aparecem aqui.
- **Table Editor → profiles**: cada conta tem uma linha, com `birth_date` e `username` preenchidos depois do primeiro acesso.
- **Storage**: existem os buckets `avatars`, `wall` e `photos`.

Os testes de regras rodam no banco local, não na produção: `npm run banco:testes`.

## 6. Publicar a função `admin-users`

Criar usuários, trocar e-mail e gerar senha pelo painel usam uma pequena função que roda no Supabase.

**Pelo painel (mais fácil):**

1. **Edge Functions → Deploy a new function → Via Editor**.
2. Nome: `admin-users` (exatamente assim).
3. Apague o exemplo, cole todo o conteúdo de [`supabase/functions/admin-users/index.ts`](../supabase/functions/admin-users/index.ts) e clique em **Deploy**.

**Pela linha de comando (alternativa):** com a [Supabase CLI](https://supabase.com/docs/guides/cli) instalada e logada:

```bash
npx supabase functions deploy admin-users --project-ref SEU_PROJECT_REF
```

A função usa a chave secreta que o próprio Supabase fornece a ela. Você não precisa copiar nenhuma chave.

## 7. Avisos com o app fechado (Web Push)

Sem este passo, pedido de amizade, recado, depoimento e mensagem só aparecem com o Kutuko aberto. Faça uma vez:

1. **Gere as chaves.** Na pasta do projeto, rode o comando abaixo. Ele mostra duas linhas, `VAPID_PUBLIC_KEY=…` e `VAPID_PRIVATE_KEY=…`. Guarde as duas; a privada é segredo.

   ```bash
   node scripts/vapid-keys.mjs
   ```

2. **Chave pública no app.** Em `.env.local` e na **Vercel → Settings → Environment Variables**, crie `EXPO_PUBLIC_VAPID_PUBLIC_KEY` com o valor de `VAPID_PUBLIC_KEY`. Na Vercel, faça um Redeploy. Só a chave pública vai aqui: a `VAPID_PRIVATE_KEY` nunca entra no `.env.local` nem no app (só é lida pela Edge Function no passo 3).
3. **Segredos da função.** Em **Edge Functions → Secrets**, crie:
   - `VAPID_PUBLIC_KEY`: a chave pública;
   - `VAPID_PRIVATE_KEY`: a chave privada;
   - `VAPID_SUBJECT`: `mailto:` seguido do seu e-mail (ex.: `mailto:seu_email@gmail.com`).
4. **Publique a função.** **Edge Functions → Deploy a new function → Via Editor**, nome `push-send` (exatamente assim), cole todo o conteúdo de [`supabase/functions/push-send/index.ts`](../supabase/functions/push-send/index.ts) e clique em **Deploy**. Depois, nos detalhes da função, **desligue "Verify JWT"** (ou "Enforce JWT verification"): quem chama é o agendador do banco, sem login. Ela só envia avisos que já estão na fila, então isso não abre brecha.
5. **Banco e agendador.** Abra [`supabase/push.sql`](../supabase/push.sql), troque `SEU_PROJECT_REF` pelo **Reference ID** do projeto (**Project Settings → General**), cole no **SQL Editor** e clique em **Run**. Se aparecer erro de permissão nas extensões, ligue `pg_cron` e `pg_net` em **Database → Extensions** e rode de novo.
6. **Teste.** Abra o Kutuko (no iPhone, instalado na Tela de Início), vá em **Configurações** e ligue os avisos. Em **Table Editor → push_subscriptions** deve aparecer uma linha. Feche o app e peça para um amigo deixar um recado.

Os avisos não esperam o agendador: `push.sql` cria `kick_push()`, que chama `push-send` na hora (o endereço vem do próprio agendamento). Ao rodar `push.sql` de novo, troque o `SEU_PROJECT_REF` outra vez.

Para conferir o agendador: **Integrations → Cron** (ou `select * from cron.job_run_details order by start_time desc limit 5;`) mostra uma execução por minuto. Os registros da função ficam em **Edge Functions → push-send → Logs**.

## 8. Virar administrador

Crie sua conta no app normalmente. Depois, no **SQL Editor**, rode (com o seu e-mail):

```sql
update public.profiles set role = 'admin', unlimited = true, searchable = false where email = 'seu_email@gmail.com';
```

Feche e abra o app: **equipe** aparece no menu da esquerda da página inicial. Lá ficam as pessoas, as denúncias, os convites, os planos e os pagamentos. `searchable = false` deixa a conta fora da busca; ligue de novo em Configurações se quiser aparecer.

## 9. Pix automático (PagBank)

Só é preciso para o modo **Automático** de **equipe > pagamentos**. O modo **Manual** (Pix estático e comprovante pelo WhatsApp) funciona sem nada disto. Antes, rode `payments.sql` (passo 2).

1. **Tokens do PagBank.** Gere um token de sandbox (no portal de desenvolvedores do PagBank) e um de produção (na sua conta PagBank).
2. **Segredos.** No Supabase, abra **Edge Functions → Secrets** e crie:
   - `PAGBANK_TOKEN_SANDBOX`: o token de sandbox;
   - `PAGBANK_TOKEN_PRODUCTION`: o token de produção.

   Os tokens ficam só aqui. Nunca vão para o código, o app, o `.env.local` nem o banco.
3. **Publique as funções** pela linha de comando, porque as duas usam o arquivo compartilhado `supabase/functions/_shared/pagbank.ts`:

   ```bash
   npx supabase functions deploy pix-checkout --project-ref SEU_PROJECT_REF
   npx supabase functions deploy pagbank-webhook --no-verify-jwt --project-ref SEU_PROJECT_REF
   ```

   `pagbank-webhook` fica sem verificação de JWT porque o PagBank chama sem login. Ela não confia no corpo do aviso: reconsulta o pedido no PagBank antes de liberar qualquer coisa.
4. **Teste no sandbox.**
   1. Em **equipe > pagamentos**, deixe **Ambiente do PagBank: Teste** e escolha **Automático**.
   2. Teste com a conta de administrador: no ambiente Teste, só administradores recebem o QR do sandbox; os membros continuam pagando no Pix manual até o ambiente ser Produção. Toque em **Assinar** num plano, informe um CPF válido e confira se o QR aparece. Use um e-mail diferente do e-mail da conta PagBank: o PagBank pode recusar comprador e vendedor iguais.
   3. Simule o pagamento do pedido (`ORDE_...`) como a documentação de sandbox do PagBank indicar. Em até 10 s depois do aviso, a tela mostra "Pagamento confirmado" e a conta ganha os dias do plano.
   4. Se o aviso não chegar, toque em **Consultar no PagBank** no detalhe do pagamento. Os motivos de cada aviso ignorado ficam em **Edge Functions → pagbank-webhook → Logs**.
   5. Para conferir a queda para o manual, apague `PAGBANK_TOKEN_SANDBOX` e toque em **Assinar** de novo: deve aparecer o Pix manual com o aviso. Depois, crie o segredo de novo.
5. **Produção.** Com o sandbox funcionando, troque para **Ambiente do PagBank: Produção**. Faça uma compra real de valor baixo para conferir. Teste e Produção têm histórico e faturamento separados: os pagamentos de teste só aparecem com o ambiente Teste escolhido.

Se algo der errado, volte para **Manual** em **equipe > pagamentos**: o app passa a usar o Pix estático na hora.

## A virada

Troca o app de hábitos, que está no ar, pela rede social. As contas, os `@`, as amizades, as conversas, os bloqueios, as fotos de perfil e os pagamentos continuam. O mural antigo vira recado (só para amigos) e depoimento.

Só o último passo apaga dados. Os passos 1 a 3 mantêm o app antigo funcionando, mas os avisos e os e-mails já saem com o nome Kutuko: faça os passos 2 a 5 no mesmo dia.

1. **Cópia de segurança.** Em **Project Settings → Database**, copie a connection string do *Session pooler*. Rode na pasta do projeto, trocando `SUA_CONNECTION_STRING`, e guarde os dois arquivos fora do repositório:

   ```bash
   npx supabase db dump --db-url "SUA_CONNECTION_STRING" -f ../habitus-estrutura.sql
   npx supabase db dump --db-url "SUA_CONNECTION_STRING" --data-only --use-copy -f ../habitus-dados.sql
   ```

   Confira que `habitus-dados.sql` tem as linhas de `auth.users`. A cópia tem e-mails e senhas cifradas: trate como segredo.
2. **Banco.** No **SQL Editor**, rode nesta ordem: `social.sql`, `chat.sql`, `perfil.sql`, `recados.sql`, `fotos.sql`, `comunidades.sql`, `moderacao.sql`.
3. **E-mails.** Cole os dois modelos de [`supabase/email/`](../supabase/email) de novo, como no passo 3 acima.
4. **App.** Publique a versão nova na Vercel. Se o Pix automático estiver ligado, publique também a função `pix-checkout`, que leva o nome novo na cobrança.
5. **Abrir a rede.** Assim que o site novo estiver no ar, rode `virada.sql`. Até esse momento o app novo funciona, mas sem o mural antigo e sem exigir a data de nascimento nas mensagens e amizades. A mensagem final diz quantos depoimentos e recados foram copiados.
6. **Conferir.** Entre com a sua conta, informe a data de nascimento e veja amigos, mensagens, recados e depoimentos.
7. **Limpeza, dias depois.** Quando tiver certeza, rode `limpeza-habitos.sql`. Ele apaga **para sempre** o histórico de dicas, a água, os lembretes, o ranking e o mural antigo. Só a cópia do passo 1 traz de volta.

Para voltar atrás antes do passo 7: publique a versão antiga de novo na Vercel. O banco continua servindo as duas versões. O que for escrito na rede nova não aparece no app antigo.
