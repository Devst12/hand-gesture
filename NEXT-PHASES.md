# Air Magic - Next Phases (for Codex)

Follow AGENTS.MD: one phase per run, then stop for my test.

## Where the project is
- Phases 0-8 have code and pass lint, typecheck, tests and build.
- Camera behaviour is mostly untested. Last reading: 48 render FPS / 6 tracking FPS.
- Phase 9 (face and eyes) code is supplied separately. It is untested on a real face.
- The app starts asleep; thumbs-up wakes it.

## Phase 9 - Verify face and eye tracking
Tasks
1. Confirm these exist: `src/engine/face/` (3 files), `src/components/FaceLayer.tsx`, `tests/face-signals.test.ts`. Build them if missing.
2. Confirm `public/mediapipe/face_landmarker.task` exists.
3. Run all checks; fix startup errors in the face worker.
4. Confirm the smoothing fix: One Euro `beta` is 8, hand filters are keyed by left/right label.

Spec: own worker, off by default, 10 updates a second, eye outlines, iris glow, gaze (left/right/up/down/center), wink, blink, mouth open.

Pass: gaze and wink right 8 of 10 times; render FPS stays 45+ with face tracking on.

## Phase 10 - Speed (most important)
Tasks
1. Debug panel: camera FPS, frame capture ms, hand inference ms, face inference ms, draw ms, tracking FPS, delegate.
2. Switch to compare worker GPU, worker CPU, main thread GPU and main thread CPU.
3. 30-second benchmark button that runs each option and copies a result table.
4. Make the best option the default and remember it.
5. Send the next frame as soon as the last result returns (no fixed 30 ms wait).
6. Run only the selected effect renderer; idle renderers do no work.
7. Predict fingertip position between tracking results so effects move smoothly.

Pass: 25+ tracking FPS with one hand, or a report naming the slowest step with numbers.

## Phase 11 - Easy control
Tasks
1. Start screen with 3 steps: allow camera, show hand, thumbs-up.
2. Large Awake / Sleeping indicator and a hold-progress ring for signs.
3. Live label showing the detected sign.
4. 30-second calibration for hand size and pinch distance.
5. Correct gesture distances for the camera aspect ratio.

Pass: a new person writes a word and triggers one effect within 1 minute, without help.

## Phase 12 - Eye and face powers
Tasks
1. Gaze beam from the irises.
2. Open mouth charges the current effect.
3. Long left wink switches mode (held 500 ms, so normal blinks do nothing).
4. One combined move: two-finger sign plus eyes closed for 1 second.
5. All effects original.

Pass: no accidental triggers in 2 minutes of talking and blinking.

## Phase 13 - Release
Tasks: deploy to HTTPS, test Chrome and Edge, 10-minute stability run, record a 30-second demo clip.
Pass: stable FPS and memory; camera works on the live URL.

## Codex prompt (change the number each time)
    Read AGENTS.MD and NEXT-PHASES.md. Do Phase 9 only.
    Run all checks, write reports/phase-9.md, then stop.

## My test report
    Phase:
    Render FPS / tracking FPS (face off):
    Render FPS / tracking FPS (face on):
    Tracking status text:
    Passed:
    Failed (what I did, what happened):
