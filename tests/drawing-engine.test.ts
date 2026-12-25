import { describe, expect, it } from "vitest";
import { DrawingEngine } from "../src/engine/draw/drawing-engine";
import { handSamples } from "./fixtures/hand-samples";

const pinch = { name: "pinch", handIndex: 0, heldMs: 180 } as const;
const openPalm = (heldMs: number) => ({ name: "open-palm", handIndex: 0, heldMs }) as const;

function moveHand(xOffset: number) {
  return {
    ...handSamples.pinch,
    landmarks: handSamples.pinch.landmarks.map((point, index) => index === 4 || index === 8 ? { ...point, x: point.x + xOffset } : point),
  };
}

describe("DrawingEngine", () => {
  it("starts a stroke on pinch, ends on release, and supports undo/redo", () => {
    const drawing = new DrawingEngine();
    drawing.update([handSamples.pinch], [pinch], 0);
    drawing.update([moveHand(0.1)], [pinch], 100);
    expect(drawing.isDrawing).toBe(true);
    drawing.update([moveHand(0.15)], [], 200);

    expect(drawing.isDrawing).toBe(false);
    expect(drawing.strokeCount).toBe(1);
    drawing.undo();
    expect(drawing.strokeCount).toBe(0);
    expect(drawing.canRedo).toBe(true);
    drawing.redo();
    expect(drawing.strokeCount).toBe(1);
  });

  it("lifts the pen immediately when tracking loses the hand", () => {
    const drawing = new DrawingEngine();
    drawing.update([handSamples.pinch], [pinch], 0);
    drawing.update([], [pinch], 100);

    expect(drawing.isDrawing).toBe(false);
    expect(drawing.strokeCount).toBe(1);
  });

  it("clears after an open palm has been held for one second", () => {
    const drawing = new DrawingEngine();
    drawing.update([handSamples.pinch], [pinch], 0);
    drawing.update([handSamples.pinch], [], 100);
    expect(drawing.strokeCount).toBe(1);
    drawing.update([handSamples.openPalm], [openPalm(999)], 200);
    expect(drawing.strokeCount).toBe(1);
    drawing.update([handSamples.openPalm], [openPalm(1000)], 300);

    expect(drawing.strokeCount).toBe(0);
    expect(drawing.canUndo).toBe(false);
  });

});
