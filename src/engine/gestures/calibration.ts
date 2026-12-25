import type { TrackedHand } from "@/engine/tracking/smoother";
import { distance, palmScale } from "./geometry";

export type GestureCalibrationProfile = Readonly<{
  handScale: number;
  pinchRatio: number;
  handSamples: number;
  pinchSamples: number;
  calibratedAt: number;
}>;

const CALIBRATION_DURATION_MS = 30_000;
const DEFAULT_PINCH_RATIO = 0.42;

function median(values: readonly number[]): number {
  const sorted = [...values].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  const lower = sorted[middle - 1];
  const upper = sorted[middle];
  if (upper === undefined) return 0;
  return sorted.length % 2 === 0 && lower !== undefined ? (lower + upper) / 2 : upper;
}

export class GestureCalibration {
  private startedAt: number | null = null;
  private readonly handScales: number[] = [];
  private readonly openPalmScales: number[] = [];
  private readonly pinchRatios: number[] = [];

  get running(): boolean {
    return this.startedAt !== null;
  }

  start(timestampMs: number): void {
    this.startedAt = timestampMs;
    this.handScales.length = 0;
    this.openPalmScales.length = 0;
    this.pinchRatios.length = 0;
  }

  remainingMs(timestampMs: number): number {
    if (this.startedAt === null) return 0;
    return Math.max(0, CALIBRATION_DURATION_MS - (timestampMs - this.startedAt));
  }

  sample(hand: TrackedHand, aspectRatio: number, openPalm: boolean, pinching: boolean): void {
    if (this.startedAt === null) return;
    const scale = palmScale(hand, aspectRatio);
    const thumb = hand.landmarks[4];
    const index = hand.landmarks[8];
    if (scale <= 0 || !thumb || !index) return;
    this.handScales.push(scale);
    if (openPalm) this.openPalmScales.push(scale);
    if (pinching) this.pinchRatios.push(distance(thumb, index, aspectRatio) / scale);
  }

  finish(timestampMs: number): GestureCalibrationProfile | null {
    if (this.startedAt === null) return null;
    this.startedAt = null;
    if (this.handScales.length === 0) return null;
    const handSizeSamples = this.openPalmScales.length > 0 ? this.openPalmScales : this.handScales;
    const sortedPinches = [...this.pinchRatios].sort((first, second) => first - second);
    const highPinch = sortedPinches[Math.floor((sortedPinches.length - 1) * 0.75)];
    const pinchRatio = highPinch === undefined
      ? DEFAULT_PINCH_RATIO
      : Math.max(0.3, Math.min(0.62, highPinch * 1.15));
    const profile: GestureCalibrationProfile = {
      handScale: median(handSizeSamples),
      pinchRatio,
      handSamples: handSizeSamples.length,
      pinchSamples: sortedPinches.length,
      calibratedAt: timestampMs,
    };
    return profile;
  }

  cancel(): void {
    this.startedAt = null;
    this.handScales.length = 0;
    this.openPalmScales.length = 0;
    this.pinchRatios.length = 0;
  }
}

export function readCalibrationProfile(value: string | null): GestureCalibrationProfile | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Partial<GestureCalibrationProfile>;
    if (
      typeof candidate.handScale !== "number" || !Number.isFinite(candidate.handScale) || candidate.handScale <= 0 ||
      typeof candidate.pinchRatio !== "number" || !Number.isFinite(candidate.pinchRatio) || candidate.pinchRatio < 0.3 || candidate.pinchRatio > 0.62 ||
      typeof candidate.handSamples !== "number" || typeof candidate.pinchSamples !== "number" || typeof candidate.calibratedAt !== "number"
    ) return null;
    return candidate as GestureCalibrationProfile;
  } catch {
    return null;
  }
}
