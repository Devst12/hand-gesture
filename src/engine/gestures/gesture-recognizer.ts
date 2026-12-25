import type { TrackedHand } from "@/engine/tracking/smoother";
import { CircleDetector } from "./circle-detector";
import { classifyHandPose, distance, palmCenter, palmScale } from "./geometry";
import { isThumbsUp } from "./thumbs-up";
import type { GestureActivation, GestureHoldStatus, GestureName } from "./types";
import type { GestureCalibrationProfile } from "./calibration";

type HeldState = {
  name: GestureName;
  handIndex: number | null;
  startedAt: number;
  active: boolean;
  absentSince: number | null;
};

const HOLD_MS = 150;
const OFF_GRACE_MS = 90;

export class GestureRecognizer {
  private states = new Map<string, HeldState>();
  private readonly circleDetector = new CircleDetector();

  update(hands: readonly TrackedHand[], timestampMs: number, aspectRatio = 1, calibration?: GestureCalibrationProfile): GestureActivation[] {
    const candidates = new Set<string>();
    const circleEvents: GestureActivation[] = [];

    hands.forEach((hand, handIndex) => {
      const activeForHand = new Set<GestureName>();
      for (const state of this.states.values()) {
        if (state.active && state.handIndex === handIndex) activeForHand.add(state.name);
      }
      const measuredScale = palmScale(hand, aspectRatio);
      const handIsLargeEnough = !calibration || measuredScale >= calibration.handScale * 0.3;
      const pose = !handIsLargeEnough
        ? null
        : isThumbsUp(hand, activeForHand.has("thumbs-up"), aspectRatio)
          ? "thumbs-up"
          : classifyHandPose(hand, activeForHand, aspectRatio, calibration);
      if (pose) candidates.add(this.key(pose, handIndex));
      const circleDetected = this.circleDetector.update(handIndex, hand, timestampMs, aspectRatio);
      if (circleDetected && (pose === "point" || activeForHand.has("point"))) {
        circleEvents.push({ name: "circle", handIndex, heldMs: 0 });
      }
    });

    if (hands.length >= 2) {
      const first = hands[0];
      const second = hands[1];
      if (first && second) {
        const active = this.states.get(this.key("two-palms-together", null))?.active ?? false;
        const scale = (palmScale(first, aspectRatio) + palmScale(second, aspectRatio)) / 2;
        const distanceBetween = distance(palmCenter(first), palmCenter(second), aspectRatio);
        const threshold = (active ? 1.25 : 0.94) * scale;
        const handSizesValid = !calibration || [first, second].every((hand) => palmScale(hand, aspectRatio) >= calibration.handScale * 0.3);
        if (scale > 0 && handSizesValid && distanceBetween <= threshold) candidates.add(this.key("two-palms-together", null));
      }
    }

    for (const [key, state] of this.states) {
      if (candidates.has(key)) {
        state.absentSince = null;
      } else if (state.active) {
        state.absentSince ??= timestampMs;
        if (timestampMs - state.absentSince >= OFF_GRACE_MS) this.states.delete(key);
      } else {
        this.states.delete(key);
      }
    }

    for (const key of candidates) {
      let state = this.states.get(key);
      if (!state) {
        const [name, handIndex] = this.parseKey(key);
        state = { name, handIndex, startedAt: timestampMs, active: false, absentSince: null };
        this.states.set(key, state);
      }
      if (timestampMs - state.startedAt >= HOLD_MS) state.active = true;
    }

    const active = [...this.states.values()]
      .filter((state) => state.active)
      .map((state) => ({ name: state.name, handIndex: state.handIndex, heldMs: Math.max(0, timestampMs - state.startedAt) }));
    return [...active, ...circleEvents];
  }

  holdStatus(timestampMs: number): GestureHoldStatus | null {
    const current = [...this.states.values()]
      .filter((state) => state.absentSince === null)
      .sort((first, second) => second.startedAt - first.startedAt)[0];
    if (!current) return null;
    const heldMs = Math.max(0, timestampMs - current.startedAt);
    const targetMs = current.name === "thumbs-up" ? 600 : HOLD_MS;
    return {
      name: current.name,
      handIndex: current.handIndex,
      heldMs,
      progress: Math.min(1, heldMs / targetMs),
    };
  }

  reset(): void {
    this.states.clear();
    this.circleDetector.reset();
  }

  private key(name: GestureName, handIndex: number | null): string {
    return `${name}:${handIndex === null ? "pair" : handIndex}`;
  }

  private parseKey(key: string): [GestureName, number | null] {
    const separator = key.lastIndexOf(":");
    const name = key.slice(0, separator) as GestureName;
    const suffix = key.slice(separator + 1);
    return [name, suffix === "pair" ? null : Number(suffix)];
  }
}
