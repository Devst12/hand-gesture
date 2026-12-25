import type { RawHand } from "./smoother";

export type TrackingWorkerRequest =
  | Readonly<{ type: "init"; delegate: "GPU" | "CPU" }>
  | Readonly<{ type: "frame"; frameId: number; bitmap: ImageBitmap; timestampMs: number; captureMs: number }>;

export type TrackingWorkerResponse =
  | Readonly<{ type: "ready"; delegate: "GPU" | "CPU" }>
  | Readonly<{ type: "result"; frameId: number; timestampMs: number; hands: RawHand[]; captureMs: number; inferenceMs: number }>
  | Readonly<{ type: "error"; message: string }>;
