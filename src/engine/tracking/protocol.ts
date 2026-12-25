import type { RawHand } from "./smoother";

export type TrackingWorkerRequest =
  | Readonly<{ type: "init" }>
  | Readonly<{ type: "frame"; frameId: number; bitmap: ImageBitmap; timestampMs: number }>;

export type TrackingWorkerResponse =
  | Readonly<{ type: "ready"; delegate: "GPU" | "CPU" }>
  | Readonly<{ type: "result"; frameId: number; timestampMs: number; hands: RawHand[] }>
  | Readonly<{ type: "error"; message: string }>;
