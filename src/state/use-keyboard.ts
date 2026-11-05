import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

// Less than this, a smaller visual viewport is a pinch zoom or a browser bar, not the keyboard.
const MIN_KEYBOARD = 150;

export interface KeyboardFrame {
  shown: boolean;
  /** Web, keyboard up: where the visible part of the page starts and how tall it is (the keyboard covers the rest). */
  top: number;
  height: number;
}

const HIDDEN: KeyboardFrame = { shown: false, top: 0, height: 0 };

function webFrame(): KeyboardFrame {
  const vv = window.visualViewport;
  if (!vv) return HIDDEN;
  // Zoomed in, the visual viewport is smaller too: height × scale is the unzoomed size.
  const shown = window.innerHeight - vv.height * vv.scale > MIN_KEYBOARD;
  return shown ? { shown, top: vv.offsetTop, height: vv.height } : HIDDEN;
}

const same = (a: KeyboardFrame, b: KeyboardFrame) => a.shown === b.shown && a.top === b.top && a.height === b.height;

/**
 * Whether the on-screen keyboard is up. Native: the Keyboard events (iOS "Will", so the bottom room goes as it starts
 * sliding; Android only has "Did"). Web: the visual viewport, which the keyboard shrinks while the layout viewport (and
 * `position: fixed`) stays put, so a box pinned to the bottom sits away from the keyboard; `top`/`height` put it on the
 * visible part instead, with the field right above the keys as in a messaging app.
 */
export function useKeyboard(): KeyboardFrame {
  const [frame, setFrame] = useState(HIDDEN);
  useEffect(() => {
    if (Platform.OS === "web") {
      const vv = window.visualViewport;
      if (!vv) return;
      const update = () => setFrame((prev) => (same(prev, webFrame()) ? prev : webFrame()));
      vv.addEventListener("resize", update);
      vv.addEventListener("scroll", update);
      return () => {
        vv.removeEventListener("resize", update);
        vv.removeEventListener("scroll", update);
      };
    }
    const ios = Platform.OS === "ios";
    const up = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setFrame({ shown: true, top: 0, height: 0 }));
    const down = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setFrame(HIDDEN));
    return () => {
      up.remove();
      down.remove();
    };
  }, []);
  return frame;
}
