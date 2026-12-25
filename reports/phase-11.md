# Phase 11 — Easy control

## Built

- Replaced the empty start message with a three step guide: allow the camera, show one hand, and hold thumbs-up to wake.
- Added a large Awake/Sleeping indicator, a hold-progress ring, and a live detected-sign label.
- Added a 30 second calibration flow that records palm size and pinch distance. The profile is saved locally and used by gesture recognition.
- Corrected gesture distance calculations for the camera aspect ratio, including pose checks, two-hand spacing, thumbs-up, and circle traces.

## Files changed

- `src/components/EasyControlPanel.tsx`
- `src/components/Stage.tsx`
- `src/components/ModeSelector.tsx`
- `src/app/globals.css`
- `src/engine/gestures/calibration.ts`
- `src/engine/gestures/geometry.ts`
- `src/engine/gestures/gesture-recognizer.ts`
- `src/engine/gestures/types.ts`
- `src/engine/gestures/thumbs-up.ts`
- `src/engine/gestures/circle-detector.ts`
- `tests/calibration.test.ts`
- `tests/gesture-recognizer.test.ts`
- `tests/stage.test.tsx`

## Checks

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm test` — passed, 52 tests
- `npm run build` — passed

## Not verified here

- Camera permission and the three steps on a real device.
- Whether a new person can write and trigger an effect within one minute.
- Calibration quality across different hand sizes, distances, and camera aspect ratios.

## Manual test checklist

1. Open the app with the camera off. Confirm the three steps and start button are easy to see.
2. Start the camera and allow permission. Confirm the guide marks camera access and recognizes a visible hand.
3. Hold thumbs-up. Check the progress ring fills, the status changes from Sleeping to Awake, and releasing the sign does not immediately toggle it back.
4. Try open palm, fist, pinch, point, two fingers, and horns. Confirm the live label follows the sign and the ring advances while holding it.
5. Run calibration for 30 seconds. Show an open palm, then repeatedly pinch and release. Confirm it reports sample counts and remains saved after reloading.
6. Try gestures with the hand near the center and edges of the camera view. Note any aspect-ratio-related misses or false detections.

## Test report

```yaml
Phase: 11
Render FPS / tracking FPS: Not measured on the test device
Browser and camera: Not measured
Light (bright / dim): Not recorded
Checklist passed: Automated checks only
Failed (what I did, what happened): Real camera behavior and the one-minute usability target remain unverified
Screenshot or clip:
```
