import { describe, expect, it } from "vitest";
import { GestureCalibration, readCalibrationProfile } from "../src/engine/gestures/calibration";
import { handSamples } from "./fixtures/hand-samples";

describe("gesture calibration", () => {
  it("records open-palm size and pinch distance over the calibration window", () => {
    const calibration = new GestureCalibration();
    calibration.start(100);
    calibration.sample(handSamples.openPalm, 1.6, true, false);
    calibration.sample(handSamples.pinch, 1.6, false, true);

    expect(calibration.remainingMs(15_100)).toBe(15_000);
    expect(calibration.finish(30_100)).toMatchObject({ handSamples: 1, pinchSamples: 1, calibratedAt: 30_100 });
    expect(calibration.running).toBe(false);
  });

  it("uses a safe pinch default if no pinch samples were recorded", () => {
    const calibration = new GestureCalibration();
    calibration.start(0);
    calibration.sample(handSamples.openPalm, 1, true, false);

    expect(calibration.finish(30_000)?.pinchRatio).toBe(0.42);
    expect(calibration.finish(31_000)).toBeNull();
  });

  it("rejects invalid stored calibration data", () => {
    expect(readCalibrationProfile("bad json")).toBeNull();
    expect(readCalibrationProfile(JSON.stringify({ handScale: 0, pinchRatio: 0.4 }))).toBeNull();
  });
});
