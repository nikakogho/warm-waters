# Repair of the `ghost` and `vera` check suites

Both suites were stale. No game file changed; the only file under `src` touched is the ghost bot itself.

## vera

Cause: `daa9cfe` made a bare `?mission=vera` open the shared city, with `legacy=1` for single-map tools. `tools/check.mjs` was not told, so the suite ran in the city, where `world.bunker` does not exist. In Vera Park's own map it still does.
Fix: `check.mjs` opens `cups`, `vera`, `rustaveli` and `mast` with `legacy=1`. The suite is unchanged.

## ghost

Cause: the same routing puts the Baths in the shared city. Ten street-post soldiers (`city/posts.js`, `d8d4ad9`) stand there besides the mission's 15. The bot demanded exactly 15 living soldiers, so an unseen run ended as "compromised" at the north alarm (-39.1, 0.73, -36.63). The route is not blocked by any object.
Fix: every soldier on the mission's list must be alive at start and end, and the number living must not change. The other conditions stay as they were.
"Blocked going to ..." came from runs in which the bot had been seen and shot; a dead bot stops walking. Such a run now reads "compromised, shot: ...", which lets the suite try its next start time, as for any seen run. A living bot that is blocked still fails the suite at once.

## Checked

- `check.mjs --only ghost,vera`: ghost 1 ok, vera 60 ok, 0 failed. `--only ghost` again: 1 ok.
- 24 bot runs in the city with the corrected count: 19 unseen, 5 seen (2 of them shot dead). The suite needs one unseen run in three starts.
- `check.mjs`, own maps: winter 58, cups 42, cellar 15, rustaveli 11, mast 13, 0 failed.
- `npm test`: 2003 passed, 0 failed, 2 skipped. (First noted as 2021, a figure read from another worktree's output; 2003 is the later count of 2006 less the three tests added since.)

## Remains

- `stairs` failed 21 of 116 in the city: see stairs-suite.md.
- `vera` tests the separate map (Compact). The Full-scale shelter has its own probe, `tools/test-replay-chapters.mjs --vera`, not run here.
