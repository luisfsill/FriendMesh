/** Native: still water behind each page (the web draws live water instead, water-backdrop.web.tsx). */
export { StillWater as WaterBackdrop } from "./still-water";

/** Native: the still water has nothing to shake; the web's live water does (water-backdrop.web.tsx). */
export function shakeWater(): void {}
