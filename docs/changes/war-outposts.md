# The mini outposts

Fourteen small army posts, two to four in every district (`kind:'outpost'` in `src/city/war-plan.js`). Each one that falls thins the army in its part of the district (`war.js`).

## Places

| Layout | What it is | Where |
| --- | --- | --- |
| camp | pole tent with two beds, wire, sandbags, stove; gap in the side | Betlemi, Square, Lower avenue |
| kiosk | street stall behind sandbags, table under a tarpaulin; garden wall fallen down at the back | Upper Lermontov, Kiacheli, Besiki |
| box | freight container with a window, table under a net, concrete blocks; gap between fence and wire | Abkhazi, Upper avenue, Parliament, Kostava |
| yard | sheet-iron fence, shed, lookout with a ladder; low brick wall where a sheet is missing at the back | Lermontov, Griboedov, Park end, Station |

Some are mirrored. No outpost has the same layout as the one nearest to it. Who stands where, both ways in and the round of the sentry are in `outpost-plan.js`; `outpost-geometry.js` builds them at load; `outpost-prints.js` has the boards and flags; `war-outposts.js` runs the men.

Nine lots moved in `war-plan.js`: the first ones lay inside hollow generated houses or behind a street lamp.

## Rules

- 4 men on Story, 5 on Rebel, 6 on Partisan (`crew`, from `presence`). Always four riflemen first (one at the gate, one walking, two resting); the fifth is an officer, a heavy or the sniper on the lookout. No soldier's own numbers change.
- Inside the lot the player is an intruder. Within 22 m so is anybody with a rifle in his hands. One line in `ai/perception.js`.
- After 22:00 those who rest sleep. A noise or a comrade who sees the player wakes them.
- A man in a fight who sees the player and is near the field telephone calls for five seconds. Kill or hold him, cut the wire, or break the box, and there is no call. Without a working mast in the district there is no reply. Otherwise two living men of the next outpost of the district come running. They are missing there.
- When nobody is left and no fight is near, hold [E] at the flagpole. The Georgian flag goes up, a painted sheet covers the board, and two people look after the place. The chest gives ammunition and a dressing, once before and every four minutes afterwards.
- The dead, captured and wounded, the men lent to another post, the telephone and the chest are saved. Only entries that differ from the start are written.
- Men are placed within 185 m and taken away beyond 235 m, only out of his sight.

They carry `fortGuard:'outpost'` and ids beginning with `fort-out-`, so that `occupation.js` does not report for them: they have a telephone, and a cut one must mean something.

## Checks

```
node --no-warnings --test tools/war-outposts-test.mjs
node --no-warnings tools/gpu.mjs tools/test-war-outposts.mjs look|enter|play|call|cost
```
