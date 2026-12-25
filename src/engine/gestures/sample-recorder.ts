import type { TrackedHand } from "@/engine/tracking/smoother";
import type { GestureName } from "./types";

export type GestureSampleFrame = Readonly<{
  timestampMs: number;
  hands: readonly TrackedHand[];
}>;
export type GestureSample = Readonly<{
  label: GestureName;
  recordedAt: string;
  frames: readonly GestureSampleFrame[];
}>;

export class GestureSampleRecorder {
  private currentLabel: GestureName | null = null;
  private startedAt = 0;
  private frames: GestureSampleFrame[] = [];
  private samples: GestureSample[] = [];
  private lastStatus = "Ready to record a 2-second sample.";

  get recording(): boolean {
    return this.currentLabel !== null;
  }

  get count(): number {
    return this.frames.length;
  }

  get savedCount(): number {
    return this.samples.length;
  }

  get status(): string {
    return this.lastStatus;
  }

  start(label: GestureName, timestampMs: number): void {
    this.currentLabel = label;
    this.startedAt = timestampMs;
    this.frames = [];
    this.lastStatus = `Recording ${label}…`;
  }

  push(hands: readonly TrackedHand[], timestampMs: number): void {
    if (this.currentLabel === null) return;
    this.frames.push({
      timestampMs,
      hands: hands.map((hand) => ({
        label: hand.label,
        score: hand.score,
        landmarks: hand.landmarks.map((point) => ({ x: point.x, y: point.y, z: point.z })),
      })),
    });
    if (timestampMs - this.startedAt >= 2000) this.finish();
  }

  finish(): void {
    if (this.currentLabel === null) return;
    this.samples.push({
      label: this.currentLabel,
      recordedAt: new Date().toISOString(),
      frames: this.frames,
    });
    this.samples = this.samples.slice(-20);
    this.currentLabel = null;
    this.lastStatus = `Saved sample (${this.frames.length} frames).`;
    this.frames = [];
  }

  exportJson(): string {
    const current = this.currentLabel === null ? [] : [{ label: this.currentLabel, recordedAt: new Date().toISOString(), frames: this.frames }];
    return JSON.stringify([...this.samples, ...current], null, 2);
  }
}
