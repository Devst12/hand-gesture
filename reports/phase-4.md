# Phase 4 — Ninja mode

## Built

- Added an original spinning wind orb that charges and follows an open palm, scaling to palm size.
- Showing a second tracked hand adds four orbiting wind blades.
- A fast open-palm flick throws the orb in the measured movement direction.
- A thrown orb hitting the stage edge creates a brief flash and a burst of particles.
- Added a transparent WebGL overlay rendered with Three.js custom shaders and bloom. Renderer, composer, passes, geometry, and shader materials are disposed on Stage unmount.
- Kept the drawing and Gesture Lab overlays available.

## Files created or changed

- `package.json`, `package-lock.json`
- `src/engine/effects/ninja/ninja-mode.ts`
- `src/engine/effects/ninja/ninja-renderer.ts`
- `src/components/Stage.tsx`
- `src/app/globals.css`
- `tests/ninja-mode.test.ts`
- `reports/phase-4.md`

## Command results

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — passed (21 tests).
- `npm run build` — passed; `/` is statically prerendered.

## Could not verify

- Orb placement, hand-size scaling, flick direction, and the visual quality of bloom/particles need a live camera and WebGL browser check.
- Render and tracking FPS were not measured during Phase 4. The last screenshot showed 48 render FPS / 6 tracking FPS.
- The orb impact is triggered at the stage edge because no in-scene targets exist in this phase.

## Manual test checklist

- [ ] Start the camera and hold one open palm; confirm the orb charges and stays centered over the palm.
- [ ] Move the open palm slowly; confirm the orb follows it and changes size with the apparent palm size.
- [ ] Bring a second hand into view; confirm four wind blades appear.
- [ ] Charge, then flick the open palm quickly; confirm the orb travels in the flick direction.
- [ ] Let the thrown orb reach a stage edge; confirm the hit flash and particles appear.
- [ ] Watch render FPS and tracking FPS while using the effects.
- [ ] Confirm Phase 3 drawing still works after the effects appear.

## Test report

```yaml
Phase: 4
Render FPS / tracking FPS: Not measured in live Phase 4 testing; last user screenshot showed 48 / 6.
Browser and camera: Chrome 159 / Integrated Camera (5986:212b), based on the user's previous screenshot.
Light (bright / dim): Not recorded.
Checklist passed: Lint, typecheck, 21 tests, production build.
Failed (what I did, what happened): Live visual and hand-alignment checks not yet tested.
Screenshot or clip: Not captured for Phase 4.
```
