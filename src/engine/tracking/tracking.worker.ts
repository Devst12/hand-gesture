import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import type { TrackingWorkerRequest, TrackingWorkerResponse } from "./protocol";

type WorkerScope = {
  onmessage: ((event: MessageEvent<TrackingWorkerRequest>) => void) | null;
  onmessageerror: (() => void) | null;
  postMessage(message: TrackingWorkerResponse): void;
};

const workerScope: WorkerScope = self as unknown as WorkerScope;
let landmarker: HandLandmarker | null = null;

async function createLandmarker(delegate: "GPU" | "CPU"): Promise<{ landmarker: HandLandmarker; delegate: "GPU" | "CPU" }> {
  const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const sharedOptions = {
    baseOptions: { modelAssetPath: "/mediapipe/hand_landmarker.task" },
    runningMode: "VIDEO" as const,
    numHands: 2,
  };

  if (delegate === "CPU") {
    return {
      landmarker: await HandLandmarker.createFromOptions(fileset, {
        ...sharedOptions,
        baseOptions: { ...sharedOptions.baseOptions, delegate: "CPU" },
      }),
      delegate: "CPU",
    };
  }
  try {
    return {
      landmarker: await HandLandmarker.createFromOptions(fileset, {
        ...sharedOptions,
        baseOptions: { ...sharedOptions.baseOptions, delegate: "GPU" },
      }),
      delegate: "GPU",
    };
  } catch {
    return {
      landmarker: await HandLandmarker.createFromOptions(fileset, {
        ...sharedOptions,
        baseOptions: { ...sharedOptions.baseOptions, delegate: "CPU" },
      }),
      delegate: "CPU",
    };
  }
}

workerScope.onmessage = async (event: MessageEvent<TrackingWorkerRequest>) => {
  const message = event.data;
  try {
    if (message.type === "init") {
      const created = await createLandmarker(message.delegate);
      landmarker = created.landmarker;
      workerScope.postMessage({ type: "ready", delegate: created.delegate } satisfies TrackingWorkerResponse);
      return;
    }

    if (!landmarker) {
      throw new Error("The tracking worker was not initialized.");
    }

    try {
      const inferenceStart = performance.now();
      const result = landmarker.detectForVideo(message.bitmap, message.timestampMs);
      const inferenceMs = performance.now() - inferenceStart;
      const hands = result.landmarks.map((landmarks, index) => ({
        landmarks: landmarks.map(({ x, y, z }) => ({ x, y, z })),
        label: result.handedness[index]?.[0]?.categoryName ?? `Hand ${index + 1}`,
        score: result.handedness[index]?.[0]?.score ?? 0,
      }));
      workerScope.postMessage({ type: "result", frameId: message.frameId, timestampMs: message.timestampMs, hands, captureMs: message.captureMs, inferenceMs } satisfies TrackingWorkerResponse);
    } finally {
      message.bitmap.close();
    }
  } catch (error) {
    workerScope.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : "MediaPipe tracking failed.",
    } satisfies TrackingWorkerResponse);
  }
};

workerScope.onmessageerror = () => {
  workerScope.postMessage({ type: "error", message: "A camera frame could not be transferred to the tracking worker." } satisfies TrackingWorkerResponse);
};
