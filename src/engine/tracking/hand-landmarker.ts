import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import type { TrackingWorkerRequest, TrackingWorkerResponse } from "./protocol";
import type { RawHand } from "./smoother";

export type TrackingMode = "worker GPU" | "worker CPU" | "main thread GPU" | "main thread CPU";
export const TRACKING_MODES: readonly TrackingMode[] = ["worker GPU", "worker CPU", "main thread GPU", "main thread CPU"];

export type TrackingUpdate = Readonly<{
  hands: RawHand[];
  timestampMs: number;
  captureMs: number;
  inferenceMs: number;
}>;
type UpdateHandler = (update: TrackingUpdate) => void;
type StatusHandler = (status: string) => void;

const delegateForMode = (mode: TrackingMode): "GPU" | "CPU" => mode.endsWith("CPU") ? "CPU" : "GPU";
const isWorkerMode = (mode: TrackingMode): boolean => mode.startsWith("worker");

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

  async initialize(preferredMode: TrackingMode = "worker GPU"): Promise<void> {
    const delegate = delegateForMode(preferredMode);
    if (isWorkerMode(preferredMode) && typeof Worker !== "undefined" && typeof createImageBitmap === "function") {
      try {
        await this.initializeWorker(delegate);
        return;
      } catch (error) {
        this.worker?.terminate();
        this.worker = null;
        this.workerReady = false;
        this.onStatus(`Worker unavailable; using main thread ${delegate} (${error instanceof Error ? error.message : "initialization failed"}).`);
      }
    } else if (isWorkerMode(preferredMode)) {
      this.onStatus("Worker frame transfer is unavailable; using the main thread.");
    }
    await this.initializeMainThread(delegate);
  }

  async detect(video: HTMLVideoElement, timestampMs: number): Promise<void> {
    if (this.worker && this.workerReady) {
      if (this.pendingFrameId !== null || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      const id = ++this.frameId;
      this.pendingFrameId = id;
      const captureStart = performance.now();
      let bitmap: ImageBitmap;
      try {
        bitmap = await this.createTrackingBitmap(video);
      } catch (error) {
        this.pendingFrameId = null;
        this.onStatus(`Frame capture failed: ${error instanceof Error ? error.message : "camera frame unavailable"}.`);
        return;
      }
      const captureMs = performance.now() - captureStart;
      const worker = this.worker;
      if (!worker || !this.workerReady || this.pendingFrameId !== id) {
        bitmap.close();
        return;
      }
      try {
        const message: TrackingWorkerRequest = { type: "frame", frameId: id, bitmap, timestampMs, captureMs };
        worker.postMessage(message, [bitmap]);
      } catch (error) {
        bitmap.close();
        this.pendingFrameId = null;
        await this.fallbackToMain(error);
      }
      return;
    }

    if (!this.mainLandmarker || this.mainBusy || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    this.mainBusy = true;
    const captureStart = performance.now();
    let bitmap: ImageBitmap | null = null;
    let captureMs = 0;
    try {
      bitmap = await this.createTrackingBitmap(video);
      captureMs = performance.now() - captureStart;
    } catch {
      captureMs = performance.now() - captureStart;
    }
    try {
      const inferenceStart = performance.now();
      const result = this.mainLandmarker.detectForVideo(bitmap ?? video, timestampMs);
      this.publishMainResult(result, timestampMs, captureMs, performance.now() - inferenceStart);
    } catch (error) {
      this.onStatus(`Main-thread tracking error: ${error instanceof Error ? error.message : "inference failed"}`);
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

  private async initializeWorker(delegate: "GPU" | "CPU"): Promise<void> {
    this.onStatus(`Loading hand tracking in a ${delegate} worker…`);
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
          if (this.workerReady) void this.fallbackToMain(new Error(message.message));
          else reject(new Error(message.message));
        } else {
          this.pendingFrameId = null;
          this.onUpdate({ timestampMs: message.timestampMs, hands: message.hands, captureMs: message.captureMs, inferenceMs: message.inferenceMs });
        }
      };
      worker.onerror = (event) => {
        window.clearTimeout(timeout);
        this.pendingFrameId = null;
        if (this.workerReady) void this.fallbackToMain(new Error(event.message));
        else reject(new Error(event.message || "Worker failed to start."));
      };
      worker.onmessageerror = () => {
        window.clearTimeout(timeout);
        if (this.workerReady) void this.fallbackToMain(new Error("Worker result could not be read."));
        else reject(new Error("Worker startup message could not be read."));
      };
    });
    const init: TrackingWorkerRequest = { type: "init", delegate };
    worker.postMessage(init);
    await ready;
  }

  private async initializeMainThread(delegate: "GPU" | "CPU"): Promise<void> {
    this.onStatus(`Loading hand tracking on the main thread (${delegate})…`);
    const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    const sharedOptions = {
      baseOptions: { modelAssetPath: "/mediapipe/hand_landmarker.task" },
      runningMode: "VIDEO" as const,
      numHands: 2,
    };
    if (delegate === "CPU") {
      this.mainLandmarker = await HandLandmarker.createFromOptions(fileset, {
        ...sharedOptions,
        baseOptions: { ...sharedOptions.baseOptions, delegate: "CPU" },
      });
      this.mode = "main thread CPU";
    } else {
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

  private publishMainResult(
    result: ReturnType<HandLandmarker["detectForVideo"]>,
    timestampMs: number,
    captureMs: number,
    inferenceMs: number,
  ): void {
    this.onUpdate({
      timestampMs,
      captureMs,
      inferenceMs,
      hands: result.landmarks.map((landmarks, index) => ({
        landmarks: landmarks.map(({ x, y, z }) => ({ x, y, z })),
        label: result.handedness[index]?.[0]?.categoryName ?? `Hand ${index + 1}`,
        score: result.handedness[index]?.[0]?.score ?? 0,
      })),
    });
  }

  private async fallbackToMain(error: unknown): Promise<void> {
    if (!this.worker && this.mainLandmarker) return;
    const delegate = this.mode ? delegateForMode(this.mode) : "GPU";
    this.worker?.terminate();
    this.worker = null;
    this.workerReady = false;
    this.pendingFrameId = null;
    this.mode = null;
    this.onStatus(`Worker failed; moving tracking to the main thread (${error instanceof Error ? error.message : "unknown worker error"}).`);
    await this.initializeMainThread(delegate);
  }
}
