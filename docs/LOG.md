# Warm Water shared log

Read this before HANDOFF.md and NEXT.md. Git and dist/Warm Water/version.txt determine actual progress. Owner approved the plan including optional game recording. Keep difficulty challenging. Never infer permission to rebalance presets from play logs. Keep data local. No paid services or voice calls.

## Concurrent work

One integrator owns main, release and push. Others make a branch and a separate worktree outside the repo. Run node tools/claim.mjs list, then node tools/claim.mjs take AREA OWNER "files and plan" before starting. This uses the common Git directory, including across worktrees. Coordinate overlaps explicitly. Keep changes in your own paths. Use a fresh npm install or a junction for node_modules and copy ignored assets from the main checkout. Never recursively delete through junctions. Leave individual short Markdown notes in docs/changes/<topic>.md with branch, tests, outstanding issues and dependencies. Commit your files explicitly. Tell the integrator the commit, then node tools/claim.mjs drop AREA OWNER. Integrator merges named commits, tests, updates this log and refreshes the playable copy with node tools/release.mjs. No parallel release jobs.

If the previous operator stopped, check git status, git worktree list, git log, claims and the notes first. Preserve pending edits. Confirm no active work before releasing stale claims with the recorded owner name. Claims are local to this clone. For a different computer use a separate branch and agree ownership first.

## 2026-12-28 • Codex

- Baseline 331e85f retained in dist/Baseline-331e85f and local branch baseline/331e85f. All five chapters started, 28 Baths integration checks passed. Those checks use developer shortcuts. The earlier lift test slept guards. With guards awake on the ride, two stationary rides ended in combat about three seconds after arrival, two sustained camera sweeps ended in death aboard.
- d218178 and dc910eb committed and pushed Claude's live tooling and work order. 065637d built with G for grenades, T for stones, Next mission. Packaging copies assets from the working tree and code from HEAD.
- In progress on main under Codex integration: Winter, controls/tutorials, sight/combat, night/wheel, hands, houses, stealth route, nav/vegetation, F8 recording, local journal, ww tools, district travel, Rustaveli, traffic and Metro. No independent edits in those areas until released. For simultaneous work Claude can claim separate areas such as narrative review, audio QA or standalone tests. Each agent in this batch has separate assigned files. Next steps are integrated testing, release and recording gaps below.
