# Phase 6 - Storm mode

## Built

- Added Storm as the fourth selectable mode. As with the other modes, its effects run only when Storm is selected and awake.
- A held fist charges a green lightning field around the palm, with charge strength based on hold duration.
- The horns sign places a rotating green hex seal on the palm.
- Two tracked hands create a flickering lightning arc between their palm centers.
- Added a small screen shake while Storm effects are active.
- Added custom Three.js shaders with bloom. The Storm renderer is disposed on unmount, and the active mode's renderer is the only visual renderer drawn each frame.

## Files changed

- `src/engine/effects/storm/storm-mode.ts`
- `src/engine/effects/storm/storm-renderer.ts`
- `src/engine/modes/mode-store.ts`
- `src/components/ModeSelector.tsx`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `tests/storm-mode.test.ts`
- `reports/phase-6.md`

## Checks

- `npm run lint` - passed
- `npm run typecheck` - passed
- `npm test` - passed, 8 files and 32 tests
- `npm run build` - passed

## Could not verify here

- Live hand gesture accuracy and effect tracking on the user's webcam.
- Render and tracking FPS on the test laptop.
- The visual effect and WebGL appearance in Chrome and Edge.

## Manual test checklist

1. Start the camera, choose Storm, then hold a thumbs-up for about one second to wake it.
2. Hold a fist in view. Confirm the green lightning field charges around the palm and changes with hold duration.
3. Show the horns sign. Confirm the green hex seal follows the palm and hand tilt.
4. Show both hands. Confirm a green lightning arc connects their palms.
5. Confirm the screen shake is subtle and happens only while Storm effects are active.
6. Switch to Writing, Ninja, or Sorcerer and confirm Storm effects stop. Switch back and confirm other mode effects do not appear.
7. Sleep Storm with a separate thumbs-up hold, then stop the camera. Confirm the effect clears.
8. Copy the test report and send it with render/tracking FPS, browser/camera, and any failed steps.
