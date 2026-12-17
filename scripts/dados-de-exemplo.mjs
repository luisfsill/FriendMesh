// Enche o banco LOCAL com pessoas, recados, comunidades e fotos de exemplo, pela mesma API do app.
// Uso: npm run banco:exemplo (antes: npm run banco). Todas as contas usam a senha abaixo, que só existe no banco local.
import { execSync } from "node:child_process";

import { createClient } from "@supabase/supabase-js";

const URL = "http://127.0.0.1:54321";
const SENHA = "exemplo123";
const { SECRET_KEY, PUBLISHABLE_KEY } = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
const admin = createClient(URL, SECRET_KEY, { auth: { persistSession: false } });

const PESSOAS = [
  ["marina", "Marina Alves", "1991-04-12", { genero: "feminino", relacionamento: "solteiro(a)", cidade: "Piumhi", pais: "Brasil", quem_sou_eu: "Mineira, mãe de planta e dona do pior bom-dia do grupo.\nSe eu demorar para responder, foi o café.", humor: "pateta", paixoes: "pão de queijo, cachoeira e festa junina", musicas: "tudo o que toca em churrasco", livros: "os que eu empresto e não voltam" }],
  ["bia", "Bia Fontes", "1990-12-20", { genero: "feminino", cidade: "Formiga", pais: "Brasil", relacionamento: "namorando", humor: "sarcástico" }],
  ["rafa", "Rafa Moreira", "1988-08-02", { genero: "masculino", cidade: "Belo Horizonte", pais: "Brasil", estilo: "urbano" }],
  ["teo", "Téo Nogueira", "1993-01-30", { genero: "masculino", cidade: "Capitólio", pais: "Brasil", esportes: "stand up no lago" }],
  ["duda", "Duda Prado", "1995-06-18", { cidade: "Passos", pais: "Brasil", ocupacao: "fotógrafa" }],
  ["leco", "Leco Barros", "1985-11-05", { cidade: "Piumhi", pais: "Brasil" }],
  ["equipe", "Equipe", "1980-01-01", {}],
];

async function conta([at, name, birth_date, details], i) {
  const email = `${at}@exemplo.local`;
  // O Kutuko é só por convite: a chave de serviço gera um convite de uso único para cada conta de exemplo.
  const invite = await admin.rpc("staff_invite");
  if (invite.error) throw invite.error;
  const { error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { name, birth_date, invite: invite.data } });
  if (error) throw error;
  const api = createClient(URL, PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const login = await api.auth.signInWithPassword({ email, password: SENHA });
  if (login.error) throw login.error;
  const id = login.data.user.id;
  const rpc = async (fn, args) => {
    const r = await api.rpc(fn, args);
    if (r.error) throw new Error(`${fn}: ${r.error.message}`);
    return r.data;
  };
  await rpc("set_my_username", { new_username: at === "equipe" ? "time.exemplo" : at });
  await rpc("save_my_details", { new_details: details });
  if (at !== "equipe") await rpc("set_my_avatar", { url: `preset:${PRESETS[i % PRESETS.length]}` });
  return { id, name, rpc };
}

const { readFileSync } = await import("node:fs");
const PRESETS = [...readFileSync(new globalThis.URL("../src/components/avatar-presets.ts", import.meta.url), "utf8").matchAll(/id: "([a-z0-9-]+)"/g)].map((m) => m[1]);

// Sempre recomeça do zero: apaga as contas de exemplo de antes, e tudo o que era delas.
const antigas = await admin.auth.admin.listUsers({ perPage: 1000 });
if (antigas.error) throw antigas.error;
for (const u of antigas.data.users) if (u.email?.endsWith("@exemplo.local")) await admin.auth.admin.deleteUser(u.id);

const contas = {};
for (const [i, p] of PESSOAS.entries()) contas[p[0]] = await conta(p, i);
const { marina, bia, rafa, teo, duda, leco, equipe } = contas;
await admin.from("profiles").update({ role: "admin", unlimited: true }).eq("id", equipe.id);

const amigos = async (a, b) => {
  await a.rpc("send_friend_request", { uid: b.id });
  await b.rpc("respond_friend_request", { uid: a.id, accept: true });
};
for (const [a, b] of [[bia, marina], [rafa, marina], [teo, marina], [bia, rafa], [teo, bia], [duda, rafa], [duda, teo], [duda, bia]]) await amigos(a, b);
await leco.rpc("send_friend_request", { uid: marina.id });

