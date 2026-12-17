import { Platform } from "react-native";

// A entrada e o cadastro vêm prontos em HTML (public/index.html) para aparecer na hora. O app os substitui quando termina
// de carregar, sem perder o que já foi digitado.

const field = (id: string) => (Platform.OS === "web" ? (document.getElementById(id) as HTMLInputElement | null) : null);
const typed = (id: string) => field(id)?.value ?? "";

/** O formulário foi enviado antes de o app carregar: a tela do app envia assim que assume. */
const sent = () => Platform.OS === "web" && (window as { __entradaEnviada?: boolean }).__entradaEnviada === true;

export const takeEntry = () => ({ email: typed("entrada-email"), password: typed("entrada-senha"), sent: sent() && !document.documentElement.classList.contains("com-cadastro") });
export const takeSignUp = () => ({
  invite: typed("cadastro-convite"),
  name: typed("cadastro-nome"),
  birth: typed("cadastro-nascimento"),
  email: typed("cadastro-email"),
  password: typed("cadastro-senha"),
  accepted: field("cadastro-aceite")?.checked ?? false,
  sent: sent(),
});

/** Tira o HTML e devolve o foco ao mesmo campo, agora do app. */
export function removeEntry(): void {
  if (Platform.OS !== "web") return;
  const entry = document.getElementById("entrada");
  if (!entry) return;
  const label = document.activeElement?.getAttribute("data-campo");
  entry.remove();
  delete (window as { __entradaEnviada?: boolean }).__entradaEnviada;
  document.documentElement.classList.remove("com-entrada", "com-cadastro");
  if (!label) return;
  const inputs = [...document.querySelectorAll<HTMLInputElement>("#root input")];
  inputs.find((i) => i.getAttribute("aria-label") === label && i.offsetParent !== null)?.focus();
}
