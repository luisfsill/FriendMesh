import { log } from "./log";
import { supabase } from "./supabase";

// Web Push: avisos de recado, depoimento, amizade e mensagem, enviados pela função `push-send` (supabase/push.sql),
// que chegam com o app fechado.
const VAPID_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;

function supported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && !!VAPID_PUBLIC_KEY && !!supabase;
}

// getRegistration, not `ready`: `ready` never settles when the worker failed to register (e.g. dev server).
async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

/**
 * Subscribes this browser (notification permission must already be granted) and
 * saves the subscription for the signed-in account. Returns whether push is now active.
 */
export async function ensurePushSubscription(): Promise<boolean> {
  if (!supported() || !supabase) return false;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.active) return false;
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY }));
    const { endpoint, keys } = subscription.toJSON();
    if (!endpoint || !keys?.p256dh || !keys.auth) return false;
    const { error } = await supabase.from("push_subscriptions").upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: "endpoint" });
    if (error) throw error;
    return true;
  } catch (error) {
    log.warn("web push unavailable, notices only while the app is open", error);
    return false;
  }
}

/** On sign-out: this browser stops receiving the account's notices. */
export async function forgetPushDevice(): Promise<void> {
  if (!supported() || !supabase) return;
  try {
    const subscription = await currentSubscription();
    if (!subscription) return;
    await supabase.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
    await subscription.unsubscribe();
  } catch (error) {
    log.warn("could not forget push device", error);
  }
}
