# Phase 1 — Camera and tracking

## Built

- Added camera permission handling, device selection, readable camera errors, and track cleanup.
- Added local MediaPipe Tasks Vision 1.5.0 runtime files and the Hand Landmarker model under `public/mediapipe/`.
- Added two-hand tracking with GPU creation first and CPU fallback. Tracking tries a module worker first and falls back to the main thread if worker setup or frame transfer fails.
- Added independent One Euro filters for each landmark coordinate and mirrored skeleton rendering.
- Added separate render and tracking FPS readouts, current hand count, tracker status, and a clipboard test-report button.
- Added safeguards to stop pending camera startup and release the stream/tracker on stop or unmount.

## Files created or changed

- `package.json`, `package-lock.json`
- `eslint.config.mjs`, `vitest.config.ts`
- `src/app/globals.css`
- `src/components/Stage.tsx`, `src/components/Hud.tsx`
- `src/engine/camera/devices.ts`, `src/engine/camera/stream.ts`
- `src/engine/tracking/hand-landmarker.ts`
- `src/engine/tracking/one-euro-filter.ts`
- `src/engine/tracking/protocol.ts`
- `src/engine/tracking/smoother.ts`
- `src/engine/tracking/tracking.worker.ts`
- `tests/stage.test.tsx`, `tests/one-euro-filter.test.ts`
- `public/mediapipe/hand_landmarker.task`
- `public/mediapipe/wasm/vision_wasm_internal.js`
- `public/mediapipe/wasm/vision_wasm_internal.wasm`
- `public/mediapipe/wasm/vision_wasm_module_internal.js`
- `public/mediapipe/wasm/vision_wasm_module_internal.wasm`
- `reports/phase-1.md`

## Command results

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — passed (3 tests).
- `npm run build` — passed; `/` is statically prerendered.
- Production-server check — page, local model, and local WASM JavaScript each returned HTTP 200.

## Could not verify

- Camera tracking could not be exercised in this environment, so one-hand/two-hand detection, still-hand jitter, and fast-motion following need your manual check.
- The worker attempt and main-thread fallback were compiled but not observed with a real camera in a browser.
- Render/tracking targets and 10-minute memory stability were not measured.
- The smoothing filter was implemented from the standard One Euro approach because no prototype `index.html` was present in the workspace to port from.
- `npm install` continues to report 3 audit findings (1 moderate, 2 critical). No forced upgrades were applied.

## First manual test result

- Browser: Chrome 159 on Windows 10; Integrated Camera (5986:212b).
- Reported render FPS / tracking FPS: 56 / 14.
- The user confirmed a hand was visible, but the app reported 0 hands while the worker GPU backend was ready.
- This misses the tracking rate target and hand detection checklist. Camera capture was reduced from an HD preference to a 640×480 maximum at 30 FPS to reduce inference work. Hand detection still needs a retest after this adjustment.
- After that adjustment, the user shared a screenshot with one visible hand tracked at 48 render FPS / 6 tracking FPS and said it appeared to work properly. The user accepted Phase 1 and requested Phase 2; the tracking FPS target remains missed.

## Manual test checklist

- [ ] Open the app in Chrome or Edge over localhost or HTTPS and start the camera.
- [ ] Confirm the mirrored preview and skeleton appear for one hand, then two hands.
- [ ] Move a hand quickly and confirm the skeleton follows without visible lag.
- [ ] Hold a hand still and check for visible landmark shake.
- [ ] Check render FPS and tracking FPS separately; note browser and camera.
- [ ] Use the camera picker if more than one camera is available.
- [ ] Copy the test report and confirm it contains the current FPS, browser, and camera.
- [ ] Stop the camera and confirm the preview and tracking stop; start it again.
- [ ] Leave the app running for 10 minutes and watch for memory or performance growth.

## Test report

```yaml
Phase: 1
Render FPS / tracking FPS: Initial run 56 / 14 with 0 hands; screenshot after adjustment showed 48 / 6 with 1 hand.
Browser and camera: Chrome 159 / Integrated Camera (5986:212b).
Light (bright / dim): Not recorded.
Checklist passed: Lint, typecheck, 3 Vitest tests, production build, local page/model/WASM HTTP checks.
Failed (what I did, what happened): Initial report showed 0 hands at 14 FPS. Later screenshot showed 1 hand at 6 FPS; the user accepted Phase 1, but the 25 FPS tracking target remains missed.
Screenshot or clip: User provided a screenshot showing one tracked hand.
```
