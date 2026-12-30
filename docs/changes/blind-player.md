# A blind first-time player: the opening and the first fight (ART-036)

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

No difficulty change is suggested. Not covered in this part: open combat, cable, roofs, sound, other difficulties. The fix to `tools/blind.mjs` passed the smoke check below.

# Part 2: the same player, on to an open fight

**Context.** The same agent, resumed with its own memory of part 1 and nothing else about the game. New to it were tool facts only (wheel, two mouse buttons together, 700 mouse counts = 88 degrees) and a new stopping point: a real open fight that is decided. It says itself that this made it choose the loud way sooner than it would have. It opened no other file.

**Harness check first**, separate storage, two slots back to back: turning returns to the same heading; one second of W is one second of game time; binoculars, zoom, aim, one shot, pause work; a second slot call while one runs is refused; a new slot straight after the old one gives a new picture.

**Build.** Game code of ca6dfdd, as in part 1. Main at 52c9878 differs in the area played by the map labels and drawn walls, the coping of the overlook, new ground paint and verges, the linen hatch, the quay and the river side, trees, and HUD timing. I compared the source, not the two builds side by side. Main's baked walk graph (nav-6a5ba73f) was used for the route checks.

## The run

Nine slots. No page error. Quiet play saved at every pause; pausing in combat did not save, as the code intends, so slots 7 to 9 began again at the last quiet save, about 20 seconds of game time lost each. The player understood this only as a guess.

| Slot | What happened |
| --- | --- |
| 1-3 | Looked for a way through the house row to two captives and the south alarm, did not find one. Took a sight, a rocket launcher, papers |
| 4-5 | Round the screens, north alarm cut, Zaira freed, unseen all the way. First skill chosen |
| 6-9 | Opened fire with the rocket launcher from about 65 m; the same fight four times; killed at the checkpoint in the fourth |

The fight, over four tries: one kill (rocket), no rifle hit it could see, health 100 to 43 in about four seconds in try 1, 82 and 84 left in tries 2 and 3, dead in try 4 after running into the open: 59 on arrival, dead 2.4 s later. "Rifle, 6 m, ahead". It called the death fair.

## Findings, checked

1. **The way to the first two captives was not found, two slots lost.** It exists: on the walk graph it leaves the street at about (-41.5, 8.4, 17.5), by the blue house, and runs east to the lower street; 55 m to the south alarm. The player stood 2 m from it (0071, 0072), saw blue wall, a green post and a dark opening, and left. What exactly hides it on the ground I have not looked at in the game. The markers point through the house fronts and do not help.
2. **Two badges contradict each other.** The centre says "Spotted" while the one at the top right says "Hidden" (0108, 0126, seen in the pictures). The first follows the soldiers' alert, the second the city's search. The player did not know which to trust.
3. **Marker texts lie over the target in the sight.** "Clear the quarter" and "Free captives at any time" stand in and around the sight while aiming (0102, 0110). Its worst reading problem in the fight.
4. **It lost more than half its health to someone it never saw** (0102). It knew the direction only. It may have missed a flash between two pictures.
5. **The rifle, and slots 3 and 4, are never introduced.** A sight for a rifle it did not know it had was the first sign.
6. **The takedown tip came one takedown late** and with nobody near (0075).
7. **"Nice evening. Lovely river."** is said at 08:29 in the morning (0074).
8. **Reported, not checked:** markers change to another captive without a word (0074-strip); the paper note covers part of the right side for long; Zaira's apron balloons while she sits (0081); rain is announced before it is seen; no sign of a rifle miss at 70 to 90 m.
9. "Move the mouse to look" after every Continue: already gone in main.

## What worked

The alarms: the paper, Nanuli and the bells explained them, and then it happened as told. Freeing Zaira, with the tablecloth line. Overheard soldiers, who made it hesitate to shoot. Zoom and tagging with Nanuli's remarks. Being discovered is "easy to read and exciting". The death screen.

## Do not read into it

- **Its shooting.** It aims by arithmetic from still pictures at men who move. Nothing here is evidence about weapons or difficulty, and no change is suggested.
- The rush in try 4: the slot clock was part of it.
- Getting stuck in one corner (0064-0066): partly its long blind moves.
- The cable was never seen as a way, in 14 slots. One model player; a lead, no more.

Not covered: reinforcements arriving, the campaign after the death reload (the slot ended on the loading screen), sound, roofs, other difficulties, and the same start on main with its new labels. A new player would be needed for that last one, since this one now knows the quarter.

## Part 3: a second, fresh player on f58ed2c (run2, 2026-12-30)

New agent, same neutral instructions, not told that a fight would come. Known beforehand: the folder names and the briefing. 10 slots, 127 frames, no page error. Game files identical to f58ed2c. "Checked" means I compared the claim with the pictures, the sealed log or the source.

