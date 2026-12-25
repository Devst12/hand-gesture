import type { TrackedHand } from "@/engine/tracking/smoother";
import { distance } from "./geometry";

export function isThumbsUp(hand: TrackedHand, active: boolean, aspectRatio = 1): boolean {
  if (hand.landmarks.length < 21) return false;
  const wrist = hand.landmarks[0];
  const thumbIp = hand.landmarks[2];
  const thumbTip = hand.landmarks[4];
  if (!wrist || !thumbIp || !thumbTip) return false;

  const thumbThreshold = active ? 1.08 : 1.2;
  if (distance(wrist, thumbTip, aspectRatio) <= distance(wrist, thumbIp, aspectRatio) * thumbThreshold) return false;

  const fingerPairs = [[6, 8], [10, 12], [14, 16], [18, 20]] as const;
  const curlThreshold = active ? 1.28 : 1.16;
  return fingerPairs.every(([pipIndex, tipIndex]) => {
    const pip = hand.landmarks[pipIndex];
    const tip = hand.landmarks[tipIndex];
    return Boolean(pip && tip && distance(wrist, tip, aspectRatio) <= distance(wrist, pip, aspectRatio) * curlThreshold);
  });
}
