type FilterConfig = Readonly<{
  minCutoff?: number;
  beta?: number;
  derivativeCutoff?: number;
}>;

export const DEFAULT_ONE_EURO_BETA = 8;

function smoothingAlpha(cutoff: number, frequency: number): number {
  const period = 1 / Math.max(frequency, 1e-6);
  const tau = 1 / (2 * Math.PI * Math.max(cutoff, 1e-6));
  return 1 / (1 + tau / period);
}

export class OneEuroFilter {
  private previousValue: number | null = null;
  private previousDerivative = 0;
  private previousTime: number | null = null;
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly derivativeCutoff: number;

  constructor(config: FilterConfig = {}) {
    this.minCutoff = config.minCutoff ?? 1.2;
    this.beta = config.beta ?? DEFAULT_ONE_EURO_BETA;
    this.derivativeCutoff = config.derivativeCutoff ?? 1;
  }

  filter(value: number, timestampMs: number): number {
    if (this.previousValue === null || this.previousTime === null) {
      this.previousValue = value;
      this.previousTime = timestampMs;
      return value;
    }

    const elapsedSeconds = Math.max((timestampMs - this.previousTime) / 1000, 1e-4);
    const frequency = 1 / elapsedSeconds;
    const derivative = (value - this.previousValue) * frequency;
    const derivativeAlpha = smoothingAlpha(this.derivativeCutoff, frequency);
    const filteredDerivative = derivativeAlpha * derivative + (1 - derivativeAlpha) * this.previousDerivative;
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDerivative);
    const valueAlpha = smoothingAlpha(cutoff, frequency);
    const filteredValue = valueAlpha * value + (1 - valueAlpha) * this.previousValue;

    this.previousValue = filteredValue;
    this.previousDerivative = filteredDerivative;
    this.previousTime = timestampMs;
    return filteredValue;
  }

  reset(): void {
    this.previousValue = null;
    this.previousDerivative = 0;
    this.previousTime = null;
  }
}
