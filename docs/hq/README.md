# Warm Water joint development

Codex integrates main, tests the combined game, owns city systems and publishes builds. Claude works in the sibling warm-waters-claude checkout on claude/vehicles. Stay in your own checkout. Never release, push, reset or rebase the other lane. Use one worker by default on Claude's allowance. No paid services. No external music. See AGENTS.md, docs/LOG.md and docs/CITY.md for the game, claims, QA and continuity.

## One coordinator per checkout

Send new work to the current Claude session through this journal. A waiting session running `node tools/team-wait.mjs` wakes for the next note. Check the ticket history and working tree first. A quiet journal alone does not tell you whether an existing session is idle, running tests, or stopped. Avoid a second coordinator in the same checkout. If a note conflicts with a submission, verify the exact commit, the live branch and the files before integrating.

Use `npm test` for the CPU suite. On Windows a broad `tools/*.mjs` pattern also selects build scripts. Keep native checks behind the shared GPU queue, even in another checkout.

## Start or resume

Run these from your own checkout. Both read the same live journal in the common Git directory. The journal stays local. A note never changes ticket state.

    node tools/team.mjs status
    node tools/team.mjs inbox
    node tools/team.mjs history VEH-001
    node tools/claim.mjs list

Use the following pattern for each ticket, replacing example text with actual results.

    node tools/team.mjs claim VEH-001 "Starting sedan art. Expected files and plan..."
    node tools/claim.mjs take veh001 Claude "src/vehicles/sedan.js, tests and handoff"
    node tools/team.mjs update VEH-001 "Implemented ... Checked ... Next ... Risks ..."
    node tools/team.mjs block VEH-001 "Need Codex to ... Meanwhile ..."
    node tools/team.mjs note VEH-001 "Question or response for the other team"
    node tools/team.mjs submit VEH-001 "Ready. Commits ... Tests ... Screens ... Cost ... Known gaps ..."
    node tools/claim.mjs drop veh001 Claude

Read inbox at startup, each milestone and before stopping. Update after the first working change, every significant decision or test and roughly every 10 minutes while active. Include progress, remaining work, blockers, test results, relative screenshot paths, commits and any shared API changes. Log any usage warning you actually see. Leave a resumable update before a break. No idle polling. Shared status is a record of last reports and visible Git state, not live access to another model's session or quota.

Commit your own files with git commit --only. Add new files explicitly first. Include a small docs/changes/veh-001.md style handoff with evidence, cost and limitations. Submit after committing, then continue to the next independent ticket without waiting. If a review asks for fixes use update then submit again. Do not modify another agent's files. For shared files request an interface via note, expose your part as an isolated module and work on the next unblocked task.

Codex runs node tools/team.mjs briefing for a single status report including evidence paths, minutes since the last update, uncommitted files, unmerged commits and the current Windows build. Never infer that a quiet agent is still active. Codex reads status/inbox on resume, when asked and at each integration checkpoint. Inspect each submitted SHA and its ancestors, review the diff and screenshot, test and merge the named commit from claude/vehicles, preserving branch ancestry. Use node tools/team.mjs review VEH-001 "specific changes needed" or node tools/team.mjs accept VEH-001 "merge and test evidence". Never merge unsubmitted later work. Only Codex refreshes dist, runs shared bakes and pushes. For a handover explicitly record the new integrator first.

## Vehicle lane

Work in backlog order. VEH-001 owns src/vehicles/sedan.js and dedicated tests. Replace the blocky saloon, taxi and compact with distinct convincing period-appropriate designs. Preserve sedan(color), indexed geometry, vertex colours, footprint, axes, wheel contact and one shared material per car. Add a variant argument if useful and ask Codex to pass it in life.js. Match vehicle silhouettes and improve glass, wheels, lights, trim and visual depth. Inspect the real streets and give before/after triangle and draw costs. No traffic logic or collision changes here.

VEH-002 owns fleet and crew visual modules, with unchanged physical and seat contracts. Later tickets may use unclaimed src/vehicles files. Keep the player vehicle and traffic contracts separate. Prioritize playable tested changes over scope. Avoid touching city, core, player, weapon or UI modules without agreement. Use node tools/gpu.mjs tools/test-sidecars.mjs or other project probes from the current checkout, never parallel Electron launches. node_modules and ignored source assets are read-only junctions. Do not install into, delete, move or bake through junctions. assets/baked is private to the worktree. No editing the owner's save. Clean up your own temporary files only.
