import { createElement, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, View } from "react-native";

import { radius } from "@/theme";

import { AppText } from "./app-text";

/** Miniatura do YouTube. Na web o player só carrega depois do toque; no nativo o vídeo abre no YouTube. */
export function VideoPlayer({ youtubeId, title }: { youtubeId: string; title: string }) {
  const [on, setOn] = useState(false);
  if (on && Platform.OS === "web") {
    return (
      <View style={styles.frame}>
        {createElement("iframe", {
          src: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1`,
          title,
          allow: "autoplay; encrypted-media; fullscreen",
          referrerPolicy: "strict-origin-when-cross-origin",
          style: { width: "100%", height: "100%", border: 0 },
        })}
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Assistir: ${title}`} onPress={() => (Platform.OS === "web" ? setOn(true) : void Linking.openURL(`https://youtu.be/${youtubeId}`))} style={styles.frame}>
      <Image source={{ uri: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={styles.play}>
        <AppText variant="title2" style={styles.arrow}>
          ▶
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  play: { width: 52, height: 36, borderRadius: radius.lg, backgroundColor: "rgba(198,55,44,0.92)", alignItems: "center", justifyContent: "center" },
  arrow: { color: "#FFFFFF" },
});
