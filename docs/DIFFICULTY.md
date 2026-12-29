# Difficulty: numbers and rationale

Tunables: `src/core/difficulty.js` (per preset), `src/ai/types.js` (per soldier type).
Bots: `node src/ai/test/bots.mjs [ttk|detect|stealth|aggressive|all] --diff rebel --real ai,world,actors,weapons --n 16` (each block 15-30 s).
Checks: `node tools/shot.mjs --q "auto=1" --js "return (await import('/src/ai/test/checks.js')).run(g)"` (stealth flag, stairs and slopes).

The bots use the real AI, world, actors, bullets and explosions. The player is simulated: movement along nav, health, noise and visibility copied from the player team's rules, and its own shots are hit rolls, not aimed rays. Compare presets with these numbers; do not read them as human win rates.

## Time to be spotted (rebel, one rifleman, s: suspicious / combat)
| | looking at you | crouched | walking | 50 deg off his gaze |
|---|---|---|---|---|
| 10 m | 0.4 / 1.2 | 0.9 / 2.6 | 0.4 / 0.9 | 1.4 / 2.3 |
| 25 m | 0.8 / 2.1 | 3.1 / 7.2 | 0.6 / 1.6 | 2.6 / 4.0 |
| 45 m | 3.0 / 7.0 | not seen | 1.8 / 4.7 | not seen |

Story takes about 1.8x as long; Partisan's fill rate is 1.45x rebel's (its table was not kept). Between "suspicious" and "combat" there is time to break line of sight. After that the spotter needs `comms` seconds to shout: drop him first and the garrison never goes to combat (the kill is not counted as stealth, because he had seen you).

## Time to die (median s from being spotted, player does not shoot or hide)
| | Story | Rebel | Partisan |
|---|---|---|---|
| 3 riflemen 25 m, still | 20.4 | 5.2 (n=60) | 3.4 |
| same, strafing 4 m/s | 25.1 | 10.2 (n=60) | 5.7 |
| 3 riflemen 10 m, still | 13.8 | 4.2 | 2.9 |
| 3 riflemen 45 m, still | 27.7 | 13.3 | 5.4 |
| heavy 12 m | 34.1 | 10.6 | 7.7 |
| sniper 60 m, still | over 60 | 18.0 | 6.8 |

n=16 unless noted. The spread is wide (rebel 25 m still: 3.2 to 18.7), so a 16-run median moves by 1-2 s between runs. First hit lands about 2 s after contact on rebel: 0.7 s reaction, then a 1.7 s accuracy ramp.

## Whole mission on the real map (16 runs each; 15 guards plus reinforcements)
| bot | preset | cleared | died | median clear s | damage taken | stealth kills |
|---|---|---|---|---|---|---|
| stealth | Story | 16 | 0 | 187 | 52 | 3.2 |
| stealth | Rebel | 6 | 10 | 209 | 188 | 2.4 |
| stealth | Partisan | 2 | 14 | 237 | 208 | 1.8 |
| aggressive | Story | 16 | 0 | 140 | 32 | 0 |
| aggressive | Rebel | 10 | 6 | 168 | 223 | 0 |
| aggressive | Partisan | 1 | 15 | 186 | 277 | 0 |

**Limit of this evidence:** the stealth bot was detected in every run on every preset, on average after 2-3 silent kills. It is a clumsy sneaker (no rocks, no waiting for lone targets to separate), so an undetected clear has NOT been demonstrated by test. A human should try one on rebel; if it is too hard, lower `detection` first, then `searchTime`.

## Why these values
- **Tokens** (2 / 3 / 4) cap how many enemies aim to hit; the rest suppress and miss. Danger grows with exposure, not with head count.
- **Accuracy ramp**: resets when you break sight or land a hit, so peeking from cover and shooting back both work.
- **Story** halves damage, keeps every behaviour. **Partisan** mostly shortens reactions and calls more men; damage is only 1.2x, since more would remove the time to react.
- **Alarm runner** waits 10 / 6 / 3 s before going. A cut alarm cannot be raised; with every alarm cut the officer's radio is dead too.
- **Grenades** need 9 s in one spot, a clear arc and a shout, then a 3.1 s fuse.
- **Sniper** charges 3 / 2.2 / 1.6 s with a growing glint; running sideways or breaking sight spoils the shot.

## Cost
AI update averages 0.05-0.13 ms in the bot runs, and 0.26-0.47 ms with all real systems and up to 22 soldiers fighting. Single-frame peaks of 13-45 ms were measured in the latter while other jobs saturated the CPU. In one profile, single line-of-sight calls took up to 16 ms, which points to preemption or garbage collection, but it was not re-measured on an idle machine.

## Occupation in the street (`presence`, 2026-12-29, owner's decision)

Story .65, Rebel 1, Partisan 1.6. Pauses between raids, checks, squads and patrols are divided by it; limits near the player are 8/10/13 men and 2/3/4 roof snipers (`src/city/army-day.js`), and convoys and patrol groups follow it (`src/city/army-traffic.js`). It changes how many soldiers one meets, never how one of them sees, hits or falls.
