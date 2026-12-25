# Phase 8 - Polish and release

## Built

- Added Auto, High, Balanced, and Low quality choices. Auto lowers Ninja particle counts after sustained render FPS below 48 and raises quality after sustained FPS at or above 58.
- Added a local WebM clip recorder using `MediaRecorder`. It records the stage composition: mirrored camera, tracked skeleton, ink, and the selected visual effect. The clip downloads when recording stops.
- Updated the start screen and privacy note. The camera picker was already present and remains available.
- Added `DEPLOYMENT.md` with HTTPS deployment steps for Vercel. No Vercel project is linked in this workspace, so no public deployment was made.

## Files changed

- `src/engine/quality/quality-controller.ts`
- `src/engine/recording/clip-recorder.ts`
- `src/engine/effects/ninja/ninja-mode.ts`
- `src/components/RecordingControls.tsx`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `tests/quality-controller.test.ts`
- `DEPLOYMENT.md`
- `reports/phase-8.md`

## Checks

- `npm run lint` - passed
- `npm run typecheck` - passed
- `npm test` - passed, 9 files and 35 tests
- `npm run build` - passed

## Could not verify here

- A 10-minute camera run, memory stability, and render/tracking FPS on the test laptop.
- Actual camera, gesture, and recording behavior in Chrome and Edge.
- HTTPS production deployment, because no hosting project is linked in this workspace.

## Manual test checklist

1. Start the camera and confirm the start prompt goes away. Change the selected camera and confirm the preview switches.
2. Choose Auto quality, run Ninja effects, and watch render FPS. Confirm particle count drops if FPS remains below 48 and can recover after FPS remains at or above 58.
3. Try High, Balanced, and Low and confirm the selected quality stays fixed.
4. Start recording, draw and trigger a visual effect, then stop and save. Play the downloaded WebM and confirm it contains the camera image, ink, and active effect.
5. Confirm camera video and tracking stay in the browser; recording only creates a local file after you choose Record.
6. Run for 10 minutes and report whether FPS stays stable or memory use grows.
7. Open the deployed HTTPS URL in Chrome and Edge and check camera permission, tracking, effects, and recording.
8. Send the browser/camera, light, render/tracking FPS, passed/failed checklist, and a clip or screenshot.
