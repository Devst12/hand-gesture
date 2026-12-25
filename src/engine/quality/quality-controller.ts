export type QualityMode = "auto" | "high" | "balanced" | "low";
export type EffectiveQuality = Exclude<QualityMode, "auto">;

const PARTICLE_LIMIT: Readonly<Record<EffectiveQuality, number>> = {
  high: 40,
  balanced: 24,
  low: 8,
};

const QUALITY_ORDER: readonly EffectiveQuality[] = ["low", "balanced", "high"];

export class QualityController {
  private mode: QualityMode = "auto";
  private effective: EffectiveQuality = "balanced";
  private lowSince: number | null = null;
  private highSince: number | null = null;
  private lastChange = 0;

  get selectedMode(): QualityMode {
    return this.mode;
  }

  get effectiveQuality(): EffectiveQuality {
    return this.effective;
  }

  get particleLimit(): number {
    return PARTICLE_LIMIT[this.effective];
  }

  setMode(mode: QualityMode): EffectiveQuality {
    this.mode = mode;
    this.lowSince = null;
    this.highSince = null;
    if (mode !== "auto") this.effective = mode;
    return this.effective;
  }

  observe(renderFps: number, nowMs: number): EffectiveQuality {
    if (this.mode !== "auto") return this.effective;
    if (renderFps < 48) {
      this.lowSince ??= nowMs;
      this.highSince = null;
      if (nowMs - this.lowSince >= 1200 && nowMs - this.lastChange >= 1200) {
        this.changeBy(-1, nowMs);
        this.lowSince = nowMs;
      }
    } else if (renderFps >= 58) {
      this.highSince ??= nowMs;
      this.lowSince = null;
      if (nowMs - this.highSince >= 6000 && nowMs - this.lastChange >= 3000) {
        this.changeBy(1, nowMs);
        this.highSince = nowMs;
      }
    } else {
      this.lowSince = null;
      this.highSince = null;
    }
    return this.effective;
  }

  private changeBy(direction: -1 | 1, nowMs: number): void {
    const index = QUALITY_ORDER.indexOf(this.effective);
    const nextIndex = Math.max(0, Math.min(QUALITY_ORDER.length - 1, index + direction));
    this.effective = QUALITY_ORDER[nextIndex] ?? "balanced";
    this.lastChange = nowMs;
  }
}
