# "Wait… now" at the opening cable

The owner asked for a small cue so that the first ride is not a gamble. Tako whispers it to herself, as a subtitle (no recording yet).

- Step up to the board: "Wait…". When the man at the landing has just stopped: "Now." The first time she adds "He can still turn round."
- If he stops while the man in the street is coming up towards the landing, she lets that chance pass and says once why: "Not yet. One is coming up the street."
- She uses only what can be seen from the board: who walks, which way, who stands. She does not know how long a pause will last, so it is no promise.
- Silent in a fight or a search, when the landing guard is gone, away from the board, and while Nanuli is speaking. A new "Now." for each new chance.
- Guards, sight, patrols, difficulty and the ride are untouched. Code: `src/story/cable-cue.js`, attached to the first mission only; words in `src/story/lines.js`.

## Measured, 2026-12-30

`node tools/gpu.mjs tools/test-cable-cue.mjs [label] [--cue]`: Rebel, development build, held simulation, player put at the board, then real inputs from the ride to Zaira's lock. Guards random (not seeded). Leaves at a random moment, or half a second after "Now.".

| | Rides | Seen | by the landing guard | by the street guard |
|---|---|---|---|---|
| random moment (0 to 25 s) | 206 | 50 (24%) | 30 (15%) | 20 (10%) |
| on "Now." | 168 | 18 (11%) | 18 (11%) | 0 |

- Seen less than half as often (Fisher p = 0.0007). Nearly all of the gain is the street guard; the smaller drop for the landing guard is within chance (p = 0.28).
- The price is waiting: 24 s in the middle, 31 s for one in ten, 36 s at most.
- The 28 to 40% of quiet-rescue-rate.md came from a longer route that also sweeps the binoculars first; do not compare the two directly.
- The two extra lines ("Not yet…", "He can still turn round.") were worded after this measurement. The moment of "Now." did not change.
