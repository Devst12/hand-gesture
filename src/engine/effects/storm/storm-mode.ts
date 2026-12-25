import type { GestureActivation } from "@/engine/gestures/types";
import { palmCenter, palmScale } from "@/engine/gestures/geometry";
import type { TrackedHand } from "@/engine/tracking/smoother";

export type StormPalmEffect = Readonly<{ x: number; y: number; radius: number; power: number; tilt: number }>;
export type StormArc = Readonly<{ fromX: number; fromY: number; toX: number; toY: number; power: number }>;
export type StormSnapshot = Readonly<{
  charges: readonly StormPalmEffect[];
  seals: readonly StormPalmEffect[];
  arc: StormArc | null;
  shakeX: number;
  shakeY: number;
}>;

function tilt(hand: TrackedHand): number {
  const indexBase = hand.landmarks[5];
  const pinkyBase = hand.landmarks[17];
  if (!indexBase || !pinkyBase) return 0;
  return Math.atan2(pinkyBase.y - indexBase.y, pinkyBase.x - indexBase.x);
}

export class StormModeEffect {
  private charges: StormPalmEffect[] = [];
  private seals: StormPalmEffect[] = [];
  private arc: StormArc | null = null;

  update(hands: readonly TrackedHand[], gestures: readonly GestureActivation[], timestampMs: number, active: boolean): void {
    if (!active) {
      this.reset();
      return;
    }
    const makePalmEffects = (gestureName: "fist" | "horns"): StormPalmEffect[] => gestures
      .filter((gesture) => gesture.name === gestureName && gesture.handIndex !== null)
      .flatMap((gesture) => {
        const hand = gesture.handIndex === null ? undefined : hands[gesture.handIndex];
        if (!hand) return [];
        const center = palmCenter(hand);
        return [{
          x: center.x,
          y: center.y,
          radius: Math.max(0.055, palmScale(hand) * 0.78),
          power: gestureName === "fist" ? Math.min(1, gesture.heldMs / 1000) : 1,
          tilt: tilt(hand) + timestampMs * (gestureName === "fist" ? 0.0016 : 0.0005),
        }];
      });

    this.charges = makePalmEffects("fist");
    this.seals = makePalmEffects("horns");
    const first = hands[0];
    const second = hands[1];
    this.arc = first && second
      ? (() => {
          const from = palmCenter(first);
          const to = palmCenter(second);
          return { fromX: from.x, fromY: from.y, toX: to.x, toY: to.y, power: 0.7 };
        })()
      : null;
  }

  snapshot(timestampMs: number): StormSnapshot {
    const chargePower = this.charges.reduce((maximum, charge) => Math.max(maximum, charge.power), 0);
    const intensity = Math.max(chargePower * 0.58, this.seals.length > 0 ? 0.3 : 0, this.arc ? 0.55 : 0);
    return {
      charges: this.charges,
      seals: this.seals,
      arc: this.arc,
      shakeX: intensity === 0 ? 0 : Math.sin(timestampMs * 0.051) * intensity * 1.5,
      shakeY: intensity === 0 ? 0 : Math.cos(timestampMs * 0.047) * intensity * 1.2,
    };
  }

  reset(): void {
    this.charges = [];
    this.seals = [];
    this.arc = null;
  }
}
