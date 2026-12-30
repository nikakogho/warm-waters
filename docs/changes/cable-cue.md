# "Wait… now" at the opening cable

The owner asked for a small cue so that the first ride is not a gamble. Tako whispers it to herself, as a subtitle (no recording yet).

- Step within 2.6 m of the board. "Wait… Watch the man at the landing. Could take half a minute." When the man at the landing has just stopped: "Now." The first time she adds "He can still turn round."
- If he stops while the man in the street is coming up towards the landing, she lets that chance pass and says once why: "Not yet. One is coming up the street."
- The script reads patrol movement and direction. It does not check which guard is in the player’s view. She does not know how long a pause will last, so it is no promise.
- Silent in a fight or a search, when the landing guard is gone, away from the board, and while Nanuli is speaking. A new "Now." for each new chance.
- Guards, sight, patrols, difficulty and the ride are untouched. Code: `src/story/cable-cue.js`, attached to the first mission only; words in `src/story/lines.js`.

## Measured, 2026-12-30

`node tools/gpu.mjs tools/test-cable-cue.mjs [label] [--cue]`: Rebel, development build, held simulation, player put at the board, then real inputs from the ride to Zaira's lock. Guards random (not seeded). Leaves at a random moment, or half a second after "Now.".

| | Rides | Seen | by the landing guard | by the street guard |
|---|---|---|---|---|
| random moment (0 to 25 s) | 206 | 50 (24%) | 30 (15%) | 20 (10%) |
| on "Now." | 168 | 18 (11%) | 18 (11%) | 0 |

- All 206 baseline starts and all 168 guided starts were eligible and caught the cable. All 168 guided starts got a signal. The first AI sighting counted through the ride, the crouched approach to the lock and a two-second hold there. Seventeen baseline sightings and eight guided sightings came while still on the wire. These are unpaired, unseeded sessions with different waiting times. They cannot establish a guaranteed window or isolate a causal effect.
- The price is waiting: 24 s in the middle, 31 s for one in ten, 36 s at most.
- The 28 to 40% of quiet-rescue-rate.md came from a longer route that also sweeps the binoculars first; do not compare the two directly.
- The two extra lines ("Not yet…", "He can still turn round.") were worded after this measurement. The moment of "Now." did not change.

## Windows verification at 9a04a68

After the trial, the first subtitle was expanded to explain the wait. Leaving early always works. Starting the ride clears waiting advice. Moving off the board or a changed guard state can withdraw a stale signal without removing other dialogue. There is no matching voice recording. Subtitles must be enabled to see the cue.

Run with `WW_PACKAGED=1` and `node tools/gpu.mjs tools/test-play-session.mjs --cable-cue`. The packaged probe walks from a fresh Rebel start, scouts with binoculars, checks for a visible subtitle and presses E half a second after seeing it. The first run showed Wait at 15.70 s, Now at 26.67 s, landed at 35.97 s, freed Zaira at 50.73 s and disabled the north alarm at 57.50 s. The player stayed undetected with 100 HP. This single full run checks presentation and interaction. The larger comparison above predates the final wording and stale subtitle handling. See local shots/session-cable/cautious.json, cautious-wait.jpg and cautious-now.jpg.
