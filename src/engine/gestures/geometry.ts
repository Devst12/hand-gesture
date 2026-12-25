import type { Point3, TrackedHand } from "@/engine/tracking/smoother";
import type { GestureName } from "./types";

export function distance(a: Point3, b: Point3, aspectRatio = 1): number {
  return Math.hypot((a.x - b.x) * aspectRatio, a.y - b.y, (a.z - b.z) * aspectRatio);
}

export function palmScale(hand: TrackedHand, aspectRatio = 1): number {
  const wrist = hand.landmarks[0];
  const middleBase = hand.landmarks[9];
  const indexBase = hand.landmarks[5];
  const pinkyBase = hand.landmarks[17];
  if (!wrist || !middleBase || !indexBase || !pinkyBase) return 0;
  return Math.max(distance(wrist, middleBase, aspectRatio), distance(indexBase, pinkyBase, aspectRatio));
}

function fingerExtended(hand: TrackedHand, pipIndex: number, tipIndex: number, threshold: number, aspectRatio: number): boolean {
  const wrist = hand.landmarks[0];
  const pip = hand.landmarks[pipIndex];
  const tip = hand.landmarks[tipIndex];
  if (!wrist || !pip || !tip) return false;
  const pipRadius = distance(wrist, pip, aspectRatio);
  const tipRadius = distance(wrist, tip, aspectRatio);
  return tipRadius > pipRadius * threshold;
}

export function classifyHandPose(
  hand: TrackedHand,
  active: ReadonlySet<GestureName> = new Set(),
  aspectRatio = 1,
  calibration?: Readonly<{ handScale: number; pinchRatio: number }>,
): GestureName | null {
  if (hand.landmarks.length < 21) return null;
  const scale = palmScale(hand, aspectRatio);
  const wrist = hand.landmarks[0];
  const thumbTip = hand.landmarks[4];
  const thumbIp = hand.landmarks[2];
  const indexPip = hand.landmarks[6];
  const indexTip = hand.landmarks[8];
  if (scale <= 0 || (calibration && scale < calibration.handScale * 0.3) || !wrist || !thumbTip || !thumbIp || !indexPip || !indexTip) return null;

  const pinchRatio = calibration?.pinchRatio ?? 0.42;
  const pinchLimit = (active.has("pinch") ? Math.max(pinchRatio, 0.62) : pinchRatio) * scale;
  const indexOpenEnoughForPinch = distance(wrist, indexTip, aspectRatio) > distance(wrist, indexPip, aspectRatio) * 1.02;
  if (indexOpenEnoughForPinch && distance(thumbTip, indexTip, aspectRatio) <= pinchLimit) return "pinch";

  const flexedHandOffThreshold = active.has("fist") ? 1.32 : 1.2;
  const threshold = (gestures: readonly GestureName[]) => gestures.some((gesture) => active.has(gesture)) ? 1.08 : flexedHandOffThreshold;
  const thumbThreshold = active.has("open-palm") ? 1.08 : flexedHandOffThreshold;
  const thumbExtended = distance(wrist, thumbTip, aspectRatio) > distance(wrist, thumbIp, aspectRatio) * thumbThreshold;
  const index = fingerExtended(hand, 6, 8, threshold(["point", "two-fingers", "horns", "open-palm"]), aspectRatio);
  const middle = fingerExtended(hand, 10, 12, threshold(["two-fingers", "open-palm"]), aspectRatio);
  const ring = fingerExtended(hand, 14, 16, threshold(["open-palm"]), aspectRatio);
  const pinky = fingerExtended(hand, 18, 20, threshold(["horns", "open-palm"]), aspectRatio);

  if (index && middle && ring && pinky && thumbExtended) return "open-palm";
  if (!index && !middle && !ring && !pinky) return "fist";
  if (index && !middle && !ring && !pinky) return "point";
  if (index && middle && !ring && !pinky) return "two-fingers";
  if (index && !middle && !ring && pinky) return "horns";
  return null;
}

export function palmCenter(hand: TrackedHand): Point3 {
  const indices = [0, 5, 9, 13, 17] as const;
  const points = indices.map((index) => hand.landmarks[index]).filter((point): point is Point3 => point !== undefined);
  if (points.length === 0) return { x: 0, y: 0, z: 0 };
  const total = points.reduce((center, point) => ({ x: center.x + point.x, y: center.y + point.y, z: center.z + point.z }), { x: 0, y: 0, z: 0 });
  return { x: total.x / points.length, y: total.y / points.length, z: total.z / points.length };
}
