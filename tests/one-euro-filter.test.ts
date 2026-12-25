import { describe, expect, it } from "vitest";
import { OneEuroFilter } from "../src/engine/tracking/one-euro-filter";

describe("OneEuroFilter", () => {
  it("reduces small still-hand noise", () => {
    const filter = new OneEuroFilter({ minCutoff: 1.2, beta: 0.035 });
    const samples = [0, 0.01, -0.008, 0.009, -0.006, 0.004, -0.009];
    const filtered = samples.map((sample, index) => filter.filter(sample, index * 33));
    const rawRange = Math.max(...samples) - Math.min(...samples);
    const filteredRange = Math.max(...filtered) - Math.min(...filtered);

    expect(filteredRange).toBeLessThan(rawRange);
  });

  it("responds to a fast movement more quickly", () => {
    const slowFilter = new OneEuroFilter({ minCutoff: 1.2, beta: 0 });
    const fastFilter = new OneEuroFilter({ minCutoff: 1.2, beta: 0.5 });
    slowFilter.filter(0, 0);
    fastFilter.filter(0, 0);
    const slowOutput = slowFilter.filter(1, 33);
    const fastOutput = fastFilter.filter(1, 33);

    expect(fastOutput).toBeGreaterThan(slowOutput);
    expect(fastOutput).toBeLessThan(1);
  });
});
