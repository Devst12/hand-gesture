import { describe, expect, it } from "vitest";
import { QualityController } from "../src/engine/quality/quality-controller";

describe("QualityController", () => {
  it("drops particle quality after sustained low render FPS", () => {
    const controller = new QualityController();
    expect(controller.observe(42, 0)).toBe("balanced");
    expect(controller.observe(42, 1200)).toBe("low");
    expect(controller.particleLimit).toBe(8);
  });

  it("raises quality after sustained headroom returns", () => {
    const controller = new QualityController();
    controller.setMode("low");
    controller.setMode("auto");
    controller.observe(60, 1000);
    expect(controller.observe(60, 7000)).toBe("balanced");
    expect(controller.particleLimit).toBe(24);
  });

  it("keeps a manually selected quality fixed", () => {
    const controller = new QualityController();
    controller.setMode("high");
    expect(controller.observe(20, 2000)).toBe("high");
    expect(controller.particleLimit).toBe(40);
  });
});
