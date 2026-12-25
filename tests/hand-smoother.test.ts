import { describe, expect, it } from "vitest";
import { HandSmoother } from "../src/engine/tracking/smoother";

describe("HandSmoother", () => {
  it("keeps filters with the left and right hand when landmark order changes", () => {
    const smoother = new HandSmoother();
    const left = { label: "Left", score: 0.9, landmarks: [{ x: 0.2, y: 0.4, z: 0 }] };
    const right = { label: "Right", score: 0.9, landmarks: [{ x: 0.8, y: 0.4, z: 0 }] };
    smoother.smooth([left, right], 0);

    const reordered = smoother.smooth([right, left], 33);

    expect(reordered[0]?.label).toBe("Right");
    expect(reordered[0]?.landmarks[0]?.x).toBeCloseTo(0.8, 3);
    expect(reordered[1]?.label).toBe("Left");
    expect(reordered[1]?.landmarks[0]?.x).toBeCloseTo(0.2, 3);
  });
});
