# Betlemi Pump House, Sololaki

2026-12-31, branch claude/pump. Optional; nothing in the story asks for it. The water works are invented. Nothing of it lies in or under a church.

## What the player gets
From the foot of the Lermontov stairs a gallery now leads east under Sololaki, forks to a stair below the detention yard, and ends in an old pump room. Behind the room a last stair goes up to the Betlemi road.

- Three men (as in the West Clinic): a rifleman in the hall, one on the pipe walk, an officer in the office. Existing kinds and settings.
- Loud way: past the hall. Quiet way: a culvert, crouched, from the west lobby to the office. It stands under water, and wading is heard.
- Wheel in the west lobby, hold E 1.4 s: the culvert drains in 4 s, stays dry for 90 s, fills in 6 s. The needle in the hall drops and the hall rifleman goes to look at it.
- Soldiers cannot enter the culvert. When they search the house, one looks into each end; a man alone takes the ends in turn.
- A call for help takes 3.5 s. The telephone box on the west wall cuts the line but draws guards.
- Tap register in the office, hold E 3 s: 150 XP, up to two unknown sites on M, Sololaki first. It opens the main valve: the street tap on the Betlemi road runs from then on.
- The shutter below the lower stairs is chained until Two Cups is finished. A plank screen hides that door from the post across the road.
- Saves keep the register, the cut line and the men. The water is always up again after loading.

## Where
| | x, z | floor y |
| --- | --- | ---: |
| Upper stairs, below the yard | -561, -252 | street |
| Fork | -602, -266 | 3.4 |
| Pump room, 32 x 22 m, middle | -500, -213 | 2.2 |
| Shutter | -485, -184 | 4.15 |
| Lower stairs, Betlemi road | -489, -198 | street |
| Street tap | -485.1, -195.8 | street |

Code: `src/city/subsurface-pump.js` (geometry, water, signs), `src/city/pump-house.js` (men, water cycle, search, register, state), `src/city/subsurface-kit.js` (three small helpers taken out of the clinic's geometry file, which now imports them).

## Changed elsewhere
- `side-routes.js`: the last points of the `yard` path moved about 1.5 m north; it ran through the new upper stair house.
- `chapters.js`: `finished(id)`, read only. `trespass.js`: handling the machinery counts as a hostile act; bunkers stay outside the shout-first rule as before.

## Numbers
| | before (9d64d37) | after |
| --- | ---: | ---: |
| Whole survey, streamed detail | 16,352,252 bytes, 263,746 triangles | 16,710,116 bytes, 269,518 triangles |
| Whole survey, resident | 16,063,084 bytes, 245,802 triangles | 16,280,952 bytes, 249,320 triangles |
| Collider triangles | 128,451 | 129,601 |

The 8e6 byte budget is tested on the street frontage alone (6.94 and 7.19 million bytes) and the 115,000 triangle one on the road ribbon; both tests pass and neither counts the pump house.

## For the owner
1. Wading: a crouched step in water carries only 2 to 3 m in the game, so nobody would have heard it. Here each one carries 9 m (about 5 m through the brick). This is a difficulty value, for this site only. Keep it?
2. The six defaults in docs/QUESTIONS.md are built as listed there.
3. The quiet entry needs patience: until both men in the hall have their backs to the lobby the bot waited about 40 and 160 s going in, and up to about 3 minutes coming out. Of four bolder crossings with the present walls two were seen. Patient enough, or should it be easier?

## Seen in the game
`tools/test-pump-walk.mjs` plays with the normal keys, guards and damage live; pictures go to `shots/pump/`. Granted: free roam, a start on the pavement, Two Cups in the last part, immunity in the loud and lower parts.

- Quiet, from the street and back: wheel, culvert, officer taken down from behind, register, culvert, gallery, save. No sighting, no damage. On the way back the culvert was full again and he waded while the hall man was away. With the present rounds it worked on the first try in both launches.
- Loaded there twice: place, register, dead officer and full culvert were kept.
- Loud: seen in the lobby, the call went out about 3.5 s later, he hid in the water; within 6 to 9 s one man stood at each end looking in.
- Lower stairs: line cut first, then through the open shutter to the road, past the running tap, and back; the shutter then reads "Chained shut". With the line cut both guards fought and no call went out.
- `tools/test-pump-look.mjs`: both doors, trunk, fork, hall, gauge and culvert wet and dry, office, maps.

Fifteen quiet tries failed before the first clean ones, and why:

| Tries | Cause | Kind |
| ---: | --- | --- |
| 3 | wheel and register could be seen from the rounds | layout: niche, desk moved, map case |
| 3 | bot waited in the culvert mouth, in the officer's view; anywhere west of x -499.5 nobody sees him | bot |
| 2 | crossed the lobby as the pipe-walk man turned to it | bot |
| 1 | left the office with the hall man at its door | bot |
| 1 | reload picked up the try before, officer already dead | test |
| 5 | waited 300 s for a safe lobby: rounds of 17 and 18 m kept opposite step | layout: the pipe-walk round is now 14 m |

Also fixed from pictures and runs: black pumps and dial, glowing water, unreadable map labels, and a chain notice that showed only right against the shutter.

## Not proven
- A person has not played it. Sound was not listened to, frame rate not measured.
- The lower stairs were not walked quietly, and not from a game where Two Cups was really finished.
- Navigation ends north of the Lermontov stairs, so soldiers cannot walk round to that end. As before.
