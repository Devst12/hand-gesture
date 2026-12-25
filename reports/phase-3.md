# Phase 3 — Air writing

## Built

- Pinch begins a stroke; release or loss of the tracked hand ends it immediately.
- An open palm held for one second clears the ink.
- Added selectable colors, thickness, glow, smoothed curves, undo, redo, and clear controls.
- Added PNG export with camera video or a transparent background.
- Drawing points, current stroke, and history live in a plain TypeScript engine. React only stores tool settings and coarse UI status.
- Kept Phase 2 Gesture Lab available. The user supplied a valid JSON sample export during phase handoff.
- After the user's first handwriting check reported inaccurate strokes and slow tracking, reduced inference input to 320×240 while keeping the camera preview at 640×480. Ink now follows the raw index fingertip with its own responsive One Euro filter instead of the slower smoothed pinch midpoint.

## Files created or changed

- `src/engine/draw/drawing-engine.ts`
- `src/engine/draw/png-export.ts`
- `src/components/Toolbar.tsx`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `tests/drawing-engine.test.ts`
- `src/engine/tracking/hand-landmarker.ts`
- `reports/phase-2.md`
- `reports/phase-3.md`

## Command results

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — passed (17 tests).
- `npm run build` — passed; `/` is statically prerendered.

## Could not verify

- Readable handwriting, one-second clear, PNG contents, no stray lines, and the effect of the tracking/ink responsiveness adjustments need a live camera retest.
- The last user screenshot showed 48 render FPS / 6 tracking FPS. Low tracking rate may make writing less smooth on this laptop.

## Manual test checklist

- [ ] Start the camera and pinch thumb/index; confirm “PEN DOWN”.
- [ ] Move the pinched hand to write your name, then release. Confirm the stroke ends cleanly.
- [ ] Lose the hand from the camera frame while pinching; confirm the pen lifts with no trailing line.
- [ ] Hold an open palm for one second; confirm all ink clears.
- [ ] Change color and thickness, toggle glow, and draw separate strokes.
- [ ] Test undo and redo.
- [ ] Save a PNG with **Include camera** checked and verify the file contains the mirrored camera plus ink.
- [ ] Save a PNG with **Include camera** unchecked and verify the background is transparent with ink only.

## Test report

```yaml
Phase: 3
Render FPS / tracking FPS: Not measured during live Phase 3 testing; last user screenshot showed 48 / 6.
Browser and camera: Chrome 159 / Integrated Camera (5986:212b), based on the user's previous screenshot.
Light (bright / dim): Not recorded.
Checklist passed: Lint, typecheck, 17 tests, production build.
Failed (what I did, what happened): Live handwriting and PNG export checklist not yet tested.
Screenshot or clip: Not captured for Phase 3.
```
