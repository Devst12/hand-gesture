"use client";

import type { GestureHoldStatus } from "@/engine/gestures/types";
import type { GestureCalibrationProfile } from "@/engine/gestures/calibration";
import type { CSSProperties } from "react";

type Props = Readonly<{
  cameraRunning: boolean;
  handDetected: boolean;
  awake: boolean;
  hold: GestureHoldStatus | null;
  calibrationRemainingMs: number;
  calibrationStatus: string;
  calibrationProfile: GestureCalibrationProfile | null;
  onStartCamera: () => void;
  onStartCalibration: () => void;
}>;

const signLabel = (name: string): string => name.replaceAll("-", " ");

export function EasyControlPanel({
  cameraRunning,
  handDetected,
  awake,
  hold,
  calibrationRemainingMs,
  calibrationStatus,
  calibrationProfile,
  onStartCamera,
  onStartCalibration,
}: Props) {
  const holdPercent = hold ? Math.round(hold.progress * 100) : 0;
  if (!cameraRunning) {
    return (
      <section className="easy-control easy-control--start" aria-label="Getting started">
        <span className="easy-control__eyebrow">THREE QUICK STEPS</span>
        <h1>Bring your magic to life</h1>
        <ol className="easy-control__steps">
          <li><span>1</span><div><strong>Allow camera</strong><small>Start the camera and allow access.</small></div></li>
          <li><span>2</span><div><strong>Show one hand</strong><small>Keep your palm visible in the frame.</small></div></li>
          <li><span>3</span><div><strong>Hold thumbs-up</strong><small>Hold for a moment to wake Air Magic.</small></div></li>
        </ol>
        <button className="easy-control__start" type="button" onClick={onStartCamera}>Allow camera and start</button>
      </section>
    );
  }

  const calibrationRunning = calibrationRemainingMs > 0;
  const secondsRemaining = Math.ceil(calibrationRemainingMs / 1000);
  return (
    <section className="easy-control" aria-label="Air Magic controls">
      <div className="easy-control__status-row">
        <span className={`easy-control__awake${awake ? " easy-control__awake--on" : ""}`} role="status">
          <i aria-hidden="true" />{awake ? "AWAKE" : "SLEEPING"}
        </span>
        <div className="easy-control__hold" style={{ "--hold-progress": `${holdPercent}%` } as CSSProperties} role="progressbar" aria-label={hold ? `Holding ${signLabel(hold.name)}` : "Gesture hold progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={holdPercent}>
          <span>{hold ? <b>{Math.max(0, 1 - holdPercent / 100).toFixed(1)}s</b> : "✦"}</span>
        </div>
      </div>
      <p className="easy-control__sign" role="status">{hold ? `Detected: ${signLabel(hold.name)}` : handDetected ? "Hand found · try a sign" : "Show one hand to the camera"}</p>
      <ol className="easy-control__steps easy-control__steps--live">
        <li className="easy-control__step--done"><span>1</span><div><strong>Camera allowed</strong></div></li>
        <li className={handDetected ? "easy-control__step--done" : ""}><span>2</span><div><strong>{handDetected ? "Hand found" : "Show one hand"}</strong></div></li>
        <li className={awake ? "easy-control__step--done" : ""}><span>3</span><div><strong>{awake ? "Magic is awake" : "Hold thumbs-up to wake"}</strong></div></li>
      </ol>
      <div className="easy-control__calibration">
        <div className="easy-control__calibration-row">
          <strong>Gesture calibration</strong>
          <button type="button" onClick={onStartCalibration} disabled={calibrationRunning}>
            {calibrationRunning ? `${secondsRemaining}s` : calibrationProfile ? "Calibrate again" : "Calibrate · 30 sec"}
          </button>
        </div>
        <p>{calibrationRunning ? "Show an open palm, then pinch and release a few times." : calibrationStatus}</p>
        {calibrationRunning && <div className="easy-control__calibration-bar" aria-hidden="true"><i style={{ width: `${Math.max(0, 100 - calibrationRemainingMs / 300)}%` }} /></div>}
      </div>
    </section>
  );
}
