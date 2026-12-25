import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { FaceWorkerRequest, FaceWorkerResponse } from "./face-protocol";

type WorkerScope = {
  onmessage: ((event: MessageEvent<FaceWorkerRequest>) => void) | null;
  postMessage(message: FaceWorkerResponse): void;
};

const scope = self as unknown as WorkerScope;
let landmarker: FaceLandmarker | null = null;

async function create(): Promise<FaceLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const options = (delegate: "GPU" | "CPU") => ({
    baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate },
    runningMode: "VIDEO" as const,
    numFaces: 1,
    outputFaceBlendshapes: true,
  });
  try {
    return await FaceLandmarker.createFromOptions(fileset, options("GPU"));
  } catch {
    return FaceLandmarker.createFromOptions(fileset, options("CPU"));
  }
}

scope.onmessage = async (event) => {
  const message = event.data;
  try {
    if (message.type === "init") {
      landmarker = await create();
      scope.postMessage({ type: "ready" });
      return;
    }
    try {
      if (!landmarker) throw new Error("Face tracking was not initialized.");
      const inferenceStart = performance.now();
      const result = landmarker.detectForVideo(message.bitmap, message.timestampMs);
      const inferenceMs = performance.now() - inferenceStart;
      const points = (result.faceLandmarks[0] ?? []).map(({ x, y }) => ({ x, y }));
      const categories = result.faceBlendshapes?.[0]?.categories ?? [];
      const shapes = Object.fromEntries(categories.map((item) => [item.categoryName, item.score]));
      scope.postMessage({ type: "result", points, shapes, inferenceMs });
    } finally {
      message.bitmap.close();
    }
  } catch (error) {
    scope.postMessage({ type: "error", message: error instanceof Error ? error.message : "Face tracking failed." });
  }
};
