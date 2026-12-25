import type { GestureActivation } from "@/engine/gestures/types";
import type { TrackedHand } from "@/engine/tracking/smoother";
import { OneEuroFilter } from "@/engine/tracking/one-euro-filter";

export type InkSettings = Readonly<{
  color: string;
  thickness: number;
  glow: boolean;
}>;
export type InkPoint = Readonly<{ x: number; y: number }>;
type Stroke = {
  handIndex: number;
  color: string;
  thickness: number;
  glow: boolean;
  points: InkPoint[];
};

const DEFAULT_SETTINGS: InkSettings = { color: "#a9c3ff", thickness: 6, glow: true };
const MIN_POINT_DISTANCE = 0.002;

export class DrawingEngine {
  private strokes: Stroke[] = [];
  private redoStack: Stroke[] = [];
  private currentStroke: Stroke | null = null;
  private settings: InkSettings = DEFAULT_SETTINGS;
  private clearedHands = new Set<number>();
  private pointerX = new OneEuroFilter({ minCutoff: 2.5, beta: 0.12 });
  private pointerY = new OneEuroFilter({ minCutoff: 2.5, beta: 0.12 });

  get canUndo(): boolean {
    return this.currentStroke !== null || this.strokes.length > 0;
  }

  get isDrawing(): boolean {
    return this.currentStroke !== null;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get strokeCount(): number {
    return this.strokes.length + (this.currentStroke ? 1 : 0);
  }

  setSettings(settings: InkSettings): void {
    this.settings = { ...settings, thickness: Math.max(1, Math.min(settings.thickness, 32)) };
  }

  update(hands: readonly TrackedHand[], gestures: readonly GestureActivation[], timestampMs: number): void {
    const openGestures = gestures.filter((gesture) => gesture.name === "open-palm" && gesture.handIndex !== null);
    const openHandIndices = new Set(openGestures.map((gesture) => gesture.handIndex as number));
    for (const handIndex of this.clearedHands) {
      if (!openHandIndices.has(handIndex)) this.clearedHands.delete(handIndex);
    }
    for (const gesture of openGestures) {
      const handIndex = gesture.handIndex;
      if (handIndex === null || gesture.heldMs < 1000 || this.clearedHands.has(handIndex)) continue;
      this.clear();
      this.clearedHands.add(handIndex);
    }

    const pinch = gestures.find((gesture) => gesture.name === "pinch" && gesture.handIndex !== null);
    if (!pinch || pinch.handIndex === null) {
      this.endStroke();
      return;
    }
    const hand = hands[pinch.handIndex];
    const index = hand?.landmarks[8];
    if (!index) {
      this.endStroke();
      return;
    }
    const point = {
      x: this.pointerX.filter(index.x, timestampMs),
      y: this.pointerY.filter(index.y, timestampMs),
    };
    if (!this.currentStroke || this.currentStroke.handIndex !== pinch.handIndex) {
      this.endStroke();
      this.currentStroke = {
        handIndex: pinch.handIndex,
        color: this.settings.color,
        thickness: this.settings.thickness,
        glow: this.settings.glow,
        points: [point],
      };
      this.redoStack = [];
      return;
    }
    const last = this.currentStroke.points[this.currentStroke.points.length - 1];
    if (last && Math.hypot(point.x - last.x, point.y - last.y) >= MIN_POINT_DISTANCE) {
      this.currentStroke.points.push(point);
    }
  }

  endStroke(): void {
    if (this.currentStroke) {
      if (this.currentStroke.points.length > 0) this.strokes.push(this.currentStroke);
      this.currentStroke = null;
    }
    this.pointerX.reset();
    this.pointerY.reset();
  }

  undo(): void {
    this.endStroke();
    const stroke = this.strokes.pop();
    if (stroke) this.redoStack.push(stroke);
  }

  redo(): void {
    const stroke = this.redoStack.pop();
    if (stroke) this.strokes.push(stroke);
  }

  clear(): void {
    this.currentStroke = null;
    this.strokes = [];
    this.redoStack = [];
    this.pointerX.reset();
    this.pointerY.reset();
  }

  render(context: CanvasRenderingContext2D, width: number, height: number, sourceWidth: number, sourceHeight: number): void {
    context.clearRect(0, 0, width, height);
    const allStrokes = this.currentStroke ? [...this.strokes, this.currentStroke] : this.strokes;
    for (const stroke of allStrokes) this.renderStroke(context, stroke, width, height, sourceWidth, sourceHeight);
  }

  private renderStroke(context: CanvasRenderingContext2D, stroke: Stroke, width: number, height: number, sourceWidth: number, sourceHeight: number): void {
    if (stroke.points.length === 0) return;
    const scale = sourceWidth > 0 && sourceHeight > 0 ? Math.max(width / sourceWidth, height / sourceHeight) : 1;
    const offsetX = sourceWidth > 0 ? (width - sourceWidth * scale) / 2 : 0;
    const offsetY = sourceHeight > 0 ? (height - sourceHeight * scale) / 2 : 0;
    const project = (point: InkPoint) => sourceWidth > 0 && sourceHeight > 0
      ? { x: point.x * sourceWidth * scale + offsetX, y: point.y * sourceHeight * scale + offsetY }
      : { x: point.x * width, y: point.y * height };
    const points = stroke.points.map(project);

    context.save();
    context.globalCompositeOperation = "screen";
    context.strokeStyle = stroke.color;
    context.fillStyle = stroke.color;
    context.lineWidth = stroke.thickness;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.shadowColor = stroke.glow ? stroke.color : "transparent";
    context.shadowBlur = stroke.glow ? stroke.thickness * 2.4 : 0;
    const first = points[0];
    if (!first) {
      context.restore();
      return;
    }
    if (points.length === 1) {
      context.beginPath();
      context.arc(first.x, first.y, stroke.thickness / 2, 0, Math.PI * 2);
      context.fill();
      context.restore();
      return;
    }

    context.beginPath();
    context.moveTo(first.x, first.y);
    for (let index = 1; index < points.length - 1; index += 1) {
      const current = points[index];
      const next = points[index + 1];
      if (!current || !next) continue;
      const midX = (current.x + next.x) / 2;
      const midY = (current.y + next.y) / 2;
      context.quadraticCurveTo(current.x, current.y, midX, midY);
    }
    const last = points[points.length - 1];
    if (last) context.lineTo(last.x, last.y);
    context.stroke();
    context.restore();
  }
}
