import { describe, expect, it } from "vitest";
import { WakeGestureController } from "../src/engine/modes/mode-controller";

describe("WakeGestureController", () => {
  it("does not wake before 600 ms, then wakes once for a held thumbs-up", () => {
    const controller = new WakeGestureController();
    expect(controller.update([{ name: "thumbs-up", handIndex: 0, heldMs: 599 }], false)).toBeNull();
    expect(controller.update([{ name: "thumbs-up", handIndex: 0, heldMs: 600 }], false)).toBe("wake");
    expect(controller.update([{ name: "thumbs-up", handIndex: 0, heldMs: 900 }], true)).toBeNull();
  });

  it("sleeps on the next separate thumbs-up hold", () => {
    const controller = new WakeGestureController();
    controller.update([{ name: "thumbs-up", handIndex: 0, heldMs: 600 }], false);
    expect(controller.update([], true)).toBeNull();
    expect(controller.update([{ name: "thumbs-up", handIndex: 0, heldMs: 600 }], true)).toBe("sleep");
  });
});
