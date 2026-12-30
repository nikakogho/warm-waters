# The Baths, played from the main menu into The Stairs

Rebel, authored number of men (15), real inputs, vulnerable, 2026-12-30. Empty storage, main menu, New campaign, Full-scale streets, Rebel, Begin story, the film skipped with Enter. Nothing was staged. `node tools/gpu.mjs tools/test-district-play.mjs fresh baths roof`; without `fresh` it goes on from its own save.

The whole way was played twice, each time over several lives.

| Section | Result |
| --- | --- |
| Menu, opening page, film, Enter | done twice |
| Scout | done twice: three men tagged from the starting place in 3 s |
| Opening cable on Tako's "Now." | done twice: 23 and 26 s of waiting, nobody noticed the ride or the landing |
| Zaira, north alarm box | done twice, 44 s |
| Clear the quarter | done twice, after two deaths and after three; the south alarm rang and reinforcements came each time |
| Otar, Luka, south alarm box, flag | done twice |
| Walk to Betlemi | done twice: 93 s, no trouble |
| Meeting, hand-over | done twice: same place, health, guns, rounds, dressings, throwables; The Stairs begins with "Get up on the long roof", marked |
| City save, then Pause, Reload campaign | right the once it was tried: The Stairs, first objective, same place and gear |
| First steps of The Stairs with that gear | played: long roof reached. The look-over was cut short by a fight, which the game allows; saved again and reloaded in "Cut the generator" |

## Deaths

All five in "Clear the quarter", all by gunfire, all in the open against several men.

| Run | Killed by | Place |
| --- | --- | --- |
| 1 | east1, rifle, 14 m | -10, -36 |
| 1 | square1, rifle, 32 m | -18, -42 |
| 2 | east1, rifle, 38 m | -13, -14 |
| 2 | flagHeavy, machine gun, 6 m | -17, -8 |
| 2 | flagHeavy, machine gun, 8 m | -17, -25 |

"Reload campaign" worked every time: right place, men, freed captive, cut box, gear. In run 2 the bot ran past the flag while breaking contact, which was its own fault.

## Faults of the game

1. **The watch badge stays after the search.** "Spotted" stood at the top right from the end of the fight through the flag, the walk and the meeting into The Stairs, with everybody calm and "Search ended" already said (both runs). In The Stairs "Hidden" and "Break contact" stay the same way. `src/city/occupation.js`, `update`: on the step where the heat reaches zero the last line still calls `show(0, text)`, and `show` hides only without a text; from the next step on `update` returns early, so nothing hides it.
2. **Latent: a plain page reload after the hand-over starts The Baths again and then saves over the campaign.** The address still says `mission=baths`; `start` in `src/city/campaign.js` refuses a save of another mission, starts afresh, and the next autosave replaces it. Seen with a reload by the test. No key or button of the desktop game does this ("Reload campaign" sets the address), so it needs the developer tools or something else that reloads the page.

Not confirmed: once, at the end of the cable, `chreli` was drawn or stood 0.5 m below the surface at 7.4, 74.5 (y 2.3). Not seen again in the second run.

No objective stuck, no prompt missing or wrong, no log error, no step over 250 ms.

## Not covered

The film to its end, the garrison's papers, leaving captives behind (the "last chance" hold at the meeting), Compact city, other difficulties, a run without being seen.

## Why no death on Rebel

That was The Stairs (`stairs-play.md`: 14 men, no death). The Baths did kill the bot, five times. Neither says how hard Rebel is for a person.

What the bot knows or does that a person cannot (read from `tools/lib/district-bot.mjs`):

- Reads the position, state and awareness of every soldier at any time, through walls and without tagging, and who is left. It uses this to choose the next man, his firing place and his cover.
- Counts a man as seen when a straight line to his eye or chest is free within 95 m: behind its back, in shade, rain or against a busy wall alike.
- Finds cover by testing the soldiers' lines of sight, and ways by the game's navigation graph.
- Aims at the exact point with no tremor, corrects 30 times a second, allows for the target's speed and the bolt's drop, and fires only within 0.16 m of the point (wider only beyond about 40 m). First shot 0.55 s after choosing a target; turns up to 8 rad/s.
- Knows the places of cages, alarm boxes, cable, ladder and flag.

What it takes as the game gives it: keys and mouse only, normal damage, recoil, reloads, ammunition, dressings, noise and detection. It fires only with a free line.

