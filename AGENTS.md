Run **npm test** for CPU tests. Never use `node --test tools/*.mjs` or a directory glob. That also runs asset builders and game launches. For one desktop probe use `node tools/gpu.mjs tools/test-NAME.mjs`.

Read docs/LOG.md first for current ownership, handoff and release state. Then follow CLAUDE.md and docs/HANDOFF.md.

For parallel work, read docs/boards/README.md and check the relevant team board before changing shared interfaces. Send urgent blockers directly to the affected agent too.

Concurrent development uses docs/hq/README.md. Check node tools/team.mjs status and inbox at startup, before integration, on status questions and before handoff. Use only your lane.
