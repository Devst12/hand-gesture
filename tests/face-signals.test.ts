import { describe, expect, it } from "vitest";
import { readFaceSignals } from "@/engine/face/face-signals";

describe("readFaceSignals", () => {
  it("is neutral with no scores", () => {
    expect(readFaceSignals({})).toEqual({ gaze: "center", leftWink: false, rightWink: false, eyesClosed: false, mouthOpen: false });
  });

  it("reads gaze to the person's left", () => {
    expect(readFaceSignals({ eyeLookOutLeft: 0.8, eyeLookInRight: 0.7 }).gaze).toBe("left");
  });

  it("reads right, up, and down gaze directions", () => {
    expect(readFaceSignals({ eyeLookInLeft: 0.7, eyeLookOutRight: 0.7 }).gaze).toBe("right");
    expect(readFaceSignals({ eyeLookUpLeft: 0.8, eyeLookUpRight: 0.8 }).gaze).toBe("up");
    expect(readFaceSignals({ eyeLookDownLeft: 0.8, eyeLookDownRight: 0.8 }).gaze).toBe("down");
  });

  it("separates a wink from a blink", () => {
    expect(readFaceSignals({ eyeBlinkLeft: 0.9, eyeBlinkRight: 0.1 }).leftWink).toBe(true);
    expect(readFaceSignals({ eyeBlinkLeft: 0.1, eyeBlinkRight: 0.9 }).rightWink).toBe(true);
    const blink = readFaceSignals({ eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9 });
    expect(blink.eyesClosed).toBe(true);
    expect(blink.leftWink).toBe(false);
  });

  it("reports an open mouth from jaw blendshape scores", () => {
    expect(readFaceSignals({ jawOpen: 0.6 }).mouthOpen).toBe(true);
    expect(readFaceSignals({ jawOpen: 0.2 }).mouthOpen).toBe(false);
  });
});
