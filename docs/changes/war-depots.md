# Supply dumps, signal towers, lockups, reserve posts

Thirteen places in the five districts. Each is dealt with once (`war.take`), quietly or loudly; what follows for the district is in `district-war.md`.

| Kind | Where | Quietly | Loudly |
|---|---|---|---|
| Supply dump | stairs, rustaveli, vera, mast | charge from the storekeeper's hut, set at the marked stack, 20 s | shoot a drum, grenade, bottle |
| Signal tower | stairs, liberty, vera, mast | climb 8 m and take the transmitter | cut the cable (a guard comes to look), blow the generator |
| Lockup | liberty, rustaveli, vera | keys off the guard's belt from behind, unlock | shoot the lock or blow it; keys from the fallen guard |
| Reserve post | liberty, rustaveli | slash the tyres of both trucks while the men sleep | blow up a truck |

- Men by difficulty (story / rebel / partisan): dump 2/3/5, tower 2/3/4, lockup 2/4/5, reserve 3/4/5. Only their number changes. The fallen stay gone. At most 13 of them at once, nearest place first.
- Held in a lockup: 3/4/5 adults. Nothing can hurt them; they run home by themselves. The list on the desk is a small bonus.
- A weapon in the hand within 30 m, or standing inside the lot, is trespass (one line in `ai/perception.js`).
- After: ashes and smoke, a dark tower, an open door, flat or burnt trucks. The Russian flag is gone; the Georgian one hangs once the whole district is free.

Files: `city/depot-plan.js` (numbers), `depot-geometry.js` (own batches and solids), `depot-prints.js`, `depot-guards.js`, `depot-people.js`, `war-depots.js` (rules, save). Lots: `war-plan.js`.
Tests: `tools/war-depots-test.mjs` (in `npm test`), `node tools/gpu.mjs tools/test-war-depots.mjs` (real player, pictures in `shots/depots/`).

## A lockup without being seen

`node tools/gpu.mjs tools/test-lockup-quiet.mjs rebel 3` plays it with real inputs: vulnerable, all four guards awake, in by the gap at the back, the officer, the keys off the belt, the door, and out again. 2026-12-30, development build, Rebel:

- Kiacheli 2 of 3 and Besiki 1 of 3 from start to end unseen. In one more run at Besiki, earlier the same night, the door was opened unseen too.
- Square lockup: door opened unseen once in an earlier trial, seen while standing before it afterwards. No clean run yet.
- What gives him away is nearly always the officer's body, found by the man with the keys. Bodies can be carried off; the bot does not do it.
