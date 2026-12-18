import { useEffect } from "react";
import { Platform } from "react-native";

/** O nome da página na aba do navegador. */
export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    if (Platform.OS === "web") document.title = title ? `${title} - Friend Mesh` : "Friend Mesh";
  }, [title]);
}
