import type { ReactNode } from "react";
import { useEffect } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

/** The sideways jolts of a shake (points), one every `SHAKE_STEP_MS`; the web's water shakes in step (water-backdrop.web.tsx). */
export const SHAKE_PX: readonly number[] = [8, -8, 8, -8, 6, -6, 4, -4];
export const SHAKE_STEP_MS = 50;

/** Shakes its content sideways for about half a second each time `trigger` changes (not on mount, not for 0). */
export function ShakeView({ trigger, style, children }: { trigger: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    if (trigger === 0 || reduced) return;
    x.value = withSequence(
      ...SHAKE_PX.map((to) => withTiming(to, { duration: SHAKE_STEP_MS })),
      withTiming(0, { duration: SHAKE_STEP_MS }),
    );
  }, [trigger, reduced, x]);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[style, shake]}>{children}</Animated.View>;
}
