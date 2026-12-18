import { Linking, Platform } from "react-native";

import { whatsAppAppUrl } from "@/domain/access";

/**
 * Opens WhatsApp with a wa.me link. On the web it goes straight to the WhatsApp app (whatsapp://), without the
 * api.whatsapp.com page in a new tab. Without the app installed nothing opens: "copiar link" sits next to the button.
 */
export function openWhatsApp(waMe: string): void {
  if (Platform.OS === "web") window.location.href = whatsAppAppUrl(waMe);
  else void Linking.openURL(waMe);
}
