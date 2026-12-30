# Freedom Square, played by a scripted player

`node --no-warnings tools/gpu.mjs tools/test-district-play.mjs [fresh] stage...` (player: `tools/lib/district-bot.mjs`). Rebel, vulnerable, keys and mouse only.
Freedom Square because the chapters go in order and The Second Winter is the first: every other district needs it as well as its own.
Reports, pictures and a save after each stage: `shots/district-play/` (not in git). One run ends itself within 4.8 minutes.

| Stage | Result | Deaths before it |
|---|---|---|
| The Stairs | STAGED (the free city begins after it) | |
| Abkhazi picket (liberty-outpost-1) | played, taken | 2 |
| Upper Lermontov picket (liberty-outpost-2) | played, taken | 9 |
| Square picket (liberty-outpost-3) | played, taken; the walk back to the empty lot was cut from 202 m to 55 m (PLACED) | 7 |
| Supply depot | played, taken | 1 |
| Bus to Gudauri, return, save, reload | played | 0 |
| The Second Winter | STAGED. Played apart from the campaign at 1.4 times the men: lift, top station and firing key done, never past the gas house | 6 |
| District free | reached, and still free after a reload; rests on the two STAGED rows | |

The deaths say more about the bot than about the difficulty: it stands in the open, and for long it did not dress its wounds.
Eight more deaths at the Square picket are not counted: drawing was off after a page load, the weapons wait for two drawn frames, so he was unarmed. A real player always has drawn frames.

## Faults of the game
1. Fixed (16d96fa): loose container doors stood in the way to the chest at four pickets. Bake the navigation again.
2. Fixed: reserve teams `watch-N-M` did not leave a freed district (two stood near (-728, -507) in the save). They now go like the street guards: calm, more than 25 m away and out of his sight (`withdrawReserve` in `src/ai/index.js`, `relieveReserves` in `src/city/army-presence.js`). Proved on that very save with `tools/test-reserves-leave.mjs`: both stay while looked at, gone 1 s after he turns away.
3. Fixed, text: held prompts put every word in small letters. Only the first letter is now made small: "ride to Gudauri · The Second Winter".

## To decide
- DECIDED by the owner, 2026-12-30: leave both where they are. Upper Lermontov and Lermontov pickets are 82 m apart (next closest pair 136 m). Twice the second killed him when the first was already empty.
- Square picket: lockup 84 m, depot 110 m. A loud fight there brought both. Leaving and coming back works, and the save keeps an emptied picket empty.
- There is one city save, also written 22 m from a picket. Not a trap: the men had not noticed him for the first 15 s.
- A body beside the flagpole can take the [E] prompt from the flag; half a metre closer it comes back.
- Sololaki (-446, 21.6, -133): a gap between rock and wall without a planned way out. Jumping gets him out.
