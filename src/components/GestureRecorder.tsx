"use client";

import { useState } from "react";
import { GESTURE_NAMES, type GestureName } from "@/engine/gestures/types";

type GestureRecorderProps = Readonly<{
  recording: boolean;
  frameCount: number;
  savedCount: number;
  status: string;
  activeGestures: string;
  cameraRunning: boolean;
  onStart: (name: GestureName) => void;
  onFinish: () => void;
  onDownload: () => void;
}>;

const LABELS: Record<GestureName, string> = {
  "open-palm": "Open palm",
  fist: "Fist",
  pinch: "Pinch",
  point: "Point",
  "two-fingers": "Two fingers",
  horns: "Horns",
  "two-palms-together": "Two palms together",
  circle: "Index finger circle",
  "thumbs-up": "Thumbs-up wake",
};

export function GestureRecorder({ recording, frameCount, savedCount, status, activeGestures, cameraRunning, onStart, onFinish, onDownload }: GestureRecorderProps) {
  const [label, setLabel] = useState<GestureName>(GESTURE_NAMES[0]);
  return (
    <section className="gesture-recorder gesture-recorder--drawer" aria-label="Gesture sample recorder">
      <div className="gesture-recorder__heading">
        <span className="gesture-recorder__eyebrow">GESTURE LAB</span>
        <span className="gesture-recorder__count">{savedCount} saved</span>
      </div>
      <label className="sr-only" htmlFor="gesture-label">Gesture sample label</label>
      <select id="gesture-label" value={label} disabled={recording} onChange={(event) => setLabel(event.target.value as GestureName)}>
        {GESTURE_NAMES.map((name) => <option key={name} value={name}>{LABELS[name]}</option>)}
      </select>
      <div className="gesture-recorder__actions">
        <button className="gesture-recorder__button" type="button" disabled={!cameraRunning && !recording} onClick={() => recording ? onFinish() : onStart(label)}>
          {recording ? "Finish sample" : "Record 2 sec"}
        </button>
        <button className="gesture-recorder__download" type="button" onClick={onDownload} disabled={savedCount === 0 && !recording}>
          Export JSON
        </button>
      </div>
      <p className="gesture-recorder__active" aria-live="polite">{activeGestures ? `Held: ${activeGestures}` : "Hold a sign for 150 ms to detect it."}</p>
      <p className="gesture-recorder__status" role="status">{recording ? `Recording ${frameCount} frames…` : status}</p>
    </section>
  );
}