| Life | Shots | Kills | Health lost | End |
| --- | --- | --- | --- | --- |
| Run 1, first | 14 | 6 | 113 | died |
| Run 1, second | 6 | 1 | 100 | died |
| Run 1, third | 43 | 18 | 157, 2 dressings | done |
| Run 2, first | 4 | 3 | 105 | died |
| Run 2, second | 3 | 2 | 106 | died |
| Run 2, third | 2 | 0 | 108 | died |
| Run 3, on from run 2's save | 29 | 18 | 147, 2 dressings | done |
| The Stairs | 126 | 15 | 52, 1 dressing | done |

Hits, and shots fired at the bot, were not recorded.

Enemy behaviour that looks exploitable. Evidence:

- The Baths, run 1, third life, 42 to 99 s: twelve kills, all recorded at one place, -17, -45. The men came into its line one after another, also after the alarm.
- The Baths, run 3, 17 to 57 s: nine kills, all recorded at -22, -44.
- The Stairs, 261 to 274 s: four kills at -303, -51; 287 to 303 s: three more 4 m away, two of them reinforcements.

Against it: the bot also died at -18, -42 in run 1, and twice after leaving -17, -46 in run 2. The place alone does not win.

Guess: men who know where the shots come from still cross that line singly instead of going round it. The quick, exact first shot probably matters more than the place. Neither was tested.

## Where a new player could get lost

"Reminder" is Nanuli's spoken hint. By the code it comes after 80 s of calm without progress, 35 s once all men are down, and not during an alert. City markers are drawn only within 140 m.

| Step | What the game shows | What the bot took from game data |
| --- | --- | --- |
| Scout | Text with count, Nanuli's "Binoculars first"; no marker; reminder | who can be seen, and from where |
| Way down | Text, marker on the square, Nanuli names wall stairs, lanes and gorge; reminder | that there is a cable, and where |
| Cable | "[E] Ride the cable" and Tako's whispers, only within about 2.6 m of the board. No line, order or marker names it | its place; the moment came from Tako's "Now." |
| Zaira, Otar, Luka, alarm boxes | Optional texts with counts, marker on the nearest one left, prompt on arrival | their places, same as the markers |
| Clear the quarter | Text with men left. The marker stays on the flag until two are left, then goes to the nearest; reminder | where every man is |
| Flag | Text, marker, Nanuli "The pole in the bath square", prompt; reminder | its place, same as the marker |
| Walk to Betlemi | Message "Meet in Betlemi · M then S to pin", then all the time a direction arrow, the name and the straight distance (466 m); prompt on arrival. No objective text and no reminder | the way itself, 93 s; it never opened the map or set the pin |
| The Stairs, long roof | Text, marker (109 m), Nanuli's line; the reminder is the first to name the ladder; "[E] Climb" there | the ladder's place |
| The Stairs, look-over | Text with count, Nanuli's line; no marker | where the men are |

The longest stretch without a new cue in these runs was the 93 s walk, with the arrow on screen throughout. The bot never waited long enough to hear a reminder.

Guesses, not tested with a person:

- Most likely to lose the way: the walk to Betlemi, if the message is missed. The arrow points straight over houses and hillside. The pinned route on the map was not tried.
- The cable is easy to miss: nobody mentions it, though it starts 4 m from the starting place.
- With three to ten men left, "Clear the quarter" says how many but not where.
- The long roof is 22 m above the meeting place; its marker shows the roof, not the ladder.

## After this run
- Fixed: the watch badge hides when the search ends (`update` in `src/city/occupation.js`; test in `tools/occupation-test.mjs` fails without it).
- Open, for the owner of `src/city/campaign.js`: a bare page reload after the hand-over still carries `mission=baths`. Not reachable by a key or button found so far.

## Follow-up after the two passes

The search badge now clears on the same simulation step as heat reaching zero. The packaged Abano probe separately injected a patrol report after the linen errand, observed the live badge at heat 2, and observed it hidden after the search ended. This was not a claim that the resident reports the player.

At the Betlemi meeting, the first valid Stairs checkpoint now updates the chapter in the page address. The prior address and previous save stay together until then. On Windows 0d141bd the staged control used a single E press after all rescues. After an ordinary page reload the player was still on the roof objective with exactly the same position, 75 health, four weapons at the same ammo levels, and the same scout vehicle damage. Storage and history failures have CPU coverage. Only disposable test profiles were used. The prompt to find a ladder brings forward an existing clue without changing routes or marking the ladder.
