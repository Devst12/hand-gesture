"use client";

export type ToolbarProps = Readonly<{
  color: string;
  thickness: number;
  glow: boolean;
  includeCamera: boolean;
  canUndo: boolean;
  canRedo: boolean;
  penDown: boolean;
  saveStatus: string;
  onColorChange: (color: string) => void;
  onThicknessChange: (thickness: number) => void;
  onGlowChange: (glow: boolean) => void;
  onIncludeCameraChange: (includeCamera: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onSave: () => void;
}>;

const COLORS = ["#a9c3ff", "#8df0d0", "#ffd078", "#ff8fae", "#d5a4ff"] as const;

export function Toolbar({
  color,
  thickness,
  glow,
  includeCamera,
  canUndo,
  canRedo,
  penDown,
  saveStatus,
  onColorChange,
  onThicknessChange,
  onGlowChange,
  onIncludeCameraChange,
  onUndo,
  onRedo,
  onClear,
  onSave,
}: ToolbarProps) {
  return (
    <section className="drawing-toolbar drawing-toolbar--drawer" aria-label="Air writing tools">
      <div className="drawing-toolbar__heading">
        <span className="drawing-toolbar__title">AIR INK</span>
        <span className={`drawing-toolbar__pen${penDown ? " drawing-toolbar__pen--down" : ""}`}><i />{penDown ? "PEN DOWN" : "PINCH TO WRITE"}</span>
      </div>
      <div className="drawing-toolbar__colors" role="group" aria-label="Ink color">
        {COLORS.map((swatch) => (
          <button
            className={`drawing-toolbar__swatch${color === swatch ? " drawing-toolbar__swatch--selected" : ""}`}
            key={swatch}
            type="button"
            style={{ backgroundColor: swatch }}
            aria-label={`Choose ${swatch} ink`}
            aria-pressed={color === swatch}
            onClick={() => onColorChange(swatch)}
          />
        ))}
      </div>
      <label className="drawing-toolbar__range">
        <span>Thickness <b>{thickness}px</b></span>
        <input type="range" min="2" max="18" value={thickness} onChange={(event) => onThicknessChange(Number(event.target.value))} />
      </label>
      <div className="drawing-toolbar__options">
        <label><input type="checkbox" checked={glow} onChange={(event) => onGlowChange(event.target.checked)} /> Glow</label>
        <label><input type="checkbox" checked={includeCamera} onChange={(event) => onIncludeCameraChange(event.target.checked)} /> Include camera</label>
      </div>
      <div className="drawing-toolbar__actions">
        <button type="button" disabled={!canUndo} onClick={onUndo}>Undo</button>
        <button type="button" disabled={!canRedo} onClick={onRedo}>Redo</button>
        <button type="button" disabled={!canUndo} onClick={onClear}>Clear</button>
        <button className="drawing-toolbar__save" type="button" onClick={onSave}>Save PNG</button>
      </div>
      {saveStatus && <p className="drawing-toolbar__status" role="status">{saveStatus}</p>}
    </section>
  );
}
