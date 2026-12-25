import type { Point3, TrackedHand } from "@/engine/tracking/smoother";
import type { GestureName } from "./types";

export function distance(a: Point3, b: Point3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function palmScale(hand: TrackedHand): number {
  const wrist = hand.landmarks[0];
  const middleBase = hand.landmarks[9];
  const indexBase = hand.landmarks[5];
  const pinkyBase = hand.landmarks[17];
  if (!wrist || !middleBase || !indexBase || !pinkyBase) return 0;
  return Math.max(distance(wrist, middleBase), distance(indexBase, pinkyBase));
}

function fingerExtended(hand: TrackedHand, pipIndex: number, tipIndex: number, threshold: number): boolean {
  const wrist = hand.landmarks[0];
  const pip = hand.landmarks[pipIndex];
  const tip = hand.landmarks[tipIndex];
  if (!wrist || !pip || !tip) return false;
  const pipRadius = distance(wrist, pip);
  const tipRadius = distance(wrist, tip);
  return tipRadius > pipRadius * threshold;
}

export function classifyHandPose(hand: TrackedHand, active: ReadonlySet<GestureName> = new Set()): GestureName | null {
  if (hand.landmarks.length < 21) return null;
  const scale = palmScale(hand);
  const wrist = hand.landmarks[0];
  const thumbTip = hand.landmarks[4];
  const thumbIp = hand.landmarks[2];
  const indexPip = hand.landmarks[6];
  const indexTip = hand.landmarks[8];
  if (scale <= 0 || !wrist || !thumbTip || !thumbIp || !indexPip || !indexTip) return null;

  const pinchLimit = (active.has("pinch") ? 0.62 : 0.42) * scale;
  const indexOpenEnoughForPinch = distance(wrist, indexTip) > distance(wrist, indexPip) * 1.02;
  if (indexOpenEnoughForPinch && distance(thumbTip, indexTip) <= pinchLimit) return "pinch";

  const flexedHandOffThreshold = active.has("fist") ? 1.32 : 1.2;
  const threshold = (gestures: readonly GestureName[]) => gestures.some((gesture) => active.has(gesture)) ? 1.08 : flexedHandOffThreshold;
  const thumbThreshold = active.has("open-palm") ? 1.08 : flexedHandOffThreshold;
  const thumbExtended = distance(wrist, thumbTip) > distance(wrist, thumbIp) * thumbThreshold;
  const index = fingerExtended(hand, 6, 8, threshold(["point", "two-fingers", "horns", "open-palm"]));
  const middle = fingerExtended(hand, 10, 12, threshold(["two-fingers", "open-palm"]));
  const ring = fingerExtended(hand, 14, 16, threshold(["open-palm"]));
  const pinky = fingerExtended(hand, 18, 20, threshold(["horns", "open-palm"]));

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
