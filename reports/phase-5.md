# Phase 5 - Sorcerer mode

## Built

- Added Sorcerer as a selectable mode in the existing one-mode-at-a-time selector.
- Two fingers held creates a gold rotating rune circle positioned and oriented from the smoothed palm landmarks.
- Two open palms held together create a large shield centered between the hands.
- Drawing a circle with the index finger opens a cyan portal with animated sparks for a short duration.
- Sorcerer gestures are routed only while Sorcerer is selected and awake. Switching modes or sleeping clears its active effects.
- Added an independent WebGL renderer with custom shaders and bloom. Only the selected visual effect renderer draws each frame, and GPU resources are disposed on unmount.

## Files changed

- `src/engine/effects/sorcerer/sorcerer-mode.ts`
- `src/engine/effects/sorcerer/sorcerer-renderer.ts`
- `src/engine/modes/mode-store.ts`
- `src/components/ModeSelector.tsx`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `tests/sorcerer-mode.test.ts`
- `reports/phase-5.md`

## Checks

- `npm run lint` - passed
- `npm run typecheck` - passed
- `npm test` - passed, 7 files and 28 tests
- `npm run build` - passed

## Could not verify here

- Live camera gesture accuracy, stability while the hand tilts, and whether the rune, shield, and portal visually follow at the expected size.
- Render and tracking FPS on the test laptop, especially while the Sorcerer renderer is active.
- Browser-specific WebGL appearance on Chrome and Edge.

## Manual test checklist

1. Start the camera, select Sorcerer, and hold a thumbs-up for about one second to wake it.
2. Hold two fingers up in view. Confirm a gold rune circle stays centered on the palm and rotates with the hand tilt.
3. Bring both open palms together and hold. Confirm a large gold shield appears between them; separate the hands and confirm it disappears.
4. Trace a full circle with the index finger. Confirm a cyan portal with sparks appears near the hand and fades out.
5. Select Writing or Ninja and confirm Sorcerer effects stop responding. Select Sorcerer again and confirm only Sorcerer responds.
6. Sleep Sorcerer with a separate thumbs-up hold, then stop the camera. Confirm effects clear cleanly.
7. Copy the test report and send it with render/tracking FPS, browser/camera, and any failed steps.
