import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { space, useTheme } from "@/theme";

import { Icon } from "./icon";

// Let go past this, the message is answered; a reply arrow grows behind the bubble as the drag nears it.
const THRESHOLD = 56;
// The bubble follows the finger at half speed and stops a little past the arrow, as in WhatsApp.
const DRAG = 0.5;
const MAX = THRESHOLD + 16;
const BACK_MS = 180;

const buzz = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync();
};

/** Drag a message to the right to answer it (the quote shows in the composer). Taps and long presses inside still work. */
export function SwipeToReply({ children, onReply }: { children: ReactNode; onReply: () => void }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const armed = useSharedValue(false);
  const pan = usePanGesture({
    activeOffsetX: 12,
    failOffsetY: [-10, 10],
    onUpdate: (e) => {
      const next = Math.min(MAX, Math.max(0, e.translationX * DRAG));
      x.set(next);
      const past = next >= THRESHOLD;
      if (past !== armed.get()) {
        armed.set(past);
        if (past) scheduleOnRN(buzz);
      }
    },
    onDeactivate: () => {
      if (armed.get()) {
        armed.set(false);
        scheduleOnRN(onReply);
      }
      x.set(reduceMotion ? 0 : withTiming(0, { duration: BACK_MS }));
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const arrow = useAnimatedStyle(() => {
    const t = Math.min(1, x.get() / THRESHOLD);
    return { opacity: t, transform: [{ scale: 0.6 + 0.4 * t }] };
  });
  return (
    <View>
      <Animated.View style={[styles.arrow, arrow]} pointerEvents="none">
        <Icon ios="arrowshape.turn.up.left.fill" android="reply" size={22} color={colors.secondaryLabel} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={slide}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  arrow: { position: "absolute", left: space.sm, top: 0, bottom: 0, justifyContent: "center" },
});
