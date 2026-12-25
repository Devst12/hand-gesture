import type { TrackedHand } from "@/engine/tracking/smoother";
import { distance, palmScale } from "./geometry";

type TracePoint = Readonly<{ x: number; y: number; timestampMs: number }>;
type Trace = { points: TracePoint[]; lastEventMs: number; eventUntilMs: number };

export class CircleDetector {
  private traces = new Map<number, Trace>();

  update(handIndex: number, hand: TrackedHand, timestampMs: number, aspectRatio = 1): boolean {
    const tip = hand.landmarks[8];
    if (!tip) return false;
    let trace = this.traces.get(handIndex);
    if (!trace) {
      trace = { points: [], lastEventMs: Number.NEGATIVE_INFINITY, eventUntilMs: Number.NEGATIVE_INFINITY };
      this.traces.set(handIndex, trace);
    }
    trace.points.push({ x: tip.x * aspectRatio, y: tip.y, timestampMs });
    trace.points = trace.points.filter((point) => timestampMs - point.timestampMs <= 1800).slice(-36);
    if (timestampMs < trace.eventUntilMs) return true;
    if (timestampMs - trace.lastEventMs < 700) return false;
    if (!this.isCircle(trace.points, palmScale(hand, aspectRatio))) return false;
    trace.lastEventMs = timestampMs;
    trace.eventUntilMs = timestampMs + 350;
    trace.points = [];
    return true;
  }

  reset(): void {
    this.traces.clear();
  }

  private isCircle(points: readonly TracePoint[], scale: number): boolean {
    if (points.length < 9 || scale <= 0) return false;
    const first = points[0];
    const last = points[points.length - 1];
    if (!first || !last) return false;
    const duration = last.timestampMs - first.timestampMs;
    if (duration < 450 || duration > 1800) return false;

    const center = points.reduce((sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }), { x: 0, y: 0 });
    const radii = points.map((point) => Math.hypot(point.x - center.x, point.y - center.y));
    const radius = radii.reduce((sum, value) => sum + value, 0) / radii.length;
    if (radius < scale * 0.48) return false;
    const spread = Math.sqrt(radii.reduce((sum, value) => sum + (value - radius) ** 2, 0) / radii.length);
    if (spread / radius > 0.48) return false;
    if (distance({ x: first.x, y: first.y, z: 0 }, { x: last.x, y: last.y, z: 0 }) > radius * 0.62) return false;

    let winding = 0;
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const current = points[index];
      if (!previous || !current) continue;
      const previousAngle = Math.atan2(previous.y - center.y, previous.x - center.x);
      const currentAngle = Math.atan2(current.y - center.y, current.x - center.x);
      let delta = currentAngle - previousAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      winding += delta;
    }
    return Math.abs(winding) >= Math.PI * 1.55;
  }
}
