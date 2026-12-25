# Rules for Codex

Read PLAN.md before any work.

1. Build ONE phase only, the one I name. Do not start the next.
2. Before coding, list the files you will create or change.
3. TypeScript strict. No `any` without a comment explaining why.
4. Never put per-frame data (landmarks, particles) in React state. Use refs or plain classes.
5. All camera and WebGL code is client-only. Release camera tracks, animation frames and GPU resources on unmount.
6. Each new effect or gesture is its own module. Do not grow one big component.
7. At the end of a phase run: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Fix all errors.
8. Then write `reports/phase-N.md`: what was built, files changed, command results, what you could NOT verify, and my manual test checklist.
9. Stop and wait for my test result.
10. All art and effects must be original. No characters, logos, sounds or assets from anime or films.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
