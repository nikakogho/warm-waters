# Vera bunker: the floor plan, second version

Source: the full plan on screen in V1 (https://www.youtube.com/watch?v=-OGI23Wy-E0) at 2:11, read again enlarged. Scale from its two 90 m² halls (92 and 85): 6.4 x 14.1 m each. Nothing traced: positions were measured by eye and rebuilt as straight rooms.
**[P]** read off the plan, **[S]** seen in a video, **[G]** our guess or invention.

## What the plan says
- Green corridor: straight for about 82 m, then a bend to the north-east for about 34 m [P].
- The three sectors make a **chain**: green, yellow, plant block, beige. They do not close into a loop [P]. But the beige north-south corridor points exactly at the gap between ribs 96 and 91 of the green one, about 14 m of ground away [P]. Our join goes through there [G].
- The room beside the diesel hall is labelled as the **battery room** [P]. The older note could not read it and guessed compressors.
- Order along the green corridor from entrance 3 [P]: small block; 101/100 and 97-99; 96-93 and **92 (dolls)**; 91/90 and toilets; 89-86 and **85 (blackboard)**; 80-76 and 81-84; 72-70 and 73-75; yellow corridor and toilets; 58/59; bend; 67-69; 61-63 and 64-66; Filters 2; two blocked airlocks.

## How it lies under the park
Turned by 180 degrees: the plan's east is our west (-x), its north our south (+z). East of the hatch the slope leaves less than 3 m over a corridor; to the west there are 24 m and more. Order and proportions are untouched. x east, z south, metres, corridor floor 0.
```
 z
  4  T==================== our tunnel, east to x 92 ===>
     | 81-84 | 85    | 00 | 92    | 97-99 | duty+   |  |
     |shut)  | board |shut| dolls | bunks | bunk    |  T0
 18 +=================== C1 GREEN, 83 m ============+A1+S+A2
     |58 |C6 |70 |80 |89 |90-91|CK| 93-96 |101 store|
     |C4 | Y |(E)|(-)|(-)| (E) |  |  (E)  |
     | K | E |                 |19|
     |   | L |  Y33--CP--R8 |22|C |   | R3 control  |CN|11 13|  |Filters 1|
     | F | L |        R7       |3 |===== C5 BEIGE =================== W (blocked)
     |   | O +==== C2 YELLOW ==|  |9 | R5 | CS      |00| 5 | 3 |
     E   W                     |  |  | R4 |
 66                    batteries CD diesel hall
     x -87  -68               -30       -18                    0
```
## Parts
| Part | Ours | Basis |
|---|---|---|
| C1 green corridor, 83.4 x 2.2 m | x -87..-3.6, z 18..20.2 | length and order [P], width seen about 1.6-1.75, widened for play [G] |
| C4, the bent arm, 32 m | x -87..-84.8, z 20.2..52 | [P]; the 63 degree bend is squared off to 90 [G] |
| C6 + C2 yellow corridor, 44 + 36 m | x -69..-66.8; z 62..64.2 | [P]; its slanted middle is squared off [G] |
| C3 beige north-south 25 m, C5 beige west-east 33 m | x -31..-28.8, z 41.3..66.3; x -28.5..4.5, z 52..54.2 | [P] |
| Duty post R1, bunk room R2 | first block, 6 x 11 m | block [P], use and depth [G] (plan: 6.4 x 7) |
| 97, 99 and their passage (98 shut) | | [P], bunks [G] |
| H dolls hall, 6.4 x 14, room 92 | end wall as built | [S][P] |
| J blackboard hall, 6.4 x 14, room 85 | next door but one, toilets between | [S][P]; a few school desks are ours [G] |
| R6 store hall, room 101 | 7 x 11.2 | place [P], store hall [S] somewhere on this corridor |
| 93, 94, 96 and their passage (95 shut) | | [P] |
| 90, 91 | | [P] |
| 70 | | [P] |
| CP passage with Y30, Y33, holding room R8, washroom R7 | block 30-44 | long block with an inner passage [P], cell and washroom [G] |
| Y45 | block 45-55 | [P], reduced to one room and a blocked passage [G] |
| F Filters 2, K compressors | on the arm | F [P][S]; K stands where rooms 61-63 are [G] |
| D diesel hall, R9 batteries and main switch | either side of the corridor's end, behind a hermetic door | [P]; D is larger than drawn (16 x 9 against 13 x 5) for the engines and stairs [G] |
| R3 control room | rooms 14-18 as one | in the beige sector [S]; which room is [G] |
| R4 map room, R5 announcer | R4 = room 7, set back at the end of passage 6 [P]; R5 in front of it [G] | |
| 9, 11, 13, 22, 3, 5, Filters 1 | | [P] |
| 19 and CK, the dug join, 14 m | | 19 [P]; the join and the hole into 94 [G] |
| Blocked entrances: beige end (1, 2), arm end (5, 6) | behind a grille, behind a stuck door | [P], rubble [G] |
| Ladder shaft S | at ventilation shaft 2 | position [P], ladder [G] |
| Escape tunnel A2, T0, T | from the shaft's foot, where entrance 3 is, east to the old headwall | [G] |

Hermetic doors [P] stand between green and yellow, yellow and beige, beige and the plant.
Shut on purpose: 89-86, 80-76, 81-84, 73-75, 58/59, 61-69, all toilets but one, 20, 23. The plan has over 100 rooms; 33 can be entered.

## Ways round
Main way: green, yellow (the cell), plant (the switch), beige (control, announcer). Short way: store 101, its side door, room 94, a hole in the wall, the dug passage, room 19, beige. The dug passage's door to the green corridor is bolted on the passage side; chalk arrows lead out through it.

## Built (exact numbers: ROOMS, DOORS, LINKS, LAMPS in src/world/bunker.js)
33 enterable rooms besides corridors, locks and the tunnel (before: 14); 2229 m2 of floor without the tunnel (before: 1165). Soldiers below: 11 (before: 9); the two new ones walk the west half of the green corridor and the beige corridor.

Drawn room by room (src/world/bunkercull.js): only what can be seen through open doorways from the camera's room, and nothing of the park below the first landing. New rooms need no registering: whatever is drawn while `B.room` is set belongs to that room.
A room's furniture is written once in the coordinates of the first layout and laid down with `place(room, from, to, turn, fn)`.
