import { describe, expect, it } from "vitest";
import { chooseBestTrackingMode, formatBenchmarkTable, summarizeBenchmark, type PerformanceSample, type TrackingBenchmarkResult } from "../src/engine/tracking/benchmark";

const sample = (trackingFps: number, renderFps = 55): PerformanceSample => ({
  cameraFps: 30, frameCaptureMs: 1, handInferenceMs: 10, faceInferenceMs: 0, drawMs: 2, trackingFps, renderFps,
});

const result = (mode: TrackingBenchmarkResult["mode"], trackingFps: number, renderFps = 55): TrackingBenchmarkResult => ({
  ...sample(trackingFps, renderFps), mode, delegate: mode,
});

describe("tracking benchmark", () => {
  it("averages measured samples", () => {
    expect(summarizeBenchmark("worker GPU", "worker GPU", [sample(10), sample(20)])).toMatchObject({ trackingFps: 15, renderFps: 55 });
  });

  it("selects the fastest mode that keeps render above the target", () => {
    expect(chooseBestTrackingMode([result("worker GPU", 20, 40), result("worker CPU", 15), result("main thread GPU", 25)])?.mode).toBe("main thread GPU");
  });

  it("formats a copyable report table", () => {
    expect(formatBenchmarkTable([result("worker GPU", 20)])).toContain("worker GPU | worker GPU | 30.0");
  });
});
