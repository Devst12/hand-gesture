import type { GestureActivation } from "@/engine/gestures/types";

export type WakeAction = "wake" | "sleep";
const WAKE_HOLD_MS = 600;

export class WakeGestureController {
  private triggeredForHold = false;

  update(gestures: readonly GestureActivation[], awake: boolean): WakeAction | null {
    const thumbsUp = gestures.find((gesture) => gesture.name === "thumbs-up");
    if (!thumbsUp) {
      this.triggeredForHold = false;
      return null;
    }
    if (this.triggeredForHold || thumbsUp.heldMs < WAKE_HOLD_MS) return null;
    this.triggeredForHold = true;
    return awake ? "sleep" : "wake";
  }

  reset(): void {
    this.triggeredForHold = false;
  }
}
