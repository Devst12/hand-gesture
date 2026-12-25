"use client";

import type { PerformanceSample, TrackingBenchmarkResult } from "@/engine/tracking/benchmark";
import { TRACKING_MODES, type TrackingMode } from "@/engine/tracking/hand-landmarker";

type PerformancePanelProps = Readonly<{
  cameraRunning: boolean;
  selectedMode: TrackingMode;
  delegate: TrackingMode | null;
  metrics: PerformanceSample;
  benchmarkStatus: string;
  benchmarkRunning: boolean;
  results: readonly TrackingBenchmarkResult[];
  onSelectMode: (mode: TrackingMode) => void;
  onBenchmark: () => void;
  onCopyResults: () => void;
}>;

const number = (value: number): string => value.toFixed(1);

export function PerformancePanel({ cameraRunning, selectedMode, delegate, metrics, benchmarkStatus, benchmarkRunning, results, onSelectMode, onBenchmark, onCopyResults }: PerformancePanelProps) {
  return (
    <section className="performance-panel" aria-label="Performance diagnostics">
      <label className="performance-panel__mode">
        Hand tracking mode
        <select value={selectedMode} disabled={benchmarkRunning} onChange={(event) => onSelectMode(event.target.value as TrackingMode)}>
          {TRACKING_MODES.map((mode) => <option key={mode} value={mode}>{mode}</option>)}
        </select>
      </label>
      <dl className="performance-panel__metrics">
        <div><dt>Camera FPS</dt><dd>{number(metrics.cameraFps)}</dd></div>
        <div><dt>Frame capture</dt><dd>{number(metrics.frameCaptureMs)} ms</dd></div>
        <div><dt>Hand inference</dt><dd>{number(metrics.handInferenceMs)} ms</dd></div>
        <div><dt>Face inference</dt><dd>{number(metrics.faceInferenceMs)} ms</dd></div>
        <div><dt>Draw</dt><dd>{number(metrics.drawMs)} ms</dd></div>
        <div><dt>Tracking</dt><dd>{number(metrics.trackingFps)} FPS</dd></div>
        <div><dt>Render</dt><dd>{number(metrics.renderFps)} FPS</dd></div>
        <div><dt>Delegate</dt><dd>{delegate ?? "Not started"}</dd></div>
      </dl>
      <button className="performance-panel__benchmark" type="button" disabled={!cameraRunning || benchmarkRunning} onClick={onBenchmark}>
        {benchmarkRunning ? benchmarkStatus || "Benchmark running…" : "Run 4-mode benchmark"}
      </button>
      {!benchmarkRunning && benchmarkStatus && <p role="status">{benchmarkStatus}</p>}
      <p className="performance-panel__hint">30 seconds per mode; about 2 minutes total.</p>
      {results.length > 0 && (
        <div className="performance-panel__results">
          <div className="performance-panel__results-heading"><strong>Benchmark results</strong><button type="button" onClick={onCopyResults}>Copy table</button></div>
          <div className="performance-panel__table-scroll">
            <table>
              <thead><tr><th>Mode</th><th>Delegate</th><th>Track</th><th>Render</th><th>Infer</th><th>Draw</th></tr></thead>
              <tbody>{results.map((result) => <tr key={result.mode}><th scope="row">{result.mode}</th><td>{result.delegate}</td><td>{number(result.trackingFps)}</td><td>{number(result.renderFps)}</td><td>{number(result.handInferenceMs)} ms</td><td>{number(result.drawMs)} ms</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
