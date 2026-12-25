# Phase 9 - Verify face and eye tracking

## Built

- Placed the supplied face signal parser, worker protocol, worker, FaceLayer, and face signal tests in their project folders.
- Added the official MediaPipe Face Landmarker model at `public/mediapipe/face_landmarker.task` (3,758,596 bytes).
- Added an off-by-default face and eye tracking toggle inside the collapsed Tools menu. Face inference runs in its own module worker at a maximum of 10 frame requests per second.
- The worker tries GPU and falls back to CPU. Startup now reports missing model, worker errors, and a 15-second startup timeout; transferred image bitmaps are closed by the worker.
- Added eye outlines and iris glow, plus live labels for gaze direction, wink, blink/eyes closed, and mouth open.
- Set the One Euro filter default beta to 8 and keyed hand filters by `Left`/`Right` labels so worker result ordering changes do not swap filter histories.
- Copied the supplied next-phase guide to the project root as `NEXT-PHASES.md`.

## Files changed

- `NEXT-PHASES.md`
- `src/engine/face/face-signals.ts`
- `src/engine/face/face-protocol.ts`
- `src/engine/face/face.worker.ts`
- `src/components/FaceLayer.tsx`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `src/engine/tracking/one-euro-filter.ts`
- `src/engine/tracking/smoother.ts`
- `public/mediapipe/face_landmarker.task`
- `tests/face-signals.test.ts`
- `tests/hand-smoother.test.ts`
- `tests/one-euro-filter.test.ts`
- `tests/stage.test.tsx`
- `reports/phase-9.md`

## Checks

- `npm run lint` - passed
- `npm run typecheck` - passed
- `npm test` - passed, 11 files and 42 tests
- `npm run build` - passed

## Could not verify here

- Face startup and live gaze/wink accuracy on the user's webcam.
- The Phase 9 8-of-10 gesture accuracy target and 45+ render FPS with face tracking enabled.
- Chrome/Edge worker GPU and CPU behavior on the test laptop.

## Manual test checklist

1. Start the camera. Confirm face tracking is off and hand tracking works as before.
2. Open Tools → Face and eye tracking, enable it, and confirm the worker reports ready.
3. Look left, right, up, down, and center 10 times each; note correct readings.
4. Wink left and right 10 times each, then blink normally; confirm blinks do not count as winks.
5. Open your mouth and close it; confirm the live label changes.
6. Compare render/tracking FPS with face tracking off and on. Check whether render FPS stays at or above 45.
7. Disable face tracking and confirm the eye overlay clears. Stop and restart the camera; confirm face tracking remains opt-in.
8. Send the phase report values: face off/on FPS, tracking status, passed checks, and failures.