**How far it got.** 3 of 3 tagged, cable ridden, north alarm cut, Zaira freed unseen. Then three fights with the first rifleman up the street: fled at 25 health; killed him; killed him again after a reset. 14 left, papers 1 of 5. It stopped because I asked.

**Better than the first player:** it saw the cable by itself right after tagging and rode it (first player: never in 14 slots). One player each, so no proof of what did it.

### Limits of the setup, not faults of the game
- No sound: no direction of fire, no hit sounds. Mouse movement is sent blind and seen a moment later, so moving men are hard to hit. Do not read hit rate or difficulty out of this run.
- A fight may span two turns only. Fights 1, 2 and 3 were each cut off at the end of the second turn; after 1 and 2 it went back to the last quiet save (223 and 268 s old by the clock) and lost the kill, the ammunition and the red dot. That rollback came from the test slot boundary. The game correctly refused to save during combat.
- Holding worked in all three fights: position, heading, health and phase identical.

### Findings, most important first
1. **Crossbow holdover.** Shots 0080 and 0109 did not drop a moving rifleman. A separate controlled check in `tools/test-bolt-aim.mjs` used a stationary soldier on the Full-scale map. All 16 sight rays intersected the target before firing. The test recorded impact locations instead of applying damage. At each distance, one shot with the bead at 1.62 m hit the torso. These are the other twelve shots.

   | Distance | Bead on chest (1.30 m) | Bead on belly (1.05 m) | Bead on hips (0.90 m) |
   |---|---|---|---|
   | 10 m | body | body | body |
   | 16 m | body | body | leg |
   | 22 m | body, at 0.81 m | **leg**, at 0.57 m | **miss** |
   | 25 m | **leg**, at 0.69 m | **miss** | **miss** |

   At 25 m a bolt aimed at the chest struck about 60 cm lower. A leg hit would take 78 of a rifleman's 100 HP. The brief hit mark was absent from sampled frames. A real bolt hit emits `weapon:hit` in src/weapons/ballistics.js and src/ui/reticle.js displays it for 0.2 s or 0.34 s on a kill. We cannot tell whether those two original bolts missed or hit a leg. The player also found that the bead and red fletching resembled a distant figure (0108).

2. **Raised pistol and rifle cover the target at 18 to 25 m** (checked in 0083, 0092). The red dot and the carbine's scope solve it, but the player met the red dot by luck and tried the carbine only at the very end, where it killed with one shot (0119, 0120).
3. **Every open fight brought the south alarm** (0055, 0091, 0120), and the player never saw who rang it or found a way there. Evidence only, no change suggested: difficulty is the owner's decision.
4. **Falls beside the flat roof and the wooden stair:** 100 to 58 health (0034, checked), 100 to 48 (0070, checked). Partly long key presses. No rail or edge warning at the open landing.
5. **Zaira runs into the line of fire** right after being freed (0047, checked).
6. **"Zaira marked a shortcut, Kiacheli, 2.5 km [M → F]"** (0043) meant nothing to a player who has never opened the map.
7. **Difficulty menu:** Story and Rebel both filled red (0003, checked). Codex is already on it.
8. **Quitting in the opening saves nothing:** all choices again, then it skipped the rest.
9. **The gap between brick house and pale house** looks like a way through and is not (0090).
10. **Stretched ground texture** at the church wall near (-122.8,44.5,15.6) (0024, checked); it was taken for wooden stairs. Codex's terrace check may cover it.
11. Nanuli names three ways down, not the cable. The cable's prompt appears on one side of its frame only. "1 X" beside the grenades is never explained.

**Liked:** the cable ride, binocular card, tagging, "They always blame the cat", hiding until the guard gave up, the scoped shot, the city view.


### Follow-up in 9557007

The player saw the earlier build. Separate packaged checks now cover a single active difficulty card and real E rescue with aimed fire discipline at the position of frame 0046. CPU tests cover the revised message explaining the new footpath. The stripe on the terrace is fixed. The lower stair and upper lip have different wear now. The lip remains 36 cm high and can still be stepped over accidentally. No sight, alarm or damage changes.

For the next play session, compare how quickly a player learns bolt drop and where to find optics, then check whether the gap at 0090 still looks passable at human walking speed. Bring sound and continuous movement to any conclusions about combat difficulty. For frame references on the development machine use the sibling Claude checkout at shots/blind/run2/frames. Recordings and the sealed trace are local only.


### Scavenging and first aid in run2

In 0099 the observer had 50.5 HP and a prompt to take a rifle. The next view showed a gain of 18 rifle rounds, from 27 to 45, and offered a red dot sight. This establishes that the observer could replenish ammunition. It does not isolate the E press from walking over the drop. Both can collect rounds for an owned gun. E also selects the weapon.

On another attempt the observer recognized the green box with a red cross in 0121, tried too far away in 0122 and approached again. After pickup and H, 0123 showed 89.5 HP. No new scavenging prompts, extra supplies or changes to healing were needed. The sight was a chance discovery. A future session can check whether someone can intentionally find one from a different approach.
