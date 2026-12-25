# Air Magic - Build Plan

Webcam app: hand signs trigger magic effects, and you write in the air on screen. All processing stays in the browser.

## Stack
- Next.js (App Router), TypeScript, Tailwind CSS (latest via `create-next-app`)
- `@mediapipe/tasks-vision` - hand tracking; keep model and wasm in `public/mediapipe/`
- `three` - effects with custom shaders and bloom
- `zustand` - settings and current mode only
- Web Audio API - sound
- `vitest` (logic), `@playwright/test` (page smoke test)

## Structure
    src/app/            page, layout
    src/components/     Stage, Hud, Toolbar
    src/engine/camera   stream, device select
    src/engine/tracking hand landmarker, One Euro filter
    src/engine/gestures sign detection
    src/engine/draw     air writing
    src/engine/effects  ninja, sorcerer, storm
    src/engine/loop.ts  single frame loop

Frame flow: camera -> tracking -> smoothing -> gestures -> mode -> effects -> screen.
Layers: mirrored video, ink canvas, WebGL effects (screen blend), HUD.

## Targets (every phase from 1)
- Render 55+ FPS on the test laptop; tracking 25+ updates per second
- Camera frame rate may limit tracking; show render and tracking FPS separately
- No memory growth after 10 minutes

## Phase 0 - Setup
Build: project, folders, scripts (`lint`, `typecheck`, `test`, `build`), empty Stage page.
Pass: all four commands succeed and the page opens.

## Phase 1 - Camera and tracking
Build: camera permission and errors, two-hand tracking with GPU then CPU fallback, One Euro smoothing (port from the prototype `index.html`), mirrored skeleton, debug HUD, "Copy test report".
Try tracking in a Web Worker; if MediaPipe fails there, keep it on the main thread and say so in the report.
Pass: one and two hands tracked, fast movement follows, still hand does not visibly shake, targets met.

## Phase 2 - Hand signs
Build: open palm, fist, pinch, point, two fingers, horns, two palms together, circle drawn with index finger.
Use distances relative to palm size, hold time (about 150 ms) and separate on/off thresholds. Unit test with saved landmark samples. Add a screen to record samples.
Pass: each sign works 9 of 10 times in good light; no false triggers in 1 minute of normal movement.

## Phase 3 - Air writing
Build: pinch = pen down, release = pen up, open palm held 1 s = clear, colors, thickness, glow, smooth curves, undo, redo, save PNG (with or without camera).
Pass: you can write your name readably; no stray lines when the pen lifts or the hand is lost.

## Phase 4 - Ninja mode (wind shuriken)
Build: open palm charges a spinning energy orb; two hands add four wind blades; a fast flick throws it; hit flash and particles.
Pass: orb stays on the palm, scales with hand size, throw follows the flick direction.

## Phase 5 - Sorcerer mode (rune circles)
Build: two fingers hold = gold rotating rune circle on the palm; two palms = large shield; finger circle = portal with sparks. Own runes and geometry.
Pass: circles follow position and hand tilt without jitter.

## Phase 6 - Storm mode (dark armored mage)
Build: fist charges green lightning; horns = hex seal; two hands = arc between palms; subtle screen shake.
Pass: effects clearly differ from phases 4 and 5; targets still met.

## Phase 7 - Modes and sound
Build: mode switch by held sign and by buttons, on-screen sign guide, original or licensed sounds, mute.
Pass: no accidental mode switches in 2 minutes.

## Phase 8 - Polish and release
Build: quality levels (auto drop particles if FPS is low), record clip with MediaRecorder, start screen, privacy note, camera picker, deploy over HTTPS.
Pass: 10 minute run with stable FPS; works in Chrome and Edge.

## Test report (send after each phase)
    Phase:
    Render FPS / tracking FPS:
    Browser and camera:
    Light (bright / dim):
    Checklist passed:
    Failed (what I did, what happened):
    Screenshot or clip: