import { describe, expect, it } from "vitest";
import { NinjaModeEffect } from "../src/engine/effects/ninja/ninja-mode";
import { handSamples, shiftedOpenPalm } from "./fixtures/hand-samples";

const openPalm = (handIndex = 0, heldMs = 500) => ({ name: "open-palm", handIndex, heldMs }) as const;

describe("NinjaModeEffect", () => {
  it("charges an orb on the open palm and scales to palm size", () => {
    const effect = new NinjaModeEffect();
    effect.update([handSamples.openPalm], [openPalm()], 500);
    const orb = effect.snapshot().orb;

    expect(orb).not.toBeNull();
    expect(orb?.charge).toBeGreaterThan(0);
    expect(orb?.x).toBeCloseTo(0.5, 1);
    expect(orb?.y).toBeGreaterThan(0.4);
    expect(orb?.radius).toBeGreaterThan(0.035);
  });

  it("adds four wind blades when a second hand is visible", () => {
    const effect = new NinjaModeEffect();
    effect.update([handSamples.openPalm, shiftedOpenPalm(0.2)], [openPalm()], 500);

    expect(effect.snapshot().bladeCount).toBe(4);
  });

  it("throws in the direction of a fast open-palm flick", () => {
    const effect = new NinjaModeEffect();
    effect.update([handSamples.openPalm], [openPalm()], 0);
    effect.step(0);
    effect.update([shiftedOpenPalm(0.2)], [openPalm(0, 700)], 100);
    const beforeStep = effect.snapshot().orb;
    effect.step(150);
    const afterStep = effect.snapshot().orb;

    expect(beforeStep?.thrown).toBe(true);
    expect(afterStep?.x).toBeGreaterThan(beforeStep?.x ?? 0);
  });

  it("flashes and emits particles when the thrown orb hits the stage edge", () => {
    const effect = new NinjaModeEffect();
    effect.update([shiftedOpenPalm(0.35)], [openPalm()], 0);
    effect.step(0);
    effect.update([shiftedOpenPalm(0.55)], [openPalm(0, 700)], 100);
    let sawFlash = false;
    let particleCount = 0;
    for (let time = 50; time <= 500; time += 50) {
      effect.step(time);
      const frame = effect.snapshot();
      sawFlash ||= frame.hit !== null;
      particleCount = Math.max(particleCount, frame.particles.length);
    }
    const snapshot = effect.snapshot();

    expect(snapshot.orb).toBeNull();
    expect(sawFlash).toBe(true);
    expect(particleCount).toBeGreaterThan(0);
  });
});
