import type { Blendshapes } from "./face-signals";

export type FacePoint = Readonly<{ x: number; y: number }>;

export type FaceWorkerRequest =
  | Readonly<{ type: "init" }>
  | Readonly<{ type: "frame"; bitmap: ImageBitmap; timestampMs: number }>;

export type FaceWorkerResponse =
  | Readonly<{ type: "ready" }>
  | Readonly<{ type: "result"; points: FacePoint[]; shapes: Blendshapes; inferenceMs: number }>
  | Readonly<{ type: "error"; message: string }>;
