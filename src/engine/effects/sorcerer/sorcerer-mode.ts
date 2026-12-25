import type { GestureActivation } from "@/engine/gestures/types";
import { palmCenter, palmScale } from "@/engine/gestures/geometry";
import type { TrackedHand } from "@/engine/tracking/smoother";

export type SorcererCircle = Readonly<{ x: number; y: number; radius: number; rotation: number; tilt: number }>;
export type SorcererShield = Readonly<{ x: number; y: number; radius: number; rotation: number }>;
export type SorcererPortal = Readonly<{ x: number; y: number; radius: number; age: number; rotation: number }>;
export type SorcererSnapshot = Readonly<{
  runes: readonly SorcererCircle[];
  shield: SorcererShield | null;
  portal: SorcererPortal | null;
}>;

type PortalState = { x: number; y: number; radius: number; startedAt: number; rotation: number };

const PORTAL_LIFETIME_MS = 1800;

function handTilt(hand: TrackedHand): number {
  const indexBase = hand.landmarks[5];
  const pinkyBase = hand.landmarks[17];
  if (!indexBase || !pinkyBase) return 0;
  return Math.atan2(pinkyBase.y - indexBase.y, pinkyBase.x - indexBase.x);
}

export class SorcererModeEffect {
  private runes: SorcererCircle[] = [];
  private shield: SorcererShield | null = null;
  private portal: PortalState | null = null;

  update(hands: readonly TrackedHand[], gestures: readonly GestureActivation[], timestampMs: number): void {
    this.runes = gestures
      .filter((gesture) => gesture.name === "two-fingers" && gesture.handIndex !== null)
      .flatMap((gesture) => {
        const hand = gesture.handIndex === null ? undefined : hands[gesture.handIndex];
        if (!hand) return [];
        const center = palmCenter(hand);
        return [{ x: center.x, y: center.y, radius: Math.max(0.055, palmScale(hand) * 0.82), rotation: timestampMs * 0.0011, tilt: handTilt(hand) }];
      });

    const pairGesture = gestures.some((gesture) => gesture.name === "two-palms-together");
    const openPalms = gestures.filter((gesture) => gesture.name === "open-palm" && gesture.handIndex !== null);
    if (pairGesture && openPalms.length >= 2) {
      const first = hands[openPalms[0]?.handIndex ?? -1];
      const second = hands[openPalms[1]?.handIndex ?? -1];
      if (first && second) {
        const firstCenter = palmCenter(first);
        const secondCenter = palmCenter(second);
        this.shield = {
          x: (firstCenter.x + secondCenter.x) / 2,
          y: (firstCenter.y + secondCenter.y) / 2,
          radius: Math.max(0.13, (palmScale(first) + palmScale(second)) * 0.72),
          rotation: (handTilt(first) + handTilt(second)) / 2,
        };
      }
    } else {
      this.shield = null;
    }

    const circle = gestures.find((gesture) => gesture.name === "circle" && gesture.handIndex !== null);
    if (circle?.handIndex !== null && circle?.handIndex !== undefined) {
      const hand = hands[circle.handIndex];
      if (hand) {
        const center = palmCenter(hand);
        this.portal = {
          x: center.x,
          y: center.y,
          radius: Math.max(0.1, palmScale(hand) * 1.25),
          startedAt: timestampMs,
          rotation: handTilt(hand),
        };
      }
    }
    if (this.portal && timestampMs - this.portal.startedAt >= PORTAL_LIFETIME_MS) this.portal = null;
  }

  snapshot(timestampMs: number): SorcererSnapshot {
    const portal = this.portal && timestampMs - this.portal.startedAt < PORTAL_LIFETIME_MS
      ? { x: this.portal.x, y: this.portal.y, radius: this.portal.radius, age: Math.max(0, timestampMs - this.portal.startedAt) / PORTAL_LIFETIME_MS, rotation: this.portal.rotation }
      : null;
    return { runes: this.runes, shield: this.shield, portal };
  }

  reset(): void {
    this.runes = [];
    this.shield = null;
    this.portal = null;
  }
}
