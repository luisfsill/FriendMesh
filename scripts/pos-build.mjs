// Depois do `expo export`:
// 1. A entrada e o cadastro em HTML aparecem sozinhos e o app só carrega quando precisa. Com conta aberta ou em outro
//    endereço, carrega na hora; neles, no primeiro toque, tecla ou foco.
// 2. Termos e privacidade viram páginas prontas, sem o app.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";

const DIST = new URL("../dist/", import.meta.url);
const SITE = "https://friendmeshhub.vercel.app";
const html = readFileSync(new URL("index.html", DIST), "utf8");
const TAG = /\s*<script\b[^>]*\bsrc="(\/_expo\/static\/js\/web\/[^"]+)"[^>]*><\/script>/g;
const files = [...html.matchAll(TAG)].map((m) => m[1]);
if (files.length === 0) throw new Error("pos-build: nenhum arquivo do app encontrado em dist/index.html");
// Tela em arquivo separado é baixada só no clique; se a rede falha nessa hora, a página fica vazia.
const apart = readdirSync(new URL("_expo/static/js/web/", DIST)).filter((f) => f.endsWith(".js") && !files.some((src) => src.endsWith(`/${f}`)));
if (apart.length) throw new Error(`pos-build: telas fora do arquivo principal (asyncRoutes em app.json): ${apart.join(", ")}`);

/** Troca um trecho que precisa existir: se o index.html mudar, o build para aqui em vez de publicar errado. */
function swap(text, from, to) {
  if (!text.includes(from)) throw new Error(`pos-build: trecho não encontrado: ${from}`);
  return text.replace(from, () => to);
}

function write(path, text) {
  const file = new URL(path, DIST);
  mkdirSync(new URL(".", file), { recursive: true });
  writeFileSync(file, text);
}

// Entrada e cadastro ----------------------------------------------------------------

const loader = `<script>
      (function () {
        var files = ${JSON.stringify(files)}, started = false;
        function load() {
          if (started) return;
          started = true;
          files.forEach(function (src) {
            var s = document.createElement("script");
            s.src = src;
            s.async = false;
            document.body.appendChild(s);
          });
        }
        if (!window.__entrada) return load();
        ["pointerdown", "pointermove", "keydown", "focusin", "touchstart", "scroll", "submit"].forEach(function (type) {
          addEventListener(type, load, { once: true, passive: true });
        });
      })();
    </script>`;

let page = html.replace(TAG, "");
page = swap(page, "</head>", `  <meta name="habitus-app" content="${files.join(" ")}" />\n  </head>`);
page = swap(page, "</body>", `  ${loader}\n  </body>`);
write("index.html", page);

const canonical = (path) => `<link rel="canonical" href="${SITE}${path}" />`;
const TITLE = /<title>[^<]*<\/title>/.exec(page)[0];
const DESCRIPTION = /<meta name="description"[^>]*>/.exec(page)[0];
const titled = (text, title, description, path) =>
  swap(swap(swap(text, TITLE, `<title>${title} - Friend Mesh</title>`), DESCRIPTION, `<meta name="description" content="${description}" />`), canonical("/"), canonical(path));
write("auth/criar/index.html", titled(page, "Crie a sua conta", "Crie a sua conta no Friend Mesh: scraps, depoimentos, comunidades e álbuns de fotos com os seus amigos. Para maiores de 18 anos.", "/auth/criar"));

// Textos legais -----------------------------------------------------------------------

// O Node lê TypeScript, mas não completa o ".ts" dos imports.
registerHooks({ resolve: (name, context, next) => next(/^\.\/[a-z-]+$/.test(name) ? `${name}.ts` : name, context) });
const { PRIVACY, TERMS } = await import("../src/domain/legal.ts");
const safe = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const logo = /<svg [^>]*aria-label="Friend Mesh"[\s\S]*?<\/svg>/.exec(html)[0];
const STYLE = `<style>
      body { margin: 0; background: #d8e4f4; color: #333; font: 15px/21px Verdana, Tahoma, "DejaVu Sans", sans-serif; }
      a { color: #1f6296; }
      header { background: #4672aa; }
      header div, main { box-sizing: border-box; }
      header div { display: flex; align-items: center; gap: 14px; }
      header a { color: #fff; text-decoration: none; padding: 12px 10px; }
      header .logo { background: #fff; padding: 11px 12px; line-height: 0; }
      header svg { height: 22px; width: 166px; }
      main { width: calc(100% - 20px); margin: 10px auto; background: #fff; padding: 18px; border-radius: 6px 40px 6px 6px; box-shadow: 0 1px 2px rgba(50, 90, 140, 0.28); }
      h1 { font-size: 22px; line-height: 28px; font-weight: 400; margin: 0; }
      h2 { font-size: 15px; line-height: 20px; margin: 18px 0 8px; }
      p { margin: 0 0 8px; color: #5a626c; }
      footer { background: #b9cbe7; padding: 4px 10px; text-align: center; font-size: 13px; }
      footer a { color: #174b73; display: inline-block; padding: 12px 8px; text-decoration: none; }
      a:hover { text-decoration: underline; }
      @media (min-width: 640px) { body, h2 { font-size: 12px; line-height: 17px; } h1 { font-size: 20px; line-height: 26px; } }
    </style>`;

for (const [doc, path, description] of [
  [TERMS, "/legal/terms", "As regras para usar o Friend Mesh: quem pode ter conta, o que não pode ser publicado, denúncias e suspensão."],
  [PRIVACY, "/legal/privacy", "Quais dados o Friend Mesh guarda, quem vê cada um, por quanto tempo e como pedir a exclusão."],
]) {
  write(
    `${path.slice(1)}/index.html`,
    `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safe(doc.title)} - Friend Mesh</title>
    <meta name="description" content="${safe(description)}" />
    ${canonical(path)}
    <link rel="icon" type="image/png" href="/favicon.png" />
    <meta name="theme-color" content="#FFFFFF" />
    ${STYLE}
  </head>
  <body>
    <header><div><a class="logo" href="/">${logo}</a><a href="/">Início</a></div></header>
    <main>
      <h1>${safe(doc.title)}</h1>
      <p>Versão de ${doc.version.split("-").reverse().join("/")}</p>
      ${doc.sections.map((s) => `<h2>${safe(s.title)}</h2>\n      ${s.paragraphs.map((p) => `<p>${safe(p)}</p>`).join("\n      ")}`).join("\n      ")}
    </main>
    <footer>Friend Mesh <a href="/legal/terms">Termos de uso</a> <a href="/legal/privacy">Privacidade</a></footer>
  </body>
</html>
`,
  );
}
console.log(`pos-build: ${files.length} arquivo(s) do app sob demanda; entrada, cadastro, termos e privacidade em HTML.`);
