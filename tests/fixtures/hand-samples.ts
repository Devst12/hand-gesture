import type { TrackedHand } from "../../src/engine/tracking/smoother";
import type { Point3 } from "../../src/engine/tracking/smoother";

const OPEN: readonly Point3[] = [
  { x: 0.50, y: 0.80, z: 0 }, { x: 0.42, y: 0.72, z: 0 }, { x: 0.34, y: 0.64, z: 0 }, { x: 0.27, y: 0.57, z: 0 }, { x: 0.20, y: 0.50, z: 0 },
  { x: 0.40, y: 0.60, z: 0 }, { x: 0.39, y: 0.47, z: 0 }, { x: 0.38, y: 0.32, z: 0 }, { x: 0.37, y: 0.16, z: 0 },
  { x: 0.48, y: 0.55, z: 0 }, { x: 0.48, y: 0.40, z: 0 }, { x: 0.48, y: 0.25, z: 0 }, { x: 0.48, y: 0.10, z: 0 },
  { x: 0.56, y: 0.57, z: 0 }, { x: 0.57, y: 0.43, z: 0 }, { x: 0.58, y: 0.29, z: 0 }, { x: 0.59, y: 0.15, z: 0 },
  { x: 0.62, y: 0.60, z: 0 }, { x: 0.64, y: 0.49, z: 0 }, { x: 0.66, y: 0.37, z: 0 }, { x: 0.68, y: 0.24, z: 0 },
];

const FIST: readonly Point3[] = [
  { x: 0.50, y: 0.80, z: 0 }, { x: 0.45, y: 0.72, z: 0 }, { x: 0.47, y: 0.66, z: 0 }, { x: 0.50, y: 0.68, z: 0 }, { x: 0.51, y: 0.72, z: 0 },
  { x: 0.40, y: 0.62, z: 0 }, { x: 0.42, y: 0.68, z: 0 }, { x: 0.48, y: 0.71, z: 0 }, { x: 0.52, y: 0.71, z: 0 },
  { x: 0.48, y: 0.60, z: 0 }, { x: 0.49, y: 0.67, z: 0 }, { x: 0.52, y: 0.71, z: 0 }, { x: 0.53, y: 0.72, z: 0 },
  { x: 0.56, y: 0.61, z: 0 }, { x: 0.57, y: 0.68, z: 0 }, { x: 0.59, y: 0.71, z: 0 }, { x: 0.60, y: 0.71, z: 0 },
  { x: 0.62, y: 0.63, z: 0 }, { x: 0.64, y: 0.68, z: 0 }, { x: 0.65, y: 0.70, z: 0 }, { x: 0.65, y: 0.70, z: 0 },
];

const makeHand = (name: string, landmarks: readonly Point3[]): TrackedHand => ({ label: name, score: 0.98, landmarks });
const makePose = (fingers: readonly ("index" | "middle" | "ring" | "pinky")[], thumb = false): TrackedHand => {
  const landmarks = [...FIST];
  const copyIndices = (indices: readonly number[]) => indices.forEach((index) => { landmarks[index] = OPEN[index] ?? landmarks[index]!; });
  if (thumb) copyIndices([1, 2, 3, 4]);
  const chains: Readonly<Record<(typeof fingers)[number], readonly number[]>> = {
    index: [5, 6, 7, 8],
    middle: [9, 10, 11, 12],
    ring: [13, 14, 15, 16],
    pinky: [17, 18, 19, 20],
  };
  fingers.forEach((finger) => copyIndices(chains[finger]));
  return makeHand("Right", landmarks);
};

export const handSamples = {
  openPalm: makeHand("Right", OPEN),
  fist: makeHand("Right", FIST),
  pinch: (() => {
    const landmarks = [...OPEN];
    landmarks[4] = { x: 0.38, y: 0.17, z: 0 };
    landmarks[8] = { x: 0.37, y: 0.16, z: 0 };
    return makeHand("Right", landmarks);
  })(),
  mediumPinch: (() => {
    const landmarks = [...OPEN];
    landmarks[4] = { x: 0.49, y: 0.19, z: 0 };
    landmarks[8] = { x: 0.37, y: 0.16, z: 0 };
    return makeHand("Right", landmarks);
  })(),
  point: makePose(["index"], true),
  twoFingers: makePose(["index", "middle"], true),
  horns: makePose(["index", "pinky"], true),
  thumbsUp: makePose([], true),
};

export function shiftedOpenPalm(xOffset: number): TrackedHand {
  return makeHand("Right", OPEN.map((point) => ({ ...point, x: point.x + xOffset })));
}

export function circleTraceHand(angle: number): TrackedHand {
  const landmarks = [...makePose(["index"], true).landmarks];
  landmarks[8] = { x: 0.5 + Math.cos(angle) * 0.13, y: 0.28 + Math.sin(angle) * 0.13, z: 0 };
  return makeHand("Right", landmarks);
}
