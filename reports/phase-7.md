# Phase 7 - Modes and sound

## Built

- Added Writing and Ninja mode buttons. Only the selected, awake mode receives its action gestures.
- Added a dedicated thumbs-up gesture: hold it for 600 ms to wake the selected mode; hold it again after releasing to sleep.
- Writing mode uses pinch to draw and an open palm held for one second to clear.
- Ninja mode uses an open palm to charge and a fast flick to throw.
- Added an on-screen guide, awake/sleep status, mute control, and short original Web Audio mode cues.
- Camera stop returns the selected mode to sleep. Switching modes ends the current stroke and clears the Ninja effect.

## Files changed

- `package.json`, `package-lock.json`
- `src/app/globals.css`
- `src/components/Stage.tsx`
- `src/components/GestureRecorder.tsx`
- `src/components/ModeSelector.tsx`
- `src/engine/gestures/types.ts`
- `src/engine/gestures/gesture-recognizer.ts`
- `src/engine/gestures/thumbs-up.ts`
- `src/engine/modes/mode-store.ts`
- `src/engine/modes/mode-controller.ts`
- `src/engine/modes/mode-sounds.ts`
- `tests/fixtures/hand-samples.ts`
- `tests/gesture-recognizer.test.ts`
- `tests/mode-controller.test.ts`

## Checks

- `npm run lint` - passed
- `npm run typecheck` - passed
- `npm test` - passed, 6 files and 24 tests
- `npm run build` - passed

## Could not verify here

- Recognition and timing with a live webcam, including whether a 600 ms thumbs-up hold is comfortable and avoids accidental wake/sleep.
- Sound playback and mute behavior in the user's browser.
- Phase FPS targets during a live session.

## Manual test checklist

1. Start the camera and confirm the mode card shows Writing selected and sleeping.
2. Hold a clear thumbs-up for about one second. Confirm Writing wakes once; keep holding and confirm it does not toggle repeatedly.
3. Pinch and move to write. Confirm Ninja effects do not appear.
4. Hold a thumbs-up again to sleep. Confirm drawing stops; release the gesture.
5. Select Ninja and wake it with a thumbs-up. Confirm open palm charges the orb and a quick flick throws it; confirm writing does not start.
6. Switch back to Writing while awake and confirm only writing responds. Test mute on and off.
7. Stop the camera and confirm the mode returns to sleep.
8. Copy the test report and send it with browser/camera, render and tracking FPS, and any failed steps.
