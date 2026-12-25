import type { TrackingMode } from "./hand-landmarker";

export type PerformanceSample = Readonly<{
  cameraFps: number;
  frameCaptureMs: number;
  handInferenceMs: number;
  faceInferenceMs: number;
  drawMs: number;
  trackingFps: number;
  renderFps: number;
}>;

export type TrackingBenchmarkResult = PerformanceSample & Readonly<{
  mode: TrackingMode;
  delegate: TrackingMode | "unavailable";
}>;

export function summarizeBenchmark(
  mode: TrackingMode,
  delegate: TrackingBenchmarkResult["delegate"],
  samples: readonly PerformanceSample[],
): TrackingBenchmarkResult {
  const average = (read: (sample: PerformanceSample) => number): number => {
    if (samples.length === 0) return 0;
    return samples.reduce((total, sample) => total + read(sample), 0) / samples.length;
  };
  return {
    mode,
    delegate,
    cameraFps: average((sample) => sample.cameraFps),
    frameCaptureMs: average((sample) => sample.frameCaptureMs),
    handInferenceMs: average((sample) => sample.handInferenceMs),
    faceInferenceMs: average((sample) => sample.faceInferenceMs),
    drawMs: average((sample) => sample.drawMs),
    trackingFps: average((sample) => sample.trackingFps),
    renderFps: average((sample) => sample.renderFps),
  };
}

export function chooseBestTrackingMode(results: readonly TrackingBenchmarkResult[]): TrackingBenchmarkResult | null {
  const eligible = results.filter((result) => result.delegate !== "unavailable" && result.renderFps >= 45);
  const candidates = eligible.length > 0 ? eligible : results.filter((result) => result.delegate !== "unavailable");
  return [...candidates].sort((first, second) => second.trackingFps - first.trackingFps || first.handInferenceMs - second.handInferenceMs)[0] ?? null;
}

export function formatBenchmarkTable(results: readonly TrackingBenchmarkResult[]): string {
  const lines = [
    "Mode | Delegate | Camera FPS | Capture ms | Hand inference ms | Face inference ms | Draw ms | Tracking FPS | Render FPS",
    "--- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---:",
    ...results.map((result) => `${result.mode} | ${result.delegate} | ${result.cameraFps.toFixed(1)} | ${result.frameCaptureMs.toFixed(1)} | ${result.handInferenceMs.toFixed(1)} | ${result.faceInferenceMs.toFixed(1)} | ${result.drawMs.toFixed(1)} | ${result.trackingFps.toFixed(1)} | ${result.renderFps.toFixed(1)}`),
  ];
  return lines.join("\n");
}
