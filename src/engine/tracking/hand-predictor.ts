import type { TrackedHand } from "./smoother";

type HandFrame = Readonly<{ hands: readonly TrackedHand[]; timestampMs: number }>;

const MAX_PREDICTION_MS = 50;
const MAX_PREDICTED_STEP = 0.08;

export class HandPredictor {
  private previous: HandFrame | null = null;
  private current: HandFrame | null = null;

  update(hands: readonly TrackedHand[], timestampMs: number): void {
    this.previous = this.current;
    this.current = { hands, timestampMs };
  }

  predict(timestampMs: number): TrackedHand[] {
    if (!this.current) return [];
    const elapsedMs = Math.min(MAX_PREDICTION_MS, Math.max(0, timestampMs - this.current.timestampMs));
    const frameDeltaMs = this.previous ? this.current.timestampMs - this.previous.timestampMs : 0;
    if (!this.previous || elapsedMs === 0 || frameDeltaMs <= 0) return [...this.current.hands];

    const previousByLabel = new Map(this.previous.hands.map((hand) => [hand.label, hand]));
    const amount = elapsedMs / frameDeltaMs;
    return this.current.hands.map((hand) => {
      const previousHand = previousByLabel.get(hand.label);
      if (!previousHand) return hand;
      const landmarks = hand.landmarks.map((point, index) => {
        const previousPoint = previousHand.landmarks[index];
        if (!previousPoint) return point;
        const predictAxis = (axis: "x" | "y" | "z"): number => {
          const step = Math.max(-MAX_PREDICTED_STEP, Math.min(MAX_PREDICTED_STEP, (point[axis] - previousPoint[axis]) * amount));
          const predicted = point[axis] + step;
          return axis === "z" ? predicted : Math.max(0, Math.min(1, predicted));
        };
        return { x: predictAxis("x"), y: predictAxis("y"), z: predictAxis("z") };
      });
      return { ...hand, landmarks };
    });
  }

  reset(): void {
    this.previous = null;
    this.current = null;
  }
}
