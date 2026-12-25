import { OneEuroFilter } from "./one-euro-filter";

export type Point3 = Readonly<{ x: number; y: number; z: number }>;
export type TrackedHand = Readonly<{
  landmarks: readonly Point3[];
  label: string;
  score: number;
}>;
export type RawHand = Readonly<{
  landmarks: readonly Point3[];
  label: string;
  score: number;
}>;

export class HandSmoother {
  private filters = new Map<string, OneEuroFilter>();

  smooth(hands: readonly RawHand[], timestampMs: number): TrackedHand[] {
    const activeKeys = new Set<string>();
    const result = hands.map((hand, handIndex) => {
      const handKey = hand.label === "Left" || hand.label === "Right" ? hand.label : `${hand.label}:${handIndex}`;
      const landmarks = hand.landmarks.map((point, pointIndex) => {
        const filterAxis = (axis: keyof Point3): number => {
          const key = `${handKey}:${pointIndex}:${axis}`;
          activeKeys.add(key);
          let filter = this.filters.get(key);
          if (!filter) {
            filter = new OneEuroFilter();
            this.filters.set(key, filter);
          }
          return filter.filter(point[axis], timestampMs);
        };
        return {
          x: filterAxis("x"),
          y: filterAxis("y"),
          z: filterAxis("z"),
        };
      });
      return { landmarks, label: hand.label, score: hand.score };
    });

    for (const key of this.filters.keys()) {
      if (!activeKeys.has(key)) this.filters.delete(key);
    }
    return result;
  }

  reset(): void {
    this.filters.clear();
  }
}
