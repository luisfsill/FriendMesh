import { useState } from "react";
import { Image, Modal, PanResponder, StyleSheet, useWindowDimensions, View } from "react-native";

import { centered, cropOf, type CropRect, type Framing, MAX_ZOOM, MIN_ZOOM, moveBy, type PhotoSize, shownSize, zoomTo } from "@/domain/crop";
import { space } from "@/theme";

import { AppText } from "./app-text";
import { Glass } from "./glass";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

interface Props {
  photo: PhotoSize & { uri: string };
  /** Recorta e envia. Se falhar, a janela fica aberta com o erro. */
  onDone: (crop: CropRect) => Promise<void>;
  onCancel: () => void;
}

/** Quanto cada toque em aproximar ou afastar muda o zoom. */
const STEP = 0.25;

/** Depois de escolher a foto: arrastar para posicionar e aproximar ou afastar (no celular, também com dois dedos). O quadrado é o que vira a foto do perfil. */
export function PhotoCrop({ photo, onDone, onCancel }: Props) {
  const { width } = useWindowDimensions();
  // O tamanho da janela fica fixo enquanto ela está aberta: o arrasto conta em pontos dessa janela.
  const [side] = useState(() => Math.max(200, Math.min(320, width - 4 * space.lg)));
  const [framing, setFraming] = useState<Framing>(() => centered(photo, side));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pan] = useState(() => {
    // Onde o gesto estava no último movimento: cada movimento aplica só a diferença.
    let last = { x: 0, y: 0, pinch: 0 };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        last = { x: 0, y: 0, pinch: 0 };
      },
      onPanResponderMove: (event, g) => {
        const touches = event.nativeEvent.touches ?? [];
        const dx = g.dx - last.x;
        const dy = g.dy - last.y;
        if (touches.length >= 2) {
          const d = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
          const before = last.pinch;
          last = { x: g.dx, y: g.dy, pinch: d };
          if (before > 0) setFraming((f) => zoomTo(photo, side, f, (f.zoom * d) / before));
          return;
        }
        last = { x: g.dx, y: g.dy, pinch: 0 };
        setFraming((f) => moveBy(photo, side, f, dx, dy));
      },
    });
  });
  const shown = shownSize(photo, side, framing.zoom);
  const zoom = (by: number) => setFraming((f) => zoomTo(photo, side, f, f.zoom + by));
  const save = () => {
    setBusy(true);
    setError(null);
    onDone(cropOf(photo, side, framing)).catch((e: Error) => {
      setError(e.message);
      setBusy(false);
    });
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.back}>
        <Glass style={styles.card}>
          <AppText variant="title3" accessibilityRole="header">
            Posicionar a foto
          </AppText>
          <AppText variant="footnote" color="secondaryLabel">
            Arraste a foto para escolher o pedaço que aparece no perfil. Use o zoom para aproximar ou afastar.
          </AppText>
          <View {...pan.panHandlers} style={[styles.frame, { width: side, height: side }]}>
            <Image source={{ uri: photo.uri }} style={{ position: "absolute", left: framing.x, top: framing.y, width: shown.width, height: shown.height }} />
          </View>
          <View style={styles.row}>
            <SmallButton label="− afastar" disabled={busy || framing.zoom <= MIN_ZOOM} onPress={() => zoom(-STEP)} />
            <AppText variant="footnote" color="secondaryLabel" accessibilityLiveRegion="polite">
              {`zoom ${Math.round(framing.zoom * 100)}%`}
            </AppText>
            <SmallButton label="+ aproximar" disabled={busy || framing.zoom >= MAX_ZOOM} onPress={() => zoom(STEP)} />
          </View>
          <ErrorLine text={error} />
          <View style={styles.row}>
            <SmallButton label="usar esta foto" strong loading={busy} onPress={save} />
            <SmallButton label="cancelar" disabled={busy} onPress={onCancel} />
          </View>
        </Glass>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.lg, backgroundColor: "rgba(20,45,85,0.45)" },
  card: { padding: space.lg, gap: space.md, alignItems: "center" },
  frame: { overflow: "hidden", backgroundColor: "#1B2A40", cursor: "grab", userSelect: "none", touchAction: "none" },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
});
