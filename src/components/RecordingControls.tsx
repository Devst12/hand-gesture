"use client";

import type { EffectiveQuality, QualityMode } from "@/engine/quality/quality-controller";

type RecordingControlsProps = Readonly<{
  cameraRunning: boolean;
  recording: boolean;
  status: string;
  quality: QualityMode;
  effectiveQuality: EffectiveQuality;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onQualityChange: (quality: QualityMode) => void;
}>;

export function RecordingControls({ cameraRunning, recording, status, quality, effectiveQuality, onStartRecording, onStopRecording, onQualityChange }: RecordingControlsProps) {
  return (
    <section className="release-controls release-controls--drawer" aria-label="Recording and quality controls">
      <div className="release-controls__row">
        <button type="button" className={`release-controls__record${recording ? " release-controls__record--active" : ""}`} disabled={!cameraRunning} onClick={recording ? onStopRecording : onStartRecording}>
          {recording ? "Stop & save clip" : "Record clip"}
        </button>
        <label className="release-controls__quality">
          Quality
          <select value={quality} onChange={(event) => onQualityChange(event.target.value as QualityMode)}>
            <option value="auto">Auto</option>
            <option value="high">High</option>
            <option value="balanced">Balanced</option>
            <option value="low">Low</option>
          </select>
        </label>
      </div>
      <p className="release-controls__status" role="status">{recording ? status : `${status || "Ready to record"} · ${quality === "auto" ? `Auto: ${effectiveQuality}` : effectiveQuality} quality`}</p>
    </section>
  );
}
