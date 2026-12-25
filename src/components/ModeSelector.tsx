"use client";

import type { AirMode } from "@/engine/modes/mode-store";

type ModeSelectorProps = Readonly<{
  selectedMode: AirMode;
  awake: boolean;
  muted: boolean;
  visualStatus: string;
  onSelectMode: (mode: AirMode) => void;
  onMuteChange: (muted: boolean) => void;
}>;

export function ModeSelector({ selectedMode, awake, muted, visualStatus, onSelectMode, onMuteChange }: ModeSelectorProps) {
  return (
    <section className="mode-selector" aria-label="Active magic mode">
      <span className="mode-selector__eyebrow">ONE MODE AT A TIME</span>
      <div className="mode-selector__buttons" role="group" aria-label="Choose a mode">
        <button type="button" aria-pressed={selectedMode === "writing"} onClick={() => onSelectMode("writing")}>Writing</button>
        <button type="button" aria-pressed={selectedMode === "ninja"} onClick={() => onSelectMode("ninja")}>Ninja</button>
        <button type="button" aria-pressed={selectedMode === "sorcerer"} onClick={() => onSelectMode("sorcerer")}>Sorcerer</button>
        <button type="button" aria-pressed={selectedMode === "storm"} onClick={() => onSelectMode("storm")}>Storm</button>
      </div>
      <p className={`mode-selector__state${awake ? " mode-selector__state--awake" : ""}`} role="status">
        {awake ? `${selectedMode === "writing" ? "Writing" : selectedMode === "ninja" ? "Ninja" : selectedMode === "sorcerer" ? "Sorcerer" : "Storm"} awake` : "Sleeping · thumbs-up for 600 ms to wake"}
      </p>
      <p className="mode-selector__guide">
        {selectedMode === "writing" ? "Pinch writes; open palm held for 1 second clears." : selectedMode === "ninja" ? "Open palm charges; a fast flick throws." : selectedMode === "sorcerer" ? "Two fingers summon runes; two palms form a shield; draw a circle for a portal." : "Fist charges lightning; horns make a hex seal; two hands form an arc."}
      </p>
      <label className="mode-selector__mute"><input type="checkbox" checked={muted} onChange={(event) => onMuteChange(event.target.checked)} /> Mute sounds</label>
      {visualStatus && <p className="mode-selector__error" role="status">{visualStatus}</p>}
    </section>
  );
}
