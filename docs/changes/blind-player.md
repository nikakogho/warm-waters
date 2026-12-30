# A blind first-time player: the opening (ART-036)

30 December 2026, Full-scale streets, Rebel, revision ca6dfdd (dev build). Tools: `tools/blind.mjs`, `tools/blind-session.mjs`. Pictures, the player's notes and the sealed log: `shots/blind/run1/` (local, git-ignored).

## What this is, and what it is not

- The player was a new model agent. It got generic instructions (keys, mouse, how the tool works, choose Full-scale and Rebel, stop at the first fight) and then only pictures. No source, documents, positions, enemy list, routes or earlier runs.
- **Independent context: yes, by its own account and by its type.** It had none of this conversation. It reported no project instructions, documents or memories. It did see the folder name "warm-waters", a commit-attribution note, and from my text that a fight would come. I cannot inspect its full starting context myself.
- It wrote what it saw and expected with every action, before the action ran (`player-notes.jsonl`). Position, state and alert went to `sealed/log.jsonl`, which it never got. I checked its report against that log and the pictures.
- It is one run by a model, not a person. It moves in bursts of a few seconds and sees a few pictures of each. Its stumbles are leads.
- Aids: the world stands still while it thinks; no sound; the game takes its ordinary 1/60 s steps by its own clock and draws only the player's pictures; mouse movement goes to the game's mouse input because a hidden window never gets the pointer. Between slots the harness pressed the ordinary pause, kept the browser storage unchanged and pressed Continue campaign.

## The run

Five slots of at most 180 s, about 2.5 minutes of game time after the film. No death, no page error, nobody alerted. Every pause saved, and every Continue put it back in the same place.

| Step | What happened |
| --- | --- |
| Menu, briefing, film | Understood who Tako is and what is wanted. Watched most of the film, skipped the end |
| Tag three soldiers | 3 of 3 about 25 s of game time after resuming. Took a pole and a lamp post for men first |
| Get down to the baths | Wanted the gorge, "the quiet one". Map does not name it. Went south, stopped at a wall, turned back, found the gate |
| Clear the quarter | Chose the straight stairs, found out by itself that tall grass hides, followed a rifleman, silent takedown, carried the body away |

**It stopped at a silent takedown, not at open combat.** Nobody shot at it, so this run says nothing about a firefight. It never used or considered the cable, and never went onto a roof.

## Findings, checked

1. **The quiet way exists, but its entrance could not be found.** Nanuli names the wall stairs, the lanes and the gorge, "the quiet one". In this revision the map shows none of the names (0020-0022) and there is no sign at the fork (0036-strip). The player guessed the direction right and went south.
2. **It gave up about 10 m from the entrance.** At (-129, 28, 98) a tower, the fortress wall and a red house close round the player while the minimap draws a road on (0028-0030). The way goes round the other side of the house: 37 m on the walk graph, by (-136, 84) to (-137, 30, 102), then along the slope above the gorge to (-51, 11, 122). It cost most of a slot.
   *Correction: the first version of this report (9f91866) said the gorge was not a walkable way down. That was my error: I had measured to the gorge floor, which is reached only from below, not along the path above it.*
3. **The gate is easy to run past.** Coming off the steps the player looks south along the wall; the arch is on the left. The star points through solid wall. Once faced, the gate explains itself at once (0035).
4. **The hop off the church wall hurts more than it looks.** From about y 45 to 38 it cost about 36 of 100 health, before the first soldier. The player did not know it stood on top of the wall. Health came back only to 75.
5. **The briefing and the task differ.** The briefing says to find the cages before going down; the task is only to tag three soldiers. It never knowingly saw the cages.
6. **A tagging click that misses says nothing** (0016). Part of this is ours: the wheel, so the zoom, was missing until the next slot.
7. **The map opens on the whole city**, and the first K goes to Betlemi, not to the player.
8. **Overlaps:** the carry prompt covers a distance label (0046), the star covers a soldier marker (0047), distance labels lie on the district name (0028-0030).
9. **Smaller:** Story and Rebel are both filled red (0003). It was not sure whether it was crouched in the open. "Move the mouse to look" came back after each Continue, which players who save and return will see too.

## What worked

The briefing, the film and Nanuli's lines (it quoted three of them); the view from the church and the gate framing the baths; the picture tips; tagged men glowing through bushes. The chain tag, watch, hide, follow, take down, carry worked the first time and was its favourite part.

## Not the game

- Its belief that slot 1 had not saved: my tool handed out the first slot's old menu picture again. The save was there. Fixed.
- Three shots into the wall: menu clicks sent blind after that same picture.
- Six slots in its own report are five in the log, for the same reason.

## Suggestions, not done (no game file was changed)

- Main has already answered most of this since ca6dfdd (588c535 and others, compared at 52c9878): the map names "Gate · Wall stairs", "Mosque lanes" and "Gorge", draws the fortress walls, opens on the player during the descent, and the mouse reminder no longer returns after a Continue. "Gorge" stands at (-138.5, 93.5), by the entrance the player missed. The player has not seen this version; whether it helps is untested.
- What remains is the view on the ground: from the lane, nothing shows that the way goes round the red house.

No difficulty change is suggested. Not covered: open combat, cable, roofs, sound, other difficulties. The final fix to `tools/blind.mjs` is only syntax-checked.
