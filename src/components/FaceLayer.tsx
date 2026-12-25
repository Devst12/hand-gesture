"use client";

import { useEffect, useState, type RefObject } from "react";
import type { FacePoint, FaceWorkerRequest, FaceWorkerResponse } from "@/engine/face/face-protocol";
import { readFaceSignals, type FaceSignals } from "@/engine/face/face-signals";

const MODEL_URL = "/mediapipe/face_landmarker.task";
const FRAME_INTERVAL_MS = 100;
const WORKER_START_TIMEOUT_MS = 15000;
const EYES = [
  [33, 160, 158, 133, 153, 144],
  [362, 385, 387, 263, 373, 380],
] as const;
const IRIS = [468, 473] as const;

type Props = Readonly<{
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  running: boolean;
  onInferenceMs: (milliseconds: number) => void;
}>;

function drawFace(canvas: HTMLCanvasElement, video: HTMLVideoElement, points: readonly FacePoint[], signals: FaceSignals): void {
  const box = canvas.getBoundingClientRect();
  if (box.width < 1 || box.height < 1) return;
  const dpr = window.devicePixelRatio || 1;
  const width = Math.round(box.width * dpr);
  const height = Math.round(box.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, box.width, box.height);
  if (points.length === 0 || video.videoWidth === 0 || video.videoHeight === 0) return;

  const scale = Math.max(box.width / video.videoWidth, box.height / video.videoHeight);
  const offsetX = (box.width - video.videoWidth * scale) / 2;
  const offsetY = (box.height - video.videoHeight * scale) / 2;
  const x = (point: FacePoint) => point.x * video.videoWidth * scale + offsetX;
  const y = (point: FacePoint) => point.y * video.videoHeight * scale + offsetY;

  context.fillStyle = "rgba(157, 194, 255, .45)";
  for (let index = 0; index < points.length; index += 4) {
    const point = points[index];
    if (point) context.fillRect(x(point), y(point), 1.5, 1.5);
  }

  context.strokeStyle = "#7df9ff";
  context.lineWidth = 1.5;
  for (const eye of EYES) {
    const first = points[eye[0]];
    if (!first) continue;
    context.beginPath();
    context.moveTo(x(first), y(first));
    for (const index of eye.slice(1)) {
      const point = points[index];
      if (point) context.lineTo(x(point), y(point));
    }
    context.closePath();
    context.stroke();
  }

  if (signals.eyesClosed) return;
  for (const index of IRIS) {
    const iris = points[index];
    if (!iris) continue;
    const glow = context.createRadialGradient(x(iris), y(iris), 1, x(iris), y(iris), 14);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.35, "rgba(125, 249, 255, .9)");
    glow.addColorStop(1, "rgba(125, 249, 255, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x(iris), y(iris), 14, 0, Math.PI * 2);
    context.fill();
  }
}

function describe(signals: FaceSignals): string {
  const extras = [
    signals.leftWink && "left wink",
    signals.rightWink && "right wink",
    signals.eyesClosed && "eyes closed",
    signals.mouthOpen && "mouth open",
  ].filter(Boolean);
  return [`Looking: ${signals.gaze}`, ...extras].join(" | ");
}

export function FaceLayer({ videoRef, canvasRef, running, onInferenceMs }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !running) {
      if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      onInferenceMs(0);
      return;
    }

    let disposed = false;
    let ready = false;
    let busy = false;
    let frameTimer: number | undefined;
    let startupTimer: number | undefined;
    let worker: Worker | null = null;

    const fail = (message: string) => {
      if (disposed) return;
      window.clearInterval(frameTimer);
      window.clearTimeout(startupTimer);
      worker?.terminate();
      worker = null;
      busy = false;
      onInferenceMs(0);
      setStatus(message);
    };

    const sendFrame = async () => {
      const video = videoRef.current;
      if (!ready || busy || !video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      busy = true;
      let bitmap: ImageBitmap | null = null;
      try {
        bitmap = await createImageBitmap(video);
        if (disposed || !worker) {
          bitmap.close();
          busy = false;
          return;
        }
        const request: FaceWorkerRequest = { type: "frame", bitmap, timestampMs: performance.now() };
        worker.postMessage(request, [bitmap]);
        bitmap = null;
      } catch {
        bitmap?.close();
        busy = false;
      }
    };

    const startWorker = async () => {
      setStatus("Loading face tracking…");
      try {
        const response = await fetch(MODEL_URL, { method: "HEAD" });
        if (disposed) return;
        if (!response.ok) {
          fail("Face model missing: add public/mediapipe/face_landmarker.task");
          return;
        }
        worker = new Worker(new URL("../engine/face/face.worker.ts", import.meta.url), { type: "module" });
        const activeWorker = worker;
        startupTimer = window.setTimeout(() => fail("Face worker startup timed out."), WORKER_START_TIMEOUT_MS);
        activeWorker.onerror = (event) => fail(event.message || "Face worker failed to start.");
        activeWorker.onmessageerror = () => fail("A face tracking result could not be read from the worker.");
        activeWorker.onmessage = (event: MessageEvent<FaceWorkerResponse>) => {
          const message = event.data;
          if (message.type === "error") {
            fail(message.message);
            return;
          }
          if (message.type === "ready") {
            window.clearTimeout(startupTimer);
            ready = true;
            setStatus("Face tracking ready.");
            return;
          }
          busy = false;
          const currentVideo = videoRef.current;
          if (!canvas || !currentVideo || disposed) return;
          const signals = readFaceSignals(message.shapes);
          onInferenceMs(message.inferenceMs);
          drawFace(canvas, currentVideo, message.points, signals);
          setStatus(message.points.length > 0 ? describe(signals) : "No face found.");
        };
        const init: FaceWorkerRequest = { type: "init" };
        activeWorker.postMessage(init);
        frameTimer = window.setInterval(() => void sendFrame(), FRAME_INTERVAL_MS);
      } catch (error) {
        fail(error instanceof Error ? `Face worker could not start: ${error.message}` : "Face worker could not start.");
      }
    };

    void startWorker();
    return () => {
      disposed = true;
      window.clearInterval(frameTimer);
      window.clearTimeout(startupTimer);
      worker?.terminate();
      if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      onInferenceMs(0);
    };
  }, [enabled, running, videoRef, canvasRef, onInferenceMs]);

  return (
    <section className="face-layer-controls" aria-label="Face tracking settings">
      <label>
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        Enable face and eye tracking
      </label>
      {enabled && <p role="status">{running ? status : "Start the camera first."}</p>}
    </section>
  );
}
