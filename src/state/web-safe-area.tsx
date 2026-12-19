import { type ReactNode, useEffect, useState } from "react";
import { type EdgeInsets, SafeAreaInsetsContext } from "react-native-safe-area-context";

const ZERO: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** iOS 26 blurs a little below the status bar in the installed app; without this room the blur covers the top buttons. */
const BLUR = 10;

/** An invisible element whose padding is env(safe-area-inset-*). */
function createProbe(): HTMLElement {
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;height:100vh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(probe);
  return probe;
}

/**
 * The probe's padding, as insets of the layout viewport. The installed iPhone app lays the page out one top inset
 * shorter than the screen (innerHeight 793 on 852pt) and clips painting there, so the home indicator falls inside the
 * clipped band and the bottom inset shrinks by it.
 */
function measure(probe: HTMLElement): EdgeInsets {
  const style = getComputedStyle(probe);
  const clipped = Math.max(0, parseFloat(style.height) - window.innerHeight);
  const top = parseFloat(style.paddingTop) || 0;
  return {
    top: top > 0 ? top + BLUR : 0,
    right: parseFloat(style.paddingRight) || 0,
    bottom: Math.max(0, (parseFloat(style.paddingBottom) || 0) - clipped),
    left: parseFloat(style.paddingLeft) || 0,
  };
}

/**
 * Safe-area insets on the web, straight from CSS. Expo Router's web provider hands out zeros, and the library's
 * own clamps them against window.innerHeight, which the installed iPhone app reports one top inset short of the
 * screen (793 of 852pt): that inflated the bottom inset by 59pt and floated the tab bar.
 */
export function WebSafeAreaInsets({ children }: { children: ReactNode }) {
  const [insets, setInsets] = useState(ZERO);
  useEffect(() => {
    const probe = createProbe();
    // Same insets keep the same object: a new one would re-render the whole app on every resize.
    const update = () =>
      setInsets((prev) => {
        const next = measure(probe);
        return next.top === prev.top && next.right === prev.right && next.bottom === prev.bottom && next.left === prev.left ? prev : next;
      });
    // The probe stays in the page: iOS can fill in env() after the first frame without any window resize. Its first
    // call comes after the first layout, so hydration renders the same markup as the static export.
    const observer = new ResizeObserver(update);
    observer.observe(probe, { box: "border-box" });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      probe.remove();
    };
  }, []);
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}
