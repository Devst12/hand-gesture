# Phase 0 — Setup

## Built

- Initialized a Next.js App Router project with strict TypeScript and Tailwind CSS.
- Added the empty Air Magic Stage page and initial engine folder structure.
- Added `lint`, `typecheck`, `test`, and `build` scripts. The Phase 0 smoke test renders the Stage markup with Vitest.
- Disabled Next.js agent rule generation so starting the dev server does not replace the workspace's `AGENTS.MD`.

## Files created or changed

- `.gitignore`
- `eslint.config.mjs`
- `next-env.d.ts`
- `next.config.ts`
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `src/app/page.tsx`
- `src/app/layout.tsx`
- `src/app/globals.css`
- `src/components/Stage.tsx`
- `src/engine/camera/.gitkeep`
- `src/engine/tracking/.gitkeep`
- `src/engine/gestures/.gitkeep`
- `src/engine/draw/.gitkeep`
- `src/engine/effects/.gitkeep`
- `tests/stage.test.tsx`
- `vitest.config.ts`
- `reports/phase-0.md`
- `AGENTS.MD` was restored after Next.js wrote its generated agent guidance to the same case-insensitive Windows filename; its original rules are preserved.

## Command results

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — passed (1 test).
- `npm run build` — passed; `/` is statically prerendered.
- Page check — `http://localhost:3000/` returned HTTP 200 and contained “Your stage is ready”.

## Could not verify

- Camera access, tracking, frame rate, and 10-minute memory behavior are not part of Phase 0 and were not exercised.
- Browser coverage was checked with the local dev server only; Chrome and Edge manual checks remain open.
- `npm install` reported 3 dependency audit findings (1 moderate, 2 critical); no forced dependency upgrades were applied.

## Manual test checklist

- [ ] Run `npm run dev` and open `http://localhost:3000/`.
- [ ] Confirm the Air Magic header, “Your stage is ready” message, and browser privacy note appear.
- [ ] Confirm the layout remains readable at desktop and narrow mobile widths.
- [ ] Confirm there is no camera prompt in Phase 0.

## Test report

```yaml
Phase: 0
Render FPS / tracking FPS: Not applicable; no camera or tracking in this phase.
Browser and camera: Local Next.js dev server; camera not requested.
Light (bright / dim): Not applicable.
Checklist passed: Four required commands passed; local page returned HTTP 200.
Failed (what I did, what happened): None in the Phase 0 automated checks.
Screenshot or clip: Not captured.
```