const recado = (de, para, texto) => de.rpc("post_scrap", { target: para.id, scrap_body: texto });
await recado(leco, marina, "Oi! Só add com scrap, então tá aqui o scrap :)\nAchei você na comunidade da geladeira.");
await recado(bia, marina, "[b]MARINAAA[/b] você viu a foto que a Duda postou? [cor=rosa]a gente tá tão nova[/cor] <3");
await recado(rafa, marina, "Domingo tem churrasco, leva o pão de queijo. Endereço: https://exemplo.com/mapa");
await recado(teo, marina, "passando para deixar um oi e sair correndo");
await recado(marina, bia, "vi sim kkkk apaga aquela de 2009 pelo amor");
for (let i = 1; i <= 12; i++) await recado(teo, marina, `recado número ${i} para testar as páginas`);

const depo = async (de, para, texto, aceita) => {
  const tid = await de.rpc("write_testimonial", { target: para.id, words: texto });
  if (aceita) await para.rpc("answer_testimonial", { tid, accept: true });
};
await depo(bia, marina, "Amiga de todas as horas, das boas e das de prova de matemática. Te adoro!", true);
await depo(rafa, marina, "Só aceita se for para deixar aqui para sempre, hein.", true);
await depo(teo, marina, "Não aceita, é segredo: a festa surpresa é sábado.", false);

for (const p of [bia, rafa]) await p.rpc("set_fan", { uid: marina.id, on_fan: true });
await bia.rpc("rate_friend", { uid: marina.id, n_trusty: 3, n_cool: 3, n_sexy: 2 });
await rafa.rpc("rate_friend", { uid: marina.id, n_trusty: 2, n_cool: 3, n_sexy: 3 });
await teo.rpc("rate_friend", { uid: marina.id, n_trusty: 3, n_cool: 2, n_sexy: 1 });
await marina.rpc("set_friend_groups", { uid: bia.id, groups: ["melhores", "escola"] });
for (const p of [bia, rafa, teo, leco, duda]) await p.rpc("visit_profile", { uid: marina.id });

const comunidade = (dono, name, category, extra = {}) =>
  dono.rpc("save_community", { cid: null, data: { name, category, description: "", city: "", photo_url: null, entry: "open", content: "all", anonymous: false, ...extra } });
const geladeira = await comunidade(teo, "Eu abro a geladeira pra pensar", "Outros", { description: "Para quem abre, olha, fecha e volta cinco minutos depois.\n\n[b]Regras[/b]\nTópico repetido é apagado. Sem julgar o horário." });
const cinco = await comunidade(marina, "Só mais cinco minutinhos", "Pessoas", { anonymous: true, description: "O despertador é só uma sugestão." });
const fone = await comunidade(bia, "Canto alto no fone", "Música");
const capitolio = await comunidade(duda, "Capitólio e região", "Cidades e Bairros", { entry: "moderated", content: "members", city: "Capitólio, MG" });
for (const p of [marina, bia, rafa, duda, leco]) await p.rpc("join_community", { cid: geladeira });
for (const p of [bia, teo, rafa]) await p.rpc("join_community", { cid: cinco });
for (const p of [marina, duda]) await p.rpc("join_community", { cid: fone });
await marina.rpc("join_community", { cid: capitolio });
await marina.rpc("set_related", { cid: cinco, ids: [geladeira, fone] });

const t1 = await bia.rpc("create_topic", { cid: geladeira, topic_title: "O que você procura às 3 da manhã?", topic_body: "Eu procuro sentido. E queijo.", anon: false });
await rafa.rpc("reply_topic", { tid: t1, words: "Lasanha de ontem. Sempre a lasanha de ontem." });
await marina.rpc("reply_topic", { tid: t1, words: "abro, olho, fecho, [b]abro de novo[/b]" });
await teo.rpc("manage_topic", { tid: t1, act: "pin" });
await rafa.rpc("create_topic", { cid: geladeira, topic_title: "Luz que não apaga: mito ou verdade?", topic_body: "Alguém já filmou por dentro?", anon: false });
await rafa.rpc("create_topic", { cid: cinco, topic_title: "Já perdi um voo por causa disso", topic_body: "Não me orgulho. Mas dormi bem.", anon: true });
await teo.rpc("create_poll", { cid: geladeira, poll_question: "Qual é a melhor prateleira?", labels: ["A de cima", "A da porta", "A gaveta esquecida"], closes: null });
await bia.rpc("create_event", { cid: geladeira, event_title: "Encontrão da madrugada", event_at: new Date(Date.now() + 5 * 864e5).toISOString(), event_place: "Cozinha do Téo", event_body: "Cada um leva um pote sem tampa." });

await duda.rpc("add_video", { youtube: "aqz-KE-bpKQ", video_title: "Curta de animação que eu amo" });
await marina.rpc("add_video", { youtube: "aqz-KE-bpKQ", video_title: "Coelho gigante" });
await bia.rpc("send_message", { to_user: marina.id, msg_kind: "text", msg_body: "tá aí?" });
await marina.rpc("create_invite");
console.log(`Pronto: entre com marina@exemplo.local (ou bia, rafa, teo, duda, leco, equipe) e a senha ${SENHA}.`);
