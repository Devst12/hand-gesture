import { describe, expect, it } from "vitest";
import { HandPredictor } from "../src/engine/tracking/hand-predictor";
import type { TrackedHand } from "../src/engine/tracking/smoother";

const hand = (x: number): TrackedHand => ({
  label: "Left",
  score: 1,
  landmarks: [{ x, y: 0.5, z: 0 }],
});

describe("HandPredictor", () => {
  it("extends recent fingertip motion for a short render interval", () => {
    const predictor = new HandPredictor();
    predictor.update([hand(0.4)], 100);
    predictor.update([hand(0.5)], 120);

    expect(predictor.predict(130)[0]?.landmarks[0]?.x).toBeCloseTo(0.55);
  });

  it("caps predicted movement and resets without retaining stale hands", () => {
    const predictor = new HandPredictor();
    predictor.update([hand(0.1)], 100);
    predictor.update([hand(0.9)], 101);
    expect(predictor.predict(151)[0]?.landmarks[0]?.x).toBeCloseTo(0.98);

    predictor.reset();
    expect(predictor.predict(200)).toEqual([]);
  });
});
