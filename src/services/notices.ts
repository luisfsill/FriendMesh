import { Platform } from "react-native";

import { log } from "./log";
import { ensurePushSubscription } from "./web-push";

// Avisos do navegador e do app instalado pela web. No nativo não há push ainda: a pessoa vê tudo ao abrir o app.

export type NoticePermission = "granted" | "denied" | "undetermined" | "unsupported";

export function noticePermission(): NoticePermission {
  if (Platform.OS !== "web" || typeof Notification === "undefined") return "unsupported";
  return Notification.permission === "default" ? "undetermined" : Notification.permission;
}

/** Pede a permissão (só a partir de um toque) e inscreve o aparelho nos avisos do servidor. */
export async function askNotices(): Promise<NoticePermission> {
  if (noticePermission() === "unsupported") return "unsupported";
  await Notification.requestPermission();
  if (noticePermission() === "granted") await ensurePushSubscription();
  return noticePermission();
}

/** Na abertura: quem já permitiu continua inscrito. */
export async function resumeNotices(): Promise<void> {
  if (noticePermission() === "granted") await ensurePushSubscription();
}

/** Aviso na hora; o mesmo `tag` troca o anterior (por exemplo, o push do servidor da mesma mensagem). */
export async function showMessageNotice(tag: string, title: string, body: string, url: string): Promise<void> {
  if (noticePermission() !== "granted") return;
  const options = { body, icon: "/icon-192.png", tag, renotify: false, silent: true, data: { url } };
  try {
    // O Chrome do Android só aceita aviso pelo service worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch (error) {
    log.error("could not show web notification", error);
  }
}
