// Monta o banco do Supabase local com os arquivos de supabase/, na ordem certa, e roda os testes SQL.
// Uso: node scripts/banco-local.mjs [--testes] [arquivo.sql ...]   (antes: npx supabase start)
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const CONTAINER = "supabase_db_habitus";
const ORDER = [
  "schema", "admin", "social", "chat", "push", "selos", "perfil", "recados", "fotos", "comunidades", "moderacao", "feed", "convites", "virada",
];
const TESTS = ["perfil", "recados", "fotos", "comunidades", "moderacao", "feed", "dono", "convites", "selos", "virada", "chat"];

const read0 = (name) => readFileSync(new URL(`../supabase/${name}.sql`, import.meta.url), "utf8");

/** push.sql agenda chamadas para a função da produção: no banco local só as tabelas entram. */
function read(name) {
  const text = read0(name);
  if (name === "push") return text.split("-- De minuto em minuto")[0];
  // Os testes novos usam as ajudas de _ajuda.sql (que abre a transação) e incluem outros arquivos com <<nome.sql>>;
  // os antigos trazem a própria transação.
  if (!name.startsWith("tests/") || /^begin;/m.test(text)) return text;
  return `${read0("tests/_ajuda")}\n${text.replace(/-- <<([a-z-]+)\.sql>>/g, (_, part) => read0(part).replace(/^(begin|commit);$/gm, ""))}`;
}

function run(name) {
  const args = ["exec", "-i", CONTAINER, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-q"];
  const { status, stdout, stderr } = spawnSync("docker", args, { input: read(name), encoding: "utf8" });
  const lines = `${stdout}${stderr}`.split("\n").filter((l) => l.trim() && !/NOTICE: .*(does not exist, skipping|already exists, skipping)/.test(l));
  process.stdout.write(`${status === 0 ? "ok   " : "ERRO "} ${name}.sql\n`);
  if (lines.length) process.stdout.write(`${lines.map((l) => `      ${l}`).join("\n")}\n`);
  if (status !== 0) process.exit(1);
}

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith("--")).map((a) => a.replace(/^supabase\//, "").replace(/\.sql$/, ""));
if (args.includes("--testes")) for (const t of files.length ? files : TESTS) run(`tests/${t}`);
else for (const f of files.length ? files : ORDER) run(f);
