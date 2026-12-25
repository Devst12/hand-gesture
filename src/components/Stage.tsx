"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Hud } from "./Hud";
import { explainCameraError, openCamera, releaseCamera } from "@/engine/camera/stream";
import { listCameras, type CameraDevice } from "@/engine/camera/devices";
import { HandTrackingController, TRACKING_MODES, type TrackingMode } from "@/engine/tracking/hand-landmarker";
import { HandPredictor } from "@/engine/tracking/hand-predictor";
import { chooseBestTrackingMode, formatBenchmarkTable, summarizeBenchmark, type PerformanceSample, type TrackingBenchmarkResult } from "@/engine/tracking/benchmark";
import { HandSmoother, type RawHand, type TrackedHand } from "@/engine/tracking/smoother";
import { GestureRecognizer } from "@/engine/gestures/gesture-recognizer";
import { GestureSampleRecorder } from "@/engine/gestures/sample-recorder";
import type { GestureActivation, GestureHoldStatus, GestureName } from "@/engine/gestures/types";
import { GestureRecorder } from "./GestureRecorder";
import { Toolbar } from "./Toolbar";
import { DrawingEngine, type InkSettings } from "@/engine/draw/drawing-engine";
import { downloadDrawingPng } from "@/engine/draw/png-export";
import { NinjaModeEffect } from "@/engine/effects/ninja/ninja-mode";
import { NinjaRenderer } from "@/engine/effects/ninja/ninja-renderer";
import { SorcererModeEffect } from "@/engine/effects/sorcerer/sorcerer-mode";
import { SorcererRenderer } from "@/engine/effects/sorcerer/sorcerer-renderer";
import { StormModeEffect } from "@/engine/effects/storm/storm-mode";
import { StormRenderer } from "@/engine/effects/storm/storm-renderer";
import { useAirModeStore, type AirMode } from "@/engine/modes/mode-store";
import { WakeGestureController } from "@/engine/modes/mode-controller";
import { ModeSounds } from "@/engine/modes/mode-sounds";
import { ModeSelector } from "./ModeSelector";
import { RecordingControls } from "./RecordingControls";
import { ClipRecorder } from "@/engine/recording/clip-recorder";
import { QualityController, type EffectiveQuality, type QualityMode } from "@/engine/quality/quality-controller";
import { FaceLayer } from "./FaceLayer";
import { PerformancePanel } from "./PerformancePanel";
import { EasyControlPanel } from "./EasyControlPanel";
import { GestureCalibration, readCalibrationProfile, type GestureCalibrationProfile } from "@/engine/gestures/calibration";

const CONNECTIONS: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const TRACKING_MODE_STORAGE_KEY = "air-magic-tracking-mode";
const GESTURE_CALIBRATION_STORAGE_KEY = "air-magic-gesture-calibration";
const BENCHMARK_MODE_MS = 30_000;
const EMPTY_PERFORMANCE: PerformanceSample = { cameraFps: 0, frameCaptureMs: 0, handInferenceMs: 0, faceInferenceMs: 0, drawMs: 0, trackingFps: 0, renderFps: 0 };

