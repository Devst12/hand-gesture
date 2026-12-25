import { describe, expect, it } from "vitest";
import { classifyHandPose } from "../src/engine/gestures/geometry";
import { GestureRecognizer } from "../src/engine/gestures/gesture-recognizer";
import { CircleDetector } from "../src/engine/gestures/circle-detector";
import { GestureSampleRecorder } from "../src/engine/gestures/sample-recorder";
import { isThumbsUp } from "../src/engine/gestures/thumbs-up";
import { circleTraceHand, handSamples, shiftedOpenPalm } from "./fixtures/hand-samples";

describe("saved hand landmark samples", () => {
  it.each([
    ["open palm", handSamples.openPalm, "open-palm"],
    ["fist", handSamples.fist, "fist"],
    ["pinch", handSamples.pinch, "pinch"],
    ["point", handSamples.point, "point"],
    ["two fingers", handSamples.twoFingers, "two-fingers"],
    ["horns", handSamples.horns, "horns"],
  ] as const)("classifies %s", (_label, hand, expected) => {
    expect(classifyHandPose(hand)).toBe(expected);
  });

  it("uses wider off-thresholds for a held pinch", () => {
    expect(classifyHandPose(handSamples.mediumPinch)).not.toBe("pinch");
    expect(classifyHandPose(handSamples.mediumPinch, new Set(["pinch"]))).toBe("pinch");
  });

  it("recognizes the dedicated thumbs-up wake gesture", () => {
    expect(isThumbsUp(handSamples.thumbsUp, false)).toBe(true);
    const recognizer = new GestureRecognizer();
    recognizer.update([handSamples.thumbsUp], 0);
    expect(recognizer.update([handSamples.thumbsUp], 160).map((gesture) => gesture.name)).toContain("thumbs-up");
  });
});

describe("GestureRecognizer", () => {
  it("requires a sign to be held for about 150 ms", () => {
    const recognizer = new GestureRecognizer();
    expect(recognizer.update([handSamples.openPalm], 0)).toEqual([]);
    expect(recognizer.update([handSamples.openPalm], 100)).toEqual([]);
    expect(recognizer.update([handSamples.openPalm], 160).map((gesture) => gesture.name)).toContain("open-palm");
  });

  it("detects two palms held together", () => {
    const recognizer = new GestureRecognizer();
    const hands = [shiftedOpenPalm(-0.08), shiftedOpenPalm(0.08)];
    recognizer.update(hands, 0);
    const result = recognizer.update(hands, 160);

    expect(result.map((gesture) => gesture.name)).toContain("two-palms-together");
  });

  it("detects a closed index-finger circle", () => {
    const recognizer = new GestureRecognizer();
    const detector = new CircleDetector();
    let detectorSawCircle = false;
    let result = [] as ReturnType<GestureRecognizer["update"]>;
    for (let index = 0; index <= 12; index += 1) {
      const hand = circleTraceHand((Math.PI * 2 * index) / 12);
      detectorSawCircle ||= detector.update(0, hand, index * 100);
      result = recognizer.update([hand], index * 100);
    }

    expect(detectorSawCircle).toBe(true);
    expect(result.map((gesture) => gesture.name)).toContain("circle");
  });

  it("records and exports labeled landmark samples", () => {
    const recorder = new GestureSampleRecorder();
    recorder.start("point", 1000);
    recorder.push([handSamples.point], 1016);
    recorder.push([handSamples.point], 3016);

    expect(recorder.recording).toBe(false);
    expect(recorder.savedCount).toBe(1);
    expect(JSON.parse(recorder.exportJson())).toHaveLength(1);
    expect(recorder.exportJson()).toContain('"label": "point"');
  });
});
