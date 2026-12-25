export const GESTURE_NAMES = [
  "open-palm",
  "fist",
  "pinch",
  "point",
  "two-fingers",
  "horns",
  "two-palms-together",
  "circle",
  "thumbs-up",
] as const;

export type GestureName = (typeof GESTURE_NAMES)[number];
export type GestureActivation = Readonly<{
  name: GestureName;
  handIndex: number | null;
  heldMs: number;
}>;

export type GestureHoldStatus = Readonly<{
  name: GestureName;
  handIndex: number | null;
  heldMs: number;
  progress: number;
}>;
