"use client";

type HudProps = Readonly<{
  renderFps: number;
  trackingFps: number;
  handCount: number;
  trackingStatus: string;
  onCopyReport: () => void;
  copyStatus: string;
}>;

export function Hud({ renderFps, trackingFps, handCount, trackingStatus, onCopyReport, copyStatus }: HudProps) {
  return (
    <aside className="hud" aria-label="Tracking debug information">
      <div className="hud__readouts">
        <div><span>RENDER</span><strong>{renderFps} <small>FPS</small></strong></div>
        <div><span>TRACKING</span><strong>{trackingFps} <small>FPS</small></strong></div>
        <div><span>HANDS</span><strong>{handCount} <small>/ 2</small></strong></div>
      </div>
      <p className="hud__status" role="status">{trackingStatus}</p>
      <button className="copy-report" type="button" onClick={onCopyReport}>Copy test report</button>
      {copyStatus && <span className="copy-status" role="status">{copyStatus}</span>}
    </aside>
  );
}
