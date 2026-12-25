# Phase 2 — Hand signs

## Built

- Added open palm, fist, pinch, point, two fingers, horns, two palms together, and index-finger circle recognition.
- Sign geometry uses palm-relative distances, 150 ms hold activation, off-grace, and distinct on/off thresholds for finger extension, pinch, and palm proximity.
- Added a live Gesture Lab panel. Choose a label, record a two-second landmark sample, and export saved samples as JSON. Landmark frames remain in a plain recorder class; React only receives status and counts at the HUD update interval.
- Added saved synthetic landmark fixtures and unit tests for each pose, hold timing, hysteresis, two-hand proximity, circle traces, and sample export.

## Files created or changed

- `src/engine/gestures/types.ts`
- `src/engine/gestures/geometry.ts`
- `src/engine/gestures/circle-detector.ts`
- `src/engine/gestures/gesture-recognizer.ts`
- `src/engine/gestures/sample-recorder.ts`
- `src/components/GestureRecorder.tsx`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `tests/fixtures/hand-samples.ts`
- `tests/gesture-recognizer.test.ts`
- `reports/phase-1.md`
- `reports/phase-2.md`

## Command results

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — passed (14 tests).
- `npm run build` — passed; `/` is statically prerendered.

## Could not verify

- Live sign accuracy (9 of 10) and one-minute false-trigger rate still need a bright-light camera test.
- The available Phase 1 screenshot showed tracking at 6 FPS, below the 25 FPS target; gesture responsiveness may vary with the test laptop.
- Two-palms-together uses proximity between the two palm centers; palm orientation is not checked.

## Manual test checklist

- [ ] Start the camera in bright light and hold an open palm for about 150 ms; confirm “open palm”.
- [ ] Repeat for fist, pinch, point, two fingers, and horns.
- [ ] Hold both palms close together and confirm “two palms together”.
- [ ] Point with one index finger and draw a clear circle; confirm one circle event.
- [ ] Repeat each sign 10 times and note successful detections.
- [ ] Move normally for one minute and note any false triggers.
- [ ] In Gesture Lab, choose a sign and record a two-second sample; export JSON and confirm it contains labeled frames and 21 landmarks per detected hand.

## Test report

```yaml
Phase: 2
Render FPS / tracking FPS: Not measured during live Phase 2 testing; latest Phase 1 screenshot showed 48 / 6.
Browser and camera: Chrome 159 / Integrated Camera (5986:212b), based on the user's Phase 1 screenshot.
Light (bright / dim): Not recorded.
Checklist passed: Lint, typecheck, 14 tests, production build.
Failed (what I did, what happened): Live gesture accuracy and false-trigger criteria not yet tested.
Screenshot or clip: Phase 1 screenshot available in the conversation; no Phase 2 clip.
```

## User-provided sample

The user supplied a JSON export labeled `fist`. It contains initial frames with no detected hands and later frames with a labeled hand and 21 landmarks, confirming that the recorder export format is usable. The empty startup frames remain part of a sample by design.