function storedTrackingMode(): TrackingMode {
  if (typeof window === "undefined") return "worker GPU";
  try {
    const value = window.localStorage.getItem(TRACKING_MODE_STORAGE_KEY);
    if (value === "worker GPU" || value === "worker CPU" || value === "main thread GPU" || value === "main thread CPU") return value;
  } catch {
    return "worker GPU";
  }
  return "worker GPU";
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function storedGestureCalibration(): GestureCalibrationProfile | null {
  if (typeof window === "undefined") return null;
  try {
    return readCalibrationProfile(window.localStorage.getItem(GESTURE_CALIBRATION_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function Stage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement>(null);
  const ninjaCanvasRef = useRef<HTMLCanvasElement>(null);
  const sorcererCanvasRef = useRef<HTMLCanvasElement>(null);
  const stormCanvasRef = useRef<HTMLCanvasElement>(null);
  const recordingCanvasRef = useRef<HTMLCanvasElement>(null);
  const faceCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controllerRef = useRef<HandTrackingController | null>(null);
  const animationRef = useRef<number | null>(null);
  const startIdRef = useRef(0);
  const controllerSetupIdRef = useRef(0);
  const benchmarkRunIdRef = useRef(0);
  const handPredictorRef = useRef(new HandPredictor());
  const gestureCalibrationRef = useRef(new GestureCalibration());
  const smootherRef = useRef(new HandSmoother());
  const recognizerRef = useRef(new GestureRecognizer());
  const sampleRecorderRef = useRef(new GestureSampleRecorder());
  const drawingEngineRef = useRef(new DrawingEngine());
  const ninjaEffectRef = useRef(new NinjaModeEffect());
  const ninjaRendererRef = useRef<NinjaRenderer | null>(null);
  const sorcererEffectRef = useRef(new SorcererModeEffect());
  const sorcererRendererRef = useRef<SorcererRenderer | null>(null);
  const stormEffectRef = useRef(new StormModeEffect());
  const stormRendererRef = useRef<StormRenderer | null>(null);
  const clipRecorderRef = useRef<ClipRecorder | null>(null);
  const clipRecordingRef = useRef(false);
  const qualityControllerRef = useRef(new QualityController());
  const wakeGestureRef = useRef(new WakeGestureController());
  const modeSoundsRef = useRef(new ModeSounds());
  const handsRef = useRef<TrackedHand[]>([]);
  const gesturesRef = useRef<GestureActivation[]>([]);
  const metricsRef = useRef({ render: 0, tracking: 0 });
  const performanceMetricsRef = useRef<PerformanceSample>(EMPTY_PERFORMANCE);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState("");
  const [running, setRunning] = useState(false);
  const [cameraMessage, setCameraMessage] = useState("");
  const [trackingStatus, setTrackingStatus] = useState("Camera is off. Start it when you are ready.");
  const [renderFps, setRenderFps] = useState(0);
  const [trackingMode, setTrackingModeState] = useState<TrackingMode>(storedTrackingMode);
  const [delegate, setDelegate] = useState<TrackingMode | null>(null);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceSample>(EMPTY_PERFORMANCE);
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkStatus, setBenchmarkStatus] = useState("");
  const [benchmarkResults, setBenchmarkResults] = useState<TrackingBenchmarkResult[]>([]);
  const [gestureCalibrationProfile, setGestureCalibrationProfile] = useState<GestureCalibrationProfile | null>(storedGestureCalibration);
  const gestureCalibrationProfileRef = useRef<GestureCalibrationProfile | null>(gestureCalibrationProfile);
  const [calibrationRemainingMs, setCalibrationRemainingMs] = useState(0);
  const [calibrationStatus, setCalibrationStatus] = useState(() => gestureCalibrationProfile
    ? `Saved ${gestureCalibrationProfile.handSamples} hand samples and ${gestureCalibrationProfile.pinchSamples} pinch samples.`
    : "Calibration learns your palm size and pinch distance.");
  const [holdStatus, setHoldStatus] = useState<GestureHoldStatus | null>(null);
  const [qualityMode, setQualityModeState] = useState<QualityMode>("auto");
  const [effectiveQuality, setEffectiveQuality] = useState<EffectiveQuality>("balanced");
  const [clipRecording, setClipRecording] = useState(false);
  const [clipStatus, setClipStatus] = useState("");
  const [trackingFps, setTrackingFps] = useState(0);
  const [handCount, setHandCount] = useState(0);
  const [copyStatus, setCopyStatus] = useState("");
  const [activeGestures, setActiveGestures] = useState("");
  const [sampleRecording, setSampleRecording] = useState(false);
  const [sampleFrameCount, setSampleFrameCount] = useState(0);
  const [savedSampleCount, setSavedSampleCount] = useState(0);
  const [sampleStatus, setSampleStatus] = useState("Start the camera to record landmark samples.");
  const [inkColor, setInkColor] = useState("#a9c3ff");
  const [inkThickness, setInkThickness] = useState(6);
  const [inkGlow, setInkGlow] = useState(true);
  const [includeCamera, setIncludeCamera] = useState(true);
  const [canUndoInk, setCanUndoInk] = useState(false);
  const [canRedoInk, setCanRedoInk] = useState(false);
  const [penDown, setPenDown] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [ninjaStatus, setNinjaStatus] = useState("");
  const selectedMode = useAirModeStore((state) => state.selectedMode);
  const awake = useAirModeStore((state) => state.awake);
  const muted = useAirModeStore((state) => state.muted);

  useEffect(() => {
    const recorder = new ClipRecorder((state) => {
      clipRecordingRef.current = state.recording;
      setClipRecording(state.recording);
      setClipStatus(state.status);
    });
    clipRecorderRef.current = recorder;
    return () => {
      recorder.dispose();
      if (clipRecorderRef.current === recorder) clipRecorderRef.current = null;
    };
  }, []);

  const stop = () => {
    startIdRef.current += 1;
    controllerSetupIdRef.current += 1;
    benchmarkRunIdRef.current += 1;
    setBenchmarkRunning(false);
    gestureCalibrationRef.current.cancel();
    setCalibrationRemainingMs(0);
    setHoldStatus(null);
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    controllerRef.current?.close();
    controllerRef.current = null;
    clipRecorderRef.current?.stop();
    releaseCamera(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    handsRef.current = [];
    drawingEngineRef.current.endStroke();
    ninjaEffectRef.current.reset();
    sorcererEffectRef.current.reset();
    stormEffectRef.current.reset();
    stageRef.current?.style.setProperty("--storm-shake-x", "0px");
    stageRef.current?.style.setProperty("--storm-shake-y", "0px");
    wakeGestureRef.current.reset();
    useAirModeStore.getState().setAwake(false);
    smootherRef.current.reset();
    handPredictorRef.current.reset();
    recognizerRef.current.reset();
    if (sampleRecorderRef.current.recording) sampleRecorderRef.current.finish();
    setSampleRecording(false);
    setSampleFrameCount(0);
    setSavedSampleCount(sampleRecorderRef.current.savedCount);
    setSampleStatus(sampleRecorderRef.current.status);
    gesturesRef.current = [];
    setActiveGestures("");
    setRunning(false);
    setRenderFps(0);
    setTrackingFps(0);
    setHandCount(0);
    setCanUndoInk(drawingEngineRef.current.canUndo);
    setCanRedoInk(drawingEngineRef.current.canRedo);
    setPenDown(false);
    setTrackingStatus("Camera is off.");
  };

  useEffect(() => () => {
    startIdRef.current += 1;
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    controllerRef.current?.close();
    ninjaRendererRef.current?.dispose();
    ninjaRendererRef.current = null;
    sorcererRendererRef.current?.dispose();
    sorcererRendererRef.current = null;
    stormRendererRef.current?.dispose();
    stormRendererRef.current = null;
    void modeSoundsRef.current.dispose();
    releaseCamera(streamRef.current);
  }, []);

  const updateHands = (hands: readonly RawHand[], timestampMs: number) => {
    handsRef.current = smootherRef.current.smooth(hands, timestampMs);
    handPredictorRef.current.update(handsRef.current, timestampMs);
    const video = videoRef.current;
    const aspectRatio = video && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 1;
    gesturesRef.current = recognizerRef.current.update(handsRef.current, timestampMs, aspectRatio, gestureCalibrationProfileRef.current ?? undefined);
    setHoldStatus(recognizerRef.current.holdStatus(timestampMs));
    if (gestureCalibrationRef.current.running) {
      handsRef.current.forEach((hand, handIndex) => {
        const signNames = gesturesRef.current.filter((gesture) => gesture.handIndex === handIndex).map((gesture) => gesture.name);
        gestureCalibrationRef.current.sample(hand, aspectRatio, signNames.includes("open-palm"), signNames.includes("pinch"));
      });
      const remaining = gestureCalibrationRef.current.remainingMs(timestampMs);
      setCalibrationRemainingMs(remaining);
      if (remaining === 0) {
        const profile = gestureCalibrationRef.current.finish(timestampMs);
        if (profile) {
          gestureCalibrationProfileRef.current = profile;
          setGestureCalibrationProfile(profile);
          try { window.localStorage.setItem(GESTURE_CALIBRATION_STORAGE_KEY, JSON.stringify(profile)); } catch { /* Calibration still works for this session when storage is unavailable. */ }
          setCalibrationStatus(`Saved ${profile.handSamples} hand samples and ${profile.pinchSamples} pinch samples.`);
        } else {
          gestureCalibrationRef.current.cancel();
          setCalibrationStatus("No hand samples captured. Try again with your hand visible.");
        }
        setCalibrationRemainingMs(0);
      }
    }
    const mode = useAirModeStore.getState();
    const wakeAction = wakeGestureRef.current.update(gesturesRef.current, mode.awake);
    if (wakeAction) {
      mode.setAwake(wakeAction === "wake");
      modeSoundsRef.current.play(wakeAction);
      if (wakeAction === "sleep") {
        drawingEngineRef.current.endStroke();
        ninjaEffectRef.current.reset();
        sorcererEffectRef.current.reset();
        stormEffectRef.current.reset();
        stageRef.current?.style.setProperty("--storm-shake-x", "0px");
        stageRef.current?.style.setProperty("--storm-shake-y", "0px");
      }
    }
    sampleRecorderRef.current.push(handsRef.current, timestampMs);
    metricsRef.current.tracking += 1;
  };

  const initializeHandTracking = async (mode: TrackingMode): Promise<TrackingMode | null> => {
    const setupId = ++controllerSetupIdRef.current;
    controllerRef.current?.close();
    const controller = new HandTrackingController((update) => {
      performanceMetricsRef.current = {
        ...performanceMetricsRef.current,
        frameCaptureMs: update.captureMs,
        handInferenceMs: update.inferenceMs,
      };
      updateHands(update.hands, update.timestampMs);
    }, setTrackingStatus);
    controllerRef.current = controller;
    setDelegate(null);
    await controller.initialize(mode);
    if (setupId !== controllerSetupIdRef.current || controllerRef.current !== controller) {
      controller.close();
      return null;
    }
    const actualMode = controller.currentMode;
    setDelegate(actualMode);
    return actualMode;
  };

  const startLoop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const recordingCanvas = recordingCanvasRef.current;
    const ninjaCanvas = ninjaCanvasRef.current;
    const sorcererCanvas = sorcererCanvasRef.current;
    const stormCanvas = stormCanvasRef.current;
    if (!video || !canvas || !ninjaCanvas || !sorcererCanvas || !stormCanvas) return;
    if (!ninjaRendererRef.current) {
      try {
        ninjaRendererRef.current = new NinjaRenderer(ninjaCanvas);
        setNinjaStatus("");
      } catch {
        setNinjaStatus("WebGL effects are unavailable in this browser.");
      }
    }
    if (!sorcererRendererRef.current) {
      try {
        sorcererRendererRef.current = new SorcererRenderer(sorcererCanvas);
        setNinjaStatus("");
      } catch {
        setNinjaStatus("WebGL effects are unavailable in this browser.");
      }
    }
    if (!stormRendererRef.current) {
      try {
        stormRendererRef.current = new StormRenderer(stormCanvas);
        setNinjaStatus("");
      } catch {
        setNinjaStatus("WebGL effects are unavailable in this browser.");
      }
    }
    const context = canvas.getContext("2d");
    if (!context) {
      setTrackingStatus("Could not create the landmark canvas.");
      return;
    }
    const recordingContext = recordingCanvas?.getContext("2d");
    const counters = metricsRef.current;
    let metricsStart = performance.now();
    let lastRenderCount = counters.render;
    let lastTrackingCount = counters.tracking;
    let lastCameraTime = video.currentTime;
    let cameraFps = 0;

    const draw = (time: number) => {
      const drawStart = performance.now();
      counters.render += 1;
      const predictedHands = handPredictorRef.current.predict(time);
      const currentMode = useAirModeStore.getState();
      const modeGestures = currentMode.awake ? gesturesRef.current : [];
      if (currentMode.selectedMode === "writing") drawingEngineRef.current.update(predictedHands, modeGestures, time);
      if (currentMode.selectedMode === "ninja") ninjaEffectRef.current.update(predictedHands, modeGestures, time);
      if (currentMode.selectedMode === "sorcerer") sorcererEffectRef.current.update(predictedHands, modeGestures, time);
      if (currentMode.selectedMode === "storm") stormEffectRef.current.update(predictedHands, modeGestures, time, currentMode.awake);
      const box = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(box.width * dpr));
      const height = Math.max(1, Math.round(box.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, box.width, box.height);
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        const scale = Math.max(box.width / video.videoWidth, box.height / video.videoHeight);
        const offsetX = (box.width - video.videoWidth * scale) / 2;
        const offsetY = (box.height - video.videoHeight * scale) / 2;
        for (const hand of predictedHands) {
          context.lineWidth = 2;
          context.lineCap = "round";
          context.strokeStyle = "rgba(157, 194, 255, .88)";
          context.shadowColor = "rgba(125, 169, 255, .9)";
          context.shadowBlur = 8;
          for (const [from, to] of CONNECTIONS) {
            const first = hand.landmarks[from];
            const second = hand.landmarks[to];
            if (!first || !second) continue;
            context.beginPath();
            context.moveTo(first.x * video.videoWidth * scale + offsetX, first.y * video.videoHeight * scale + offsetY);
            context.lineTo(second.x * video.videoWidth * scale + offsetX, second.y * video.videoHeight * scale + offsetY);
            context.stroke();
          }
          context.fillStyle = "#e9f1ff";
          for (const point of hand.landmarks) {
            context.beginPath();
            context.arc(point.x * video.videoWidth * scale + offsetX, point.y * video.videoHeight * scale + offsetY, 3, 0, Math.PI * 2);
            context.fill();
          }
        }
        context.shadowBlur = 0;
      }

      const inkCanvas = inkCanvasRef.current;
      const inkContext = inkCanvas?.getContext("2d");
      if (inkCanvas && inkContext) {
        const inkWidth = Math.max(1, Math.round(box.width * dpr));
        const inkHeight = Math.max(1, Math.round(box.height * dpr));
        if (inkCanvas.width !== inkWidth || inkCanvas.height !== inkHeight) {
          inkCanvas.width = inkWidth;
          inkCanvas.height = inkHeight;
        }
        inkContext.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawingEngineRef.current.render(inkContext, box.width, box.height, video.videoWidth, video.videoHeight);
      }

      const selectedVisualMode = useAirModeStore.getState().selectedMode;
      if (selectedVisualMode === "ninja") {
        ninjaEffectRef.current.step(time);
        ninjaRendererRef.current?.render(ninjaEffectRef.current.snapshot(), box.width, box.height, time);
      } else if (selectedVisualMode === "sorcerer") {
        sorcererRendererRef.current?.render(sorcererEffectRef.current.snapshot(time), box.width, box.height, time);
      } else if (selectedVisualMode === "storm") {
        const stormSnapshot = stormEffectRef.current.snapshot(time);
        stormRendererRef.current?.render(stormSnapshot, box.width, box.height, time);
        stageRef.current?.style.setProperty("--storm-shake-x", `${stormSnapshot.shakeX}px`);
        stageRef.current?.style.setProperty("--storm-shake-y", `${stormSnapshot.shakeY}px`);
      } else {
        stageRef.current?.style.setProperty("--storm-shake-x", "0px");
        stageRef.current?.style.setProperty("--storm-shake-y", "0px");
      }

      if (clipRecordingRef.current && recordingCanvas && recordingContext && video.videoWidth > 0 && video.videoHeight > 0) {
        const captureWidth = Math.max(1, Math.min(1280, Math.round(box.width)));
        const captureHeight = Math.max(1, Math.round(captureWidth * box.height / Math.max(1, box.width)));
        if (recordingCanvas.width !== captureWidth || recordingCanvas.height !== captureHeight) {
          recordingCanvas.width = captureWidth;
          recordingCanvas.height = captureHeight;
        }
        recordingContext.clearRect(0, 0, captureWidth, captureHeight);
        const videoScale = Math.max(captureWidth / video.videoWidth, captureHeight / video.videoHeight);
        const videoWidth = video.videoWidth * videoScale;
        const videoHeight = video.videoHeight * videoScale;
        recordingContext.save();
        recordingContext.translate(captureWidth, 0);
        recordingContext.scale(-1, 1);
        recordingContext.drawImage(video, (captureWidth - videoWidth) / 2, (captureHeight - videoHeight) / 2, videoWidth, videoHeight);
        recordingContext.drawImage(canvas, 0, 0, captureWidth, captureHeight);
        recordingContext.restore();
        const selected = useAirModeStore.getState().selectedMode;
        const effectCanvas = selected === "ninja" ? ninjaCanvasRef.current : selected === "sorcerer" ? sorcererCanvasRef.current : selected === "storm" ? stormCanvasRef.current : null;
        if (effectCanvas) recordingContext.drawImage(effectCanvas, 0, 0, captureWidth, captureHeight);
        const inkCanvas = inkCanvasRef.current;
        if (inkCanvas) {
          recordingContext.save();
          recordingContext.translate(captureWidth, 0);
          recordingContext.scale(-1, 1);
          recordingContext.drawImage(inkCanvas, 0, 0, captureWidth, captureHeight);
          recordingContext.restore();
        }
        const faceCanvas = faceCanvasRef.current;
        if (faceCanvas) recordingContext.drawImage(faceCanvas, 0, 0, captureWidth, captureHeight);
      }

      void controllerRef.current?.detect(video, time);
      if (video.currentTime !== lastCameraTime) {
        if (lastCameraTime > 0) cameraFps = Math.max(0, Math.round(1 / Math.max(0.001, video.currentTime - lastCameraTime)));
        lastCameraTime = video.currentTime;
      }
      if (time - metricsStart >= 500) {
        const elapsed = (time - metricsStart) / 1000;
        const measuredRenderFps = Math.round((counters.render - lastRenderCount) / elapsed);
        setRenderFps(measuredRenderFps);
        const measuredQuality = qualityControllerRef.current.observe(measuredRenderFps, time);
        setEffectiveQuality(measuredQuality);
        ninjaEffectRef.current.setParticleLimit(qualityControllerRef.current.particleLimit);
        const measuredTrackingFps = Math.round((counters.tracking - lastTrackingCount) / elapsed);
        setTrackingFps(measuredTrackingFps);
        setHandCount(handsRef.current.length);
        setActiveGestures(gesturesRef.current.map((gesture) => gesture.name.replaceAll("-", " ")).join(", "));
        setSampleRecording(sampleRecorderRef.current.recording);
        setSampleFrameCount(sampleRecorderRef.current.count);
        setSavedSampleCount(sampleRecorderRef.current.savedCount);
        setSampleStatus(sampleRecorderRef.current.status);
        setCanUndoInk(drawingEngineRef.current.canUndo);
        setCanRedoInk(drawingEngineRef.current.canRedo);
        setPenDown(drawingEngineRef.current.isDrawing);
        performanceMetricsRef.current = {
          ...performanceMetricsRef.current,
          cameraFps,
          drawMs: performance.now() - drawStart,
          trackingFps: measuredTrackingFps,
          renderFps: measuredRenderFps,
        };
        setPerformanceMetrics(performanceMetricsRef.current);
        lastRenderCount = counters.render;
        lastTrackingCount = counters.tracking;
        metricsStart = time;
      }
      animationRef.current = requestAnimationFrame(draw);
    };
    animationRef.current = requestAnimationFrame(draw);
  };

  const start = async () => {
    const startId = ++startIdRef.current;
    modeSoundsRef.current.setMuted(useAirModeStore.getState().muted);
    void modeSoundsRef.current.unlock().catch(() => undefined);
    setCameraMessage("");
    setTrackingStatus("Requesting camera access…");
    try {
      const stream = await openCamera(selectedDevice || undefined);
      if (startId !== startIdRef.current) {
        releaseCamera(stream);
        return;
      }
      streamRef.current = stream;
      if (!videoRef.current) {
        releaseCamera(stream);
        return;
      }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      if (startId !== startIdRef.current) {
        releaseCamera(stream);
        return;
      }
      setRunning(true);
      const listed = await listCameras();
      if (startId !== startIdRef.current) {
        releaseCamera(stream);
        return;
      }
      setDevices(listed);
      const activeId = stream.getVideoTracks()[0]?.getSettings().deviceId;
      if (activeId) setSelectedDevice(activeId);

      const actualMode = await initializeHandTracking(trackingMode);
      if (startId !== startIdRef.current || streamRef.current !== stream) {
        controllerRef.current?.close();
        controllerRef.current = null;
        releaseCamera(stream);
        return;
      }
      if (!actualMode) throw new Error("Hand tracking setup was interrupted.");
      startLoop();
    } catch (error) {
      const friendly = explainCameraError(error);
      stop();
      setCameraMessage(`${friendly.title}: ${friendly.detail}`);
      setTrackingStatus("Camera or tracking could not start.");
    }
  };

  const switchCamera = async (deviceId: string) => {
    setSelectedDevice(deviceId);
    if (!running) return;
    try {
      const nextStream = await openCamera(deviceId);
      const previousStream = streamRef.current;
      streamRef.current = nextStream;
      if (videoRef.current) {
        videoRef.current.srcObject = nextStream;
        await videoRef.current.play();
      }
      releaseCamera(previousStream);
    } catch (error) {
      const friendly = explainCameraError(error);
      setCameraMessage(`${friendly.title}: ${friendly.detail}`);
    }
  };

  const selectTrackingMode = async (mode: TrackingMode) => {
    setTrackingModeState(mode);
    try { window.localStorage.setItem(TRACKING_MODE_STORAGE_KEY, mode); } catch { /* Browser storage can be unavailable. */ }
    if (running) {
      try {
        await initializeHandTracking(mode);
      } catch (error) {
        setTrackingStatus(`Could not start ${mode}: ${error instanceof Error ? error.message : "tracking setup failed"}`);
      }
    }
  };

  const runBenchmark = async () => {
    if (!running || benchmarkRunning || !videoRef.current) return;
    const runId = ++benchmarkRunIdRef.current;
    setBenchmarkRunning(true);
    setBenchmarkStatus("Preparing benchmark…");
    setBenchmarkResults([]);
    const results: TrackingBenchmarkResult[] = [];
    try {
      for (const mode of TRACKING_MODES) {
        if (runId !== benchmarkRunIdRef.current) return;
        const actualMode = await initializeHandTracking(mode);
        if (!actualMode || runId !== benchmarkRunIdRef.current) return;
        await pause(1500);
        const samples: PerformanceSample[] = [];
        const sampleCount = Math.ceil(BENCHMARK_MODE_MS / 1000);
        for (let second = 0; second < sampleCount; second += 1) {
          if (runId !== benchmarkRunIdRef.current) return;
          setBenchmarkStatus(`${mode}: ${second + 1}/${sampleCount} seconds`);
          await pause(1000);
          samples.push({ ...performanceMetricsRef.current });
        }
        results.push(summarizeBenchmark(mode, controllerRef.current?.currentMode ?? "unavailable", samples));
        setBenchmarkResults([...results]);
      }
      const best = chooseBestTrackingMode(results);
      if (!best) {
        setBenchmarkStatus("No tracking mode completed; check the camera and worker status.");
        return;
      }
      const chosenMode = best.delegate === "unavailable" ? best.mode : best.delegate;
      setTrackingModeState(chosenMode);
      try { window.localStorage.setItem(TRACKING_MODE_STORAGE_KEY, chosenMode); } catch { /* Browser storage can be unavailable. */ }
      await initializeHandTracking(chosenMode);
      setBenchmarkStatus(`Best measured: ${chosenMode} (${best.trackingFps.toFixed(1)} tracking FPS, ${best.renderFps.toFixed(1)} render FPS).`);
    } catch (error) {
      setBenchmarkStatus(`Benchmark stopped: ${error instanceof Error ? error.message : "tracking setup failed"}`);
    } finally {
      if (runId === benchmarkRunIdRef.current) setBenchmarkRunning(false);
    }
  };

  const copyBenchmarkResults = async () => {
    try {
      await navigator.clipboard.writeText(formatBenchmarkTable(benchmarkResults));
      setBenchmarkStatus("Benchmark table copied.");
    } catch {
      setBenchmarkStatus("Clipboard access unavailable; select and copy the table.");
    }
  };

  const startGestureCalibration = () => {
    if (!running) return;
    gestureCalibrationRef.current.start(performance.now());
    setCalibrationRemainingMs(30_000);
    setCalibrationStatus("Calibration is running.");
  };

  const updateFaceInferenceMs = useCallback((milliseconds: number) => {
    performanceMetricsRef.current = { ...performanceMetricsRef.current, faceInferenceMs: milliseconds };
  }, []);

  const copyReport = async () => {
    const browser = navigator.userAgent;
    const camera = devices.find((device) => device.deviceId === selectedDevice)?.label ?? "Default camera";
    const report = [
      "Phase: 11",
      `Render FPS / tracking FPS: ${renderFps} / ${trackingFps}`,
      `Detected sign / wake state: ${holdStatus?.name ?? "none"} / ${awake ? "awake" : "sleeping"}`,
      `Calibration: ${gestureCalibrationProfile ? `${gestureCalibrationProfile.handSamples} hand samples, ${gestureCalibrationProfile.pinchSamples} pinch samples` : calibrationStatus}`,
      `Camera FPS / capture ms / hand inference ms / face inference ms / draw ms: ${performanceMetrics.cameraFps} / ${performanceMetrics.frameCaptureMs.toFixed(1)} / ${performanceMetrics.handInferenceMs.toFixed(1)} / ${performanceMetrics.faceInferenceMs.toFixed(1)} / ${performanceMetrics.drawMs.toFixed(1)}`,
      `Tracking mode / delegate: ${trackingMode} / ${delegate ?? "not started"}`,
      `Browser and camera: ${browser} / ${camera}`,
      "Light (bright / dim): Not recorded",
      `Checklist passed: Camera ${running ? "started" : "off"}; mode ${selectedMode}, ${awake ? "awake" : "sleeping"}; quality ${qualityMode} (${effectiveQuality}); clip ${clipRecording ? "recording" : clipStatus || "idle"}; ${handCount} hand(s) currently tracked; active signs: ${activeGestures || "none"}; ${trackingStatus}`,
      "Failed (what I did, what happened):",
      "Screenshot or clip:",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(report);
      setCopyStatus("Report copied.");
    } catch {
      setCopyStatus("Clipboard access unavailable. Use a secure browser context and try again.");
    }
  };

  const applyInkSettings = (settings: InkSettings) => {
    drawingEngineRef.current.setSettings(settings);
    setInkColor(settings.color);
    setInkThickness(settings.thickness);
    setInkGlow(settings.glow);
  };

  const selectMode = (mode: AirMode) => {
    const state = useAirModeStore.getState();
    if (state.selectedMode === mode) return;
    state.selectMode(mode);
    drawingEngineRef.current.endStroke();
    ninjaEffectRef.current.reset();
    sorcererEffectRef.current.reset();
    stormEffectRef.current.reset();
    stageRef.current?.style.setProperty("--storm-shake-x", "0px");
    stageRef.current?.style.setProperty("--storm-shake-y", "0px");
    modeSoundsRef.current.play("switch");
  };

  const setMuted = (value: boolean) => {
    useAirModeStore.getState().setMuted(value);
    modeSoundsRef.current.setMuted(value);
    if (!value) void modeSoundsRef.current.unlock().catch(() => undefined);
  };

  const changeQuality = (mode: QualityMode) => {
    const effective = qualityControllerRef.current.setMode(mode);
    setQualityModeState(mode);
    setEffectiveQuality(effective);
    ninjaEffectRef.current.setParticleLimit(qualityControllerRef.current.particleLimit);
  };

  const startClipRecording = () => {
    const canvas = recordingCanvasRef.current;
    if (!running || !canvas) {
      setClipStatus("Start the camera before recording a clip.");
      return;
    }
    if (!canvas.getContext("2d")) {
      setClipStatus("The stage capture canvas is unavailable in this browser.");
      return;
    }
    try {
      clipRecorderRef.current?.start(canvas);
    } catch (error) {
      setClipStatus(error instanceof Error ? error.message : "Could not start clip recording.");
    }
  };

  const undoInk = () => {
    drawingEngineRef.current.undo();
    setCanUndoInk(drawingEngineRef.current.canUndo);
    setCanRedoInk(drawingEngineRef.current.canRedo);
  };

  const redoInk = () => {
    drawingEngineRef.current.redo();
    setCanUndoInk(drawingEngineRef.current.canUndo);
    setCanRedoInk(drawingEngineRef.current.canRedo);
  };

  const clearInk = () => {
    drawingEngineRef.current.clear();
    setCanUndoInk(false);
    setCanRedoInk(false);
    setPenDown(false);
  };

  const saveInk = async () => {
    const canvas = inkCanvasRef.current;
    if (!canvas) {
      setSaveStatus("The ink canvas is not ready yet.");
      return;
    }
    const video = videoRef.current;
    const saveWithCamera = includeCamera && Boolean(video && video.videoWidth > 0 && video.videoHeight > 0);
    try {
      await downloadDrawingPng(canvas, video, saveWithCamera);
      setSaveStatus(saveWithCamera ? "PNG saved with camera." : "Transparent PNG saved without camera.");
    } catch (error) {
      setSaveStatus(error instanceof Error ? error.message : "Could not save the PNG.");
    }
  };

  const startSampleRecording = (name: GestureName) => {
    if (!running) {
      setSampleStatus("Start the camera before recording a sample.");
      return;
    }
    sampleRecorderRef.current.start(name, performance.now());
    setSampleRecording(true);
    setSampleFrameCount(0);
    setSampleStatus(`Recording ${name.replaceAll("-", " ")}…`);
  };

  const finishSampleRecording = () => {
    sampleRecorderRef.current.finish();
    setSampleRecording(false);
    setSampleFrameCount(0);
    setSavedSampleCount(sampleRecorderRef.current.savedCount);
    setSampleStatus(sampleRecorderRef.current.status);
  };

  const downloadSamples = () => {
    const blob = new Blob([sampleRecorderRef.current.exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "air-magic-gesture-samples.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section ref={stageRef} className={`stage${running ? " stage--live" : ""}`} aria-label="Air Magic camera stage">
      <video className="stage__video" ref={videoRef} playsInline muted aria-label="Mirrored camera preview" />
      <canvas className="stage__canvas" ref={canvasRef} aria-hidden="true" />
      <canvas className="ninja-canvas" ref={ninjaCanvasRef} aria-hidden="true" />
      <canvas className="sorcerer-canvas" ref={sorcererCanvasRef} aria-hidden="true" />
      <canvas className="storm-canvas" ref={stormCanvasRef} aria-hidden="true" />
      <canvas className="ink-canvas" ref={inkCanvasRef} aria-label="Air writing canvas" />
      <canvas className="face-canvas" ref={faceCanvasRef} aria-hidden="true" />
      <canvas className="recording-canvas" ref={recordingCanvasRef} aria-hidden="true" />
      <div className="stage__controls">
        <div className="stage__camera-row">
          <label className="sr-only" htmlFor="camera-select">Camera</label>
          <select id="camera-select" value={selectedDevice} onChange={(event) => void switchCamera(event.target.value)} disabled={devices.length === 0}>
            {devices.length === 0 ? <option value="">Camera picker</option> : devices.map((device) => <option key={device.deviceId} value={device.deviceId}>{device.label}</option>)}
          </select>
          {running && <button className="camera-button" type="button" onClick={stop}>Stop camera</button>}
        </div>
        {cameraMessage && <p className="camera-error" role="alert">{cameraMessage}</p>}
      </div>
      <ModeSelector
        selectedMode={selectedMode}
        muted={muted}
        visualStatus={ninjaStatus}
        onSelectMode={selectMode}
        onMuteChange={setMuted}
      />
      <EasyControlPanel
        cameraRunning={running}
        handDetected={handCount > 0}
        awake={awake}
        hold={holdStatus}
        calibrationRemainingMs={calibrationRemainingMs}
        calibrationStatus={calibrationStatus}
        calibrationProfile={gestureCalibrationProfile}
        onStartCamera={() => void start()}
        onStartCalibration={startGestureCalibration}
      />
      <details className="stage-tools-menu">
        <summary className="stage-tools-menu__button">Tools</summary>
        <div className="stage-tools-menu__panel">
          <details className="stage-tools-menu__group">
            <summary>Performance and tracking</summary>
            <PerformancePanel
              cameraRunning={running}
              selectedMode={trackingMode}
              delegate={delegate}
              metrics={performanceMetrics}
              benchmarkStatus={benchmarkStatus}
              benchmarkRunning={benchmarkRunning}
              results={benchmarkResults}
              onSelectMode={(mode) => void selectTrackingMode(mode)}
              onBenchmark={() => void runBenchmark()}
              onCopyResults={() => void copyBenchmarkResults()}
            />
          </details>
          <details className="stage-tools-menu__group">
            <summary>Face and eye tracking</summary>
            <FaceLayer videoRef={videoRef} canvasRef={faceCanvasRef} running={running} onInferenceMs={updateFaceInferenceMs} />
          </details>
          <details className="stage-tools-menu__group">
            <summary>Recording and quality</summary>
            <RecordingControls
              cameraRunning={running}
              recording={clipRecording}
              status={clipStatus}
              quality={qualityMode}
              effectiveQuality={effectiveQuality}
              onStartRecording={startClipRecording}
              onStopRecording={() => clipRecorderRef.current?.stop()}
              onQualityChange={changeQuality}
            />
          </details>
          <details className="stage-tools-menu__group">
            <summary>Writing tools</summary>
            <Toolbar
              color={inkColor}
              thickness={inkThickness}
              glow={inkGlow}
              includeCamera={includeCamera}
              canUndo={canUndoInk}
              canRedo={canRedoInk}
              penDown={penDown}
              saveStatus={saveStatus}
              onColorChange={(color) => applyInkSettings({ color, thickness: inkThickness, glow: inkGlow })}
              onThicknessChange={(thickness) => applyInkSettings({ color: inkColor, thickness, glow: inkGlow })}
              onGlowChange={(glow) => applyInkSettings({ color: inkColor, thickness: inkThickness, glow })}
              onIncludeCameraChange={setIncludeCamera}
              onUndo={undoInk}
              onRedo={redoInk}
              onClear={clearInk}
              onSave={() => void saveInk()}
            />
          </details>
          <details className="stage-tools-menu__group">
            <summary>Gesture samples</summary>
            <GestureRecorder
              recording={sampleRecording}
              frameCount={sampleFrameCount}
              savedCount={savedSampleCount}
              status={sampleStatus}
              activeGestures={activeGestures}
              cameraRunning={running}
              onStart={startSampleRecording}
              onFinish={finishSampleRecording}
              onDownload={downloadSamples}
            />
          </details>
        </div>
      </details>
      <Hud
        renderFps={renderFps}
        trackingFps={trackingFps}
        handCount={handCount}
        trackingStatus={trackingStatus}
        onCopyReport={() => void copyReport()}
        copyStatus={copyStatus}
      />
      <span className="stage__privacy">Camera and tracking stay on this device. Clips save locally when you record.</span>
    </section>
  );
}
