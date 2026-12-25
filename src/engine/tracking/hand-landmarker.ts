import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import type { TrackingWorkerRequest, TrackingWorkerResponse } from "./protocol";
import type { RawHand } from "./smoother";

export type TrackingMode = "worker GPU" | "worker CPU" | "main thread GPU" | "main thread CPU";
export type TrackingUpdate = Readonly<{ hands: RawHand[]; timestampMs: number }>;
type UpdateHandler = (update: TrackingUpdate) => void;
type StatusHandler = (status: string) => void;

export class HandTrackingController {
  private worker: Worker | null = null;
  private mainLandmarker: HandLandmarker | null = null;
  private workerReady = false;
  private frameId = 0;
  private pendingFrameId: number | null = null;
  private mainBusy = false;
  private mode: TrackingMode | null = null;
  private onUpdate: UpdateHandler;
  private onStatus: StatusHandler;

  constructor(onUpdate: UpdateHandler, onStatus: StatusHandler) {
    this.onUpdate = onUpdate;
    this.onStatus = onStatus;
  }

  get currentMode(): TrackingMode | null {
    return this.mode;
  }

  async initialize(): Promise<void> {
    if (typeof Worker !== "undefined" && typeof createImageBitmap === "function") {
      try {
        await this.initializeWorker();
        return;
      } catch (error) {
        this.worker?.terminate();
        this.worker = null;
        this.workerReady = false;
        this.onStatus(`Worker unavailable; using main thread (${error instanceof Error ? error.message : "initialization failed"}).`);
      }
    } else {
      this.onStatus("Worker frame transfer is unavailable; using the main thread.");
    }
    await this.initializeMainThread();
  }

  async detect(video: HTMLVideoElement, timestampMs: number): Promise<void> {
    if (this.worker && this.workerReady) {
      if (this.pendingFrameId !== null || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      const id = ++this.frameId;
      this.pendingFrameId = id;
      try {
        const bitmap = await this.createTrackingBitmap(video);
        if (!this.worker || !this.workerReady || this.pendingFrameId !== id) {
          bitmap.close();
          return;
        }
        const message: TrackingWorkerRequest = { type: "frame", frameId: id, bitmap, timestampMs };
        this.worker.postMessage(message, [bitmap]);
      } catch (error) {
        this.pendingFrameId = null;
        await this.fallbackToMain(error);
      }
      return;
    }

    if (!this.mainLandmarker || this.mainBusy || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    this.mainBusy = true;
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await this.createTrackingBitmap(video);
      this.publishMainResult(this.mainLandmarker.detectForVideo(bitmap, timestampMs), timestampMs);
    } catch {
      try {
        this.publishMainResult(this.mainLandmarker.detectForVideo(video, timestampMs), timestampMs);
      } catch (error) {
        this.onStatus(`Main-thread tracking error: ${error instanceof Error ? error.message : "inference failed"}`);
      }
    } finally {
      bitmap?.close();
      this.mainBusy = false;
    }
  }

  close(): void {
    this.worker?.terminate();
    this.worker = null;
    this.workerReady = false;
    this.pendingFrameId = null;
    this.mainLandmarker?.close();
    this.mainLandmarker = null;
    this.mode = null;
  }

  private async initializeWorker(): Promise<void> {
    this.onStatus("Loading hand tracking in a worker…");
    const worker = new Worker(new URL("./tracking.worker.ts", import.meta.url), { type: "module" });
    this.worker = worker;
    const ready = new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("Worker startup timed out.")), 15000);
      worker.onmessage = (event: MessageEvent<TrackingWorkerResponse>) => {
        const message = event.data;
        if (message.type === "ready") {
          window.clearTimeout(timeout);
          this.workerReady = true;
          this.mode = message.delegate === "GPU" ? "worker GPU" : "worker CPU";
          this.onStatus(`Tracking ready (${this.mode}).`);
          resolve();
        } else if (message.type === "error") {
          window.clearTimeout(timeout);
          this.pendingFrameId = null;
          if (this.workerReady) {
            void this.fallbackToMain(new Error(message.message));
          } else {
            reject(new Error(message.message));
          }
        } else {
          this.pendingFrameId = null;
          this.onUpdate({ timestampMs: message.timestampMs, hands: message.hands });
        }
      };
      worker.onerror = (event) => {
        window.clearTimeout(timeout);
        this.pendingFrameId = null;
        if (this.workerReady) void this.fallbackToMain(new Error(event.message));
        else reject(new Error(event.message || "Worker failed to start."));
      };
    });
    const init: TrackingWorkerRequest = { type: "init" };
    worker.postMessage(init);
    await ready;
  }

  private async initializeMainThread(): Promise<void> {
    this.onStatus("Loading hand tracking on the main thread…");
    const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    const sharedOptions = {
      baseOptions: { modelAssetPath: "/mediapipe/hand_landmarker.task" },
      runningMode: "VIDEO" as const,
      numHands: 2,
    };

    try {
      this.mainLandmarker = await HandLandmarker.createFromOptions(fileset, {
        ...sharedOptions,
        baseOptions: { ...sharedOptions.baseOptions, delegate: "GPU" },
      });
      this.mode = "main thread GPU";
    } catch {
      this.mainLandmarker = await HandLandmarker.createFromOptions(fileset, {
        ...sharedOptions,
        baseOptions: { ...sharedOptions.baseOptions, delegate: "CPU" },
      });
      this.mode = "main thread CPU";
    }
    this.onStatus(`Tracking ready (${this.mode}).`);
  }

  private async createTrackingBitmap(video: HTMLVideoElement): Promise<ImageBitmap> {
    if (typeof createImageBitmap !== "function" || video.videoWidth < 1 || video.videoHeight < 1) {
      throw new Error("A camera frame is not ready for tracking.");
    }
    const scale = Math.min(1, 320 / video.videoWidth, 240 / video.videoHeight);
    return createImageBitmap(video, {
      resizeWidth: Math.max(1, Math.round(video.videoWidth * scale)),
      resizeHeight: Math.max(1, Math.round(video.videoHeight * scale)),
      resizeQuality: "low",
    });
  }

  private publishMainResult(result: ReturnType<HandLandmarker["detectForVideo"]>, timestampMs: number): void {
    this.onUpdate({
      timestampMs,
      hands: result.landmarks.map((landmarks, index) => ({
        landmarks: landmarks.map(({ x, y, z }) => ({ x, y, z })),
        label: result.handedness[index]?.[0]?.categoryName ?? `Hand ${index + 1}`,
        score: result.handedness[index]?.[0]?.score ?? 0,
      })),
    });
  }

  private async fallbackToMain(error: unknown): Promise<void> {
    if (!this.worker && this.mainLandmarker) return;
    this.worker?.terminate();
    this.worker = null;
    this.workerReady = false;
    this.pendingFrameId = null;
    this.onStatus(`Worker failed; moving tracking to the main thread (${error instanceof Error ? error.message : "unknown worker error"}).`);
    await this.initializeMainThread();
  }
}
