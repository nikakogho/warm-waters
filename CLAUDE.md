Run **npm test** for CPU tests. Never use `node --test tools/*.mjs` or a directory glob. That also runs asset builders and game launches. For one desktop probe use `node tools/gpu.mjs tools/test-NAME.mjs`.

[Mission register](docs/MISSIONS.md) lists playable stories, how to start them, and what remains on the drawing board. [Gameplay ideas](docs/IDEAS.md) tracks proposals, reviews and implementation. When resuming, check current owners before editing. Update the matching entry with the build, tests and next step at each milestone.

Read docs/LOG.md first for current ownership, handoff and release state.
# Warm Water
First-person stealth-action game (Far Cry 4 outpost style) set in Abanotubani, Old Tbilisi. Desktop app: three.js r180 in Electron, plain ES modules, no build step.
**Continuing the work? Read docs/HANDOFF.md first.** Then docs/CONTRACT.md (architecture, interfaces, content rules), docs/VISUALS.md (current goal), docs/STORY.md, docs/BOARD.md (cross-team log).
- `npm install`, `npm run assets` (downloads ~1 GB of CC0 scans, needs Python 3), `npm start`. F12 dev tools, F11 full screen.
- Tests: see HANDOFF.md. Look at screenshots before calling visual work done.
- Rules that hold: the occupation is openly Russian (Russian signs, state flag, speech; owner's decision 2026-12-26), but the unit (4th "Granit" Brigade, mercenaries) is invented: no real units, real unit insignia, leaders or living people, and soldiers are people, no contempt for a nation; civilians are never targets; no objectives in the mosque or churches; map attribution (© OpenStreetMap contributors, Overture Maps Foundation) stays in Credits.

Concurrent development uses docs/hq/README.md. Check node tools/team.mjs status and inbox at startup, before integration, on status questions and before handoff. Use only your lane.
