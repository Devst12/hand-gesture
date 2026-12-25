# Phase 10 — Speed

## Built

- Added live diagnostics for camera FPS, frame capture time, hand inference time, face inference time, draw time, tracking FPS, render FPS, and the active delegate.
- Added selectable worker GPU, worker CPU, main thread GPU, and main thread CPU tracking modes. The selected mode persists in browser storage.
- Added a 30 second per mode benchmark. It reports averages and selects the fastest completed mode while preferring results that keep render FPS at or above 45.
- Removed the fixed 30 ms tracking delay. The animation loop now requests a frame whenever the controller is available, and the controller prevents overlapping inference.
- Added short fingertip prediction between tracking results and moved hand driven effect updates onto the render loop.
- Kept face tracking off by default and added face inference timing when enabled. Only the active effect renderer and selected effect update run each frame.

## Files changed

- `src/components/Stage.tsx`
- `src/components/PerformancePanel.tsx`
- `src/components/FaceLayer.tsx`
- `src/app/globals.css`
- `src/engine/tracking/protocol.ts`
- `src/engine/tracking/hand-landmarker.ts`
- `src/engine/tracking/tracking.worker.ts`
- `src/engine/tracking/hand-predictor.ts`
- `src/engine/tracking/benchmark.ts`
- `src/engine/face/face-protocol.ts`
- `src/engine/face/face.worker.ts`
- `tests/hand-predictor.test.ts`
- `tests/tracking-benchmark.test.ts`
- `tests/stage.test.tsx`

## Checks

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm test` — passed, 47 tests
- `npm run build` — passed

## Not verified here

- Real camera FPS and per mode benchmark values; this needs the test laptop and camera.
- Whether any option reaches 25 tracking FPS on the test laptop.
- Ten minute memory stability and Chrome/Edge device behavior.

## Manual test checklist

1. Start the app in Chrome with the camera and open **Tools → Performance and tracking**.
2. Confirm the camera FPS, capture, hand inference, draw, tracking, render, and delegate fields update. Turn on face tracking and confirm face inference time appears.
3. Try each of the four tracking modes and verify the status and delegate reflect the selected path or its fallback.
4. Run the four mode benchmark (about 2 minutes). Confirm all four rows appear, copy the table, and restart the page to check the chosen mode was remembered.
5. With one hand, move a fingertip quickly and check that the skeleton and selected effect move smoothly. Confirm inactive effect modes do not visibly render.
6. Leave the camera running for 10 minutes and note render/tracking FPS, memory behavior, browser, and camera.

## Test report

```yaml
Phase: 10
Render FPS / tracking FPS: Not measured on the test laptop
Browser and camera: Not measured
Benchmark: Not run on a live camera
Checklist passed: Automated checks only
Failed (what I did, what happened): Live camera performance is still unverified
Screenshot or clip:
```
