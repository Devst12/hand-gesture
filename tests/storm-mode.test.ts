import { describe, expect, it } from "vitest";
import { StormModeEffect } from "../src/engine/effects/storm/storm-mode";
import { handSamples, shiftedOpenPalm } from "./fixtures/hand-samples";

describe("StormModeEffect", () => {
  it("charges green lightning from a held fist", () => {
    const effect = new StormModeEffect();
    effect.update([handSamples.fist], [{ name: "fist", handIndex: 0, heldMs: 500 }], 1000, true);

    const snapshot = effect.snapshot(1000);
    expect(snapshot.charges).toHaveLength(1);
    expect(snapshot.charges[0]?.power).toBe(0.5);
    expect(Math.abs(snapshot.shakeX)).toBeLessThanOrEqual(0.88);
  });

  it("places a hex seal on a hand showing horns", () => {
    const effect = new StormModeEffect();
    effect.update([handSamples.horns], [{ name: "horns", handIndex: 0, heldMs: 200 }], 500, true);

    expect(effect.snapshot(500).seals).toHaveLength(1);
  });

  it("arcs between two tracked hands while Storm is awake", () => {
    const effect = new StormModeEffect();
    effect.update([shiftedOpenPalm(-0.2), shiftedOpenPalm(0.2)], [], 700, true);

    expect(effect.snapshot(700).arc).toMatchObject({ fromX: expect.any(Number), toX: expect.any(Number), power: 0.7 });
  });

  it("clears effects and shake when Storm is inactive", () => {
    const effect = new StormModeEffect();
    effect.update([handSamples.fist], [{ name: "fist", handIndex: 0, heldMs: 800 }], 900, true);
    effect.update([shiftedOpenPalm(-0.2), shiftedOpenPalm(0.2)], [], 1000, false);

    expect(effect.snapshot(1000)).toEqual({ charges: [], seals: [], arc: null, shakeX: 0, shakeY: 0 });
  });
});
