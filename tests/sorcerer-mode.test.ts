import { describe, expect, it } from "vitest";
import { SorcererModeEffect } from "../src/engine/effects/sorcerer/sorcerer-mode";
import { handSamples, shiftedOpenPalm, circleTraceHand } from "./fixtures/hand-samples";

describe("SorcererModeEffect", () => {
  it("places a rune circle on the hand holding two fingers", () => {
    const effect = new SorcererModeEffect();
    effect.update([handSamples.twoFingers], [{ name: "two-fingers", handIndex: 0, heldMs: 200 }], 300);

    const snapshot = effect.snapshot(300);
    expect(snapshot.runes).toHaveLength(1);
    expect(snapshot.runes[0]?.x).toBeCloseTo(0.512, 3);
    expect(snapshot.shield).toBeNull();
  });

  it("forms a shield between two open palms held together", () => {
    const effect = new SorcererModeEffect();
    effect.update(
      [shiftedOpenPalm(-0.08), shiftedOpenPalm(0.08)],
      [
        { name: "open-palm", handIndex: 0, heldMs: 200 },
        { name: "open-palm", handIndex: 1, heldMs: 200 },
        { name: "two-palms-together", handIndex: null, heldMs: 200 },
      ],
      400,
    );

    expect(effect.snapshot(400).shield).not.toBeNull();
  });

  it("opens a temporary portal after a finger circle and expires it", () => {
    const effect = new SorcererModeEffect();
    effect.update([circleTraceHand(0)], [{ name: "circle", handIndex: 0, heldMs: 0 }], 1000);

    expect(effect.snapshot(1200).portal?.age).toBeCloseTo(200 / 1800);
    expect(effect.snapshot(2800).portal).toBeNull();
  });

  it("clears all sorcerer effects on reset", () => {
    const effect = new SorcererModeEffect();
    effect.update([handSamples.twoFingers], [{ name: "two-fingers", handIndex: 0, heldMs: 200 }], 300);
    effect.reset();
    expect(effect.snapshot(400)).toEqual({ runes: [], shield: null, portal: null });
  });
});
