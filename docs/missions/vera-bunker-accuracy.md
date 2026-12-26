# Vera bunker: closer to the real place

For the builder. Compared 2026-12-26: `src/world/bunker.js` on branch `bunker` (31bf7dc) with two videos of the same bunker, watched as muted stills.

- **V1** = https://www.youtube.com/watch?v=-OGI23Wy-E0 (33:13, headlamp, minimap on screen). Whole video re-checked at 9–15 s steps for this note.
- **V2** = https://www.youtube.com/watch?v=Csycp0Bqdi0 (5:45, a morning-TV report; the bunker is 0:05–5:18, the rest is studio). Checked at 2.5–3.5 s steps.
- **[S]** seen in a frame, **[P]** read off the plan in V1 at 2:11, **[G]** our guess or design. Sizes are never given in the videos: all metres are estimates from people, doors or the plan. Hex values are base colours for our textures, guessed from frames lit by a headlamp.
- Look, do not copy: no frames, plan, logos, brand boards or real lettering in the game.
- Coordinates and room ids as in `vera-bunker.md` and `ROOMS` (x east, z south, corridor floor 0).

## The three findings

1. **The owner's wall is in this bunker.** V1 13:28–13:35 and V2 4:12 show the same two dolls on the same wall full of holes [S]. The minimap in V1 puts it in **room 92**, 90 m² [P]: a long vaulted hall with a low stage at the far end, the dolls high on the end wall. The red star and brass ornament are not visible in either video; they appear only in the photo, so probably came later [G].
2. **The blackboard is next door but one.** Room **85**, also 90 m² [P], is the empty vaulted hall with a three-leaf blackboard (V1 11:04, V2 4:08) [S]. Neither video calls either room a classroom. Our classroom joins the two.
3. **We have the plan idea right and the surfaces wrong.** The real rooms are vaults, ours are mostly flat with beams. The real ducts are one fat grey pair in the middle, ours are thin, green and at the sides. The real place is dull, wet and peeling, ours is clean and bright teal.

The plan [P]: the straight part of the green corridor is about 80 m (scaled from room 92 = 90 m², so ±15 %; ours is 48 m). Blocks about 6.4 m wide and 14 m long stand across it on both sides, one every 8 m or so. V2's description says over 1500 m, 135 rooms, 50–70 m deep: not confirmed. Printed room numbers on the plan end at 101, with some rooms unnumbered.

## Changes, most important first

### 1. New room H: the wrecked classroom
Full layout below. South of C1, x 52.4–58.8, z 20.5–33.7, door d27. Real shape: a 90 m² rib with its door in the short end [P]; ours is 84 m². Touches no guard route.

### 2. Vaults instead of flat ceilings with beams: R1, R3, R4, R5, R7, R8, R9, F
- **Seen:** plain round vaults in nearly every room: V2 2:21, 3:36, 4:08, 5:00; V1 8:36, 13:28, 17:39. The end wall is a white half-moon.
- **Have:** only R2 and R6 are vaulted. The rest have a flat slab and a beam every 2.6 m.
- **Build:** no beams. Use the spring-height value R2 already has (9th entry in `ROOMS`): **1.7** for R1, R4, R5, R7, R8; **2.1** for R9 and R3, which have a side door or tall cabinets at the side walls. Crown 3.2 in R1, R4, R5; others keep their height. Leave the strip lamps at their present height, hung on two thin rods, so the light bake stays as it is.
- **F** needs a vault along x (spring 2.15, just over doors d19 and d20; crown 3.8, both above corridor level). The brown ducts at y 2.72 would go through it at z 27.6: see 11. The code always runs a room vault along z, so it needs a direction flag.
- **R3** is 10 m wide, wider than any rib. Make it two vaults meeting on a beam at x 20.2, over the present partition, with two 0.3 m columns at z 12.5 and 15.5. Keep the opening south of z 10.7: control2 and door d7 use it.
- **Fix with it:** R2 springs at 1.8, but side door d5 is 2.0 high, so the vault cuts its top 20 cm (read from the code, not checked in game). Set R2 to 2.1.
- Leave D and K flat: their pipes would go through a vault, and D's ceiling is not readable in V1 20:28.

### 3. One fat pair of grey ducts under the crown: C1, C2
- **Seen:** two round sheet ducts side by side in the middle, about 0.5 and 0.35 m thick, silver-grey, with bands and joints; thin cables and rusty pipes along both sides (V1 6:30, 10:15; V2 1:43, 2:31).
- **Have:** two thin ducts (0.30 and 0.26 m) at the sides. `DUCT` is grey-beige, but the metal texture makes it olive green.
- **Build in C1:** radius .24 at z 18.95, y 2.30, and radius .17 at z 19.45, y 2.32. Lowest point 2.06, so nobody hits it (player 1.78). Joint band every 1.5 m, hanger straps to the vault every 3 m. Should read as `#8a8e94` when lit: try `L.metalWorn`. In C2 the same with z 4.85 and 5.35.
- **Keep** the fallen piece at x 26–29.2: its collider and two cover points stay where they are, only the duct above moves.
- **Fix with it:** the two thin pipes at y 1.62 and 1.72, z 20.13, run from x 10.4 to 43 straight across doors d19, d20 and d21 at face height (read from the code). Raise them to 2.12 and 2.2.

### 4. Corrugated corridors: green and ochre
- **Seen:** long stretches lined to about 2 m with vertical corrugated sheet. Dark green in the green corridor (V1 10:15, V2 2:33), **ochre-brown** in the yellow one (V1 17:00, V2 2:53, 4:39), beige in the third sector (V1 24:09).
- **Have:** C1 all plaster. C2 dark green sheet with a yellow line.
- **Build:** C2 sheet ochre `#8a6420`, rust `#5a3413` at the bottom, top edge at 2.0 with a cream timber strip `#b8ad86`. C1: plaster from x 8 to 32, dark-green sheet `#24452c` from x 32 to 56, change marked by a cream timber post. C3, C4 stay plaster.
- **Gain:** the player always knows which corridor this is, even by torch.
- **Keep the green line in C1's plaster half**, but dull and broken (`#4f6b4e`, 25 % missing). It is not in the videos, but the proposed photo of Nanuli's son shows a wall with a green stripe.

### 5. Dirt, damp and duller paint: everywhere
- **Seen:** the lower paint is off in hand-sized flakes over a third to half of the wall; brown tide marks up to 0.5 m; black mould at the foot; white bloom; paint hanging in curls (V2 0:43, 1:43, 3:31; V1 6:30, 18:31).
- **Have:** clean paint with a few large, sharp-edged patches of bare plaster and strong teal.
- **Build:** three layers: small flake holes (3–15 cm, dense below 1.2 m), a dark wet band 0–0.5 m with an uneven edge, vertical runs below pipes. Curls as small cards only in H, P and R7. Colours in the table below. Rooms the soldiers use (R1, R3, R5) get about half the damage.

### 6. Doors: cream timber with horizontal boards, open and askew
- **Seen:** cream-ochre doors with wide pale frames, some double, some of six or seven horizontal boards, many ajar, off a hinge or leaning on the wall (V2 1:51, 2:21; V1 6:30, 8:18). Often a small opening window beside the door (V2 2:23, V1 0:21). Steel doors are pale and rusty with rounded corners (V1 3:52, V2 4:31).
- **Have:** ours look dark olive in the shots although the code asks for cream; the texture darkens them. Dark red padded doors at R5.
- **Build:** wood leaf `#a89f72`, frame `#c2b98f`, 12 cm wide, six horizontal boards. Steel `#a89c84` with rust at the edges. Board window 0.5 × 0.5 m, sill 1.25 m, beside d3 (R1), glass out: the duty man can hear and be watched through it [G]. If that upsets the stealth balance, close it with a board.
- No door moves: ids, positions and swing sides d1–d26 stay.

### 7. False ribs: make 15 rooms feel like 100
- **Seen/plan:** a door every few metres on both sides and a corridor that vanishes in the dark (V1 9:30, 10:15) [S], ribs every 8 m or so [P].
- **Have:** C2's north wall is 48 m long without one door. Both corridors end in plain walls.
- **Build:** closed doors with nothing behind them, 2 cm proud of the wall.
  - C2 north, x 15.5, 21.5, 28.5, 36.5, 45.5. The one at 28.5 stands 12 cm open on a black niche 0.6 m deep. Raise the pipes along that wall (y 2.0 and 2.1) over the frames, to 2.2 and 2.28.
  - C1 south, x 39.5 and 48.5.
  - One each with a chain, a crossed plank and a bent handle; the rest bare. No prompt.
- **Corridor ends:**
  - C2 west: opening behind a fixed grille at x 7.85, then a dead stretch **W**, x −3 to 7.7, z 4–6.2, no lamps, water, rubble at the end.
  - C1 east: steel door stuck 20 cm open at x 56.15, then **E**, x 56.3–64.3, z 18–20.2, a bend blocked by a fall of brick.
- **Important:** build these as fixed geometry with a collider, **not** as `DOORS` entries. Guards unlock and open any door on their path. Do not cut openings a guard could walk through.

### 8. A block of small rooms: new passage P
- **Seen:** the yellow corridor's ribs are split by an inner passage barely wider than a person, with cream frames left and right and turquoise paint in curls (V1 18:31, 31:40; V2 3:31, 4:43) [S, P].
- **Have:** nothing narrow.
- **Build:** P, x 27.8–29.2, z 20.5–27.5, height 2.6, flat. Door hole d28 at x 28.5, z 20.35 (width 1.2, no leaf). Three frames each side at z 22, 24, 26: five closed, one open into a cell 1.6 × 2 m with a desk and chair (x 26.4–27.6, z 23–25; F ends at x 26). End: planks and a cupboard on its side.
- A hiding place one step from the fallen duct. Check that C1's search spots still work; no route changes.

### 9. Floor: wet, brown, with side gutters: C1, C2, C3, F
- **Seen:** brown wet film with darker edges, narrow gutters along the walls, a raised middle strip in places, duckboards, bits of paint and paper everywhere (V1 6:30, 9:30, 13:05; V2 1:43).
- **Have:** an even brown floor with some oval puddles.
- **Build:** gutters 0.18 m wide, drawn dark, no step, so the walking surface stays flat. Middle `#5a5038`, edges `#2a2618`. Puddles long and following the gutters. Litter thick at the walls, thin in the middle 1.2 m. One slab ajar over a square pit with rungs at x 41, z 19.0 (V1 12:28), 0.7 m wide; the walking surface over it stays a flat collider, so nobody falls or trips.
- Optional sound rule: gutters splash louder than the middle. Tell STEALTH first; the yellow man's route is on the middle.

### 10. Control console: one long three-part bench: R3
- **Seen:** a single bench about 3 m long in three slightly angled sections; upright panel with rows of small square keys, white, yellow, green, a few red; shelf-like desk covered in fallen paint; two pedestals below (V1 29:10–29:55, 32:05; V2 3:27). A second one has a red-brown timber side (V2 2:56). Behind it a dark gridded board with a thin red wandering line, standing on the floor (V2 3:41–3:53). Black dial telephone, thick ledger (V2 3:08, 3:56).
- **Have:** three separate desks with bright green fronts and white chairs, molecule-like red diagrams.
- **Build:** push the three desks together into one shallow curve at x 24.1, z 10.4–13.4; panel `#4f6f72`, base `#8a8672`, keys mostly dead, about 12 lit while the power is on. Board: one wandering red line and thin pale grid, no node dots. Line `lines`/`keys` atlas cells: less contrast.
- **Keep** `hot.console` (22.5, 11.9) and `hot.desk` (24.1, 11.9). The three cover points at x 23.1 move with the desks: re-check control1's cover.

### 11. Filter hall: stacked mustard drums and one big red-brown box duct: F
- **Seen:** a row of eight or so drums, two high, ribbed, mustard, each with a red-brown elbow on top; beside them a waist-high square sheet duct with bolted flanges and a round fan housing; a frame with six to eight round green filters and green pipes; a blue-grey cabinet; peeling handrail (V1 6:57–7:51; V2 2:09–2:13).
- **Have:** nine slim columns in two rows, one round brown duct overhead on each row.
- **Build:** at the same nine points two drums each, radius .36, 0.85 high, `#a68d35`, three ribs, elbow `#6e3a24` into a header duct of radius .2 at y 1.9 on each row, in place of the two at y 2.72. Box duct 1.1 × 0.9 m, `#8a4a2c`, x 14.5–18.5, z 26.1, with a fan housing of 1.5 m at its west end in place of today's box. Green filter rack 2 × 2 m, `#4d8a55`, in place of the grey cabinet at x 25.4.
- Column colliders and the four cover points stay. The box duct is new cover: check the walk from d19 to d20.

### 12. Gate, wire and chalk arrows: C3
- **Seen:** a gate of white-painted reinforcing bar with loops of wire, an arched opening behind it, a pale steel door, and thin white chalk arrows on the green walls, all pointing to the same opening (V2 4:23–4:33).
- **Build:** the gate in C3 at z 12, open, flat against the wall (no collider in the way; C3 is a link between both corridors). Chalk arrows at 1.4 m height in C1, C3, C2 that lead from the ladder to the escape tunnel. Never explained. Works as a guide by torch for players without the map.

### 13. Black walls near the way in: S (lowest 6 m), A1
- **Seen:** the entrance stairs and lobbies are black with big white patches where paint fell off, or the reverse (V1 0:16, 3:42; V2 0:37); ochre lime crust running over edges and steps (V2 1:31, 5:13).
- **Have:** plain grey concrete.
- **Build:** black `#17181a` over dirty white `#b9b6ab`, 50:50, large torn edges. Lime crust `#b08a4a` as thick drips below the hatch gratings and on the two stairs in F. Strong first impression at the ladder's foot, where the found map hangs: keep the map's own patch of wall white.

### 14. Diesel hall: hose and hood over the engine: D
- **Seen:** engine blue-grey and rusty with open valve gear; above it a flexible grey hose about 0.4 m thick ending in a pale cone hood; a round pan with holes on top of the gauge box; typed sheets hanging on wires; a blue 2 m cabinet; a cream ribbed block like a radiator (V1 20:28, 22:25).
- **Have:** saturated green engines, a smooth brown exhaust.
- **Build:** engine `#66716c`, rust `#6a3f28`, generator `#4a7476`. Hood: cone 0.7 → 0.4 m, `#b9b4a0`, 0.4 m above each engine, hose to the wall in place of the brown pipe. Cream ribbed block at (39.2, 31) instead of the brown box. Valve, engines and engineer's route unchanged.

### 15. Stores: heaps, not only shelves: R6, C2
- **Seen:** rooms knee-deep in burst paper sacks and small pink and white packets (V1 8:18, V2 2:21); table of gas masks, olive filter tins, glass ampoules, cardboard (V2 2:36–2:51); green crates and paper bundles (V1 14:11).
- **Build:** heap 1.6 × 1 × 0.7 m in R6's north-east corner (x 39–40.6, z 6.7–7.7; the shelf begins at z 7.8), burlap `#8f7a52`, packets `#b8707a`. Gas-mask table 1.6 × 0.8 at (35.6, 12.6). No readable real labels.
- Leave 1.4 m free to the quiet door d13 and the stores guard's spot (39.6, 13.4).

### 16. Tanks in a niche: C1
- **Seen:** arched niche with two rusty turquoise-and-ochre tanks lying one above the other, thin valves and pipes in front (V1 5:52).
- **Build:** C1 south, x 10.2–11.6, 1.2 m deep (z 20.2–21.4), arch 2.1 high, rail across. Tanks radius .42, `#8a7a3c` flaking to `#5f8f8c`. Free ground: F starts at x 12, and the found map (x 8.8–10.0 on the same wall) stays where it is. Start the thin wall pipes at x 11.8 instead of 10.4.

### 17. Furniture: brown bentwood, cabinets in rows, things on their side
- **Seen:** brown-red chairs with curved backs, bare tables, low white cabinets left standing in rows, tipped cupboards, wooden frames (V1 13:39, 17:26, 9:12; V2 5:00).
- **Have:** bright white chairs, tidy rooms.
- **Build:** chair tint `#6e4a34`. One toppled chair or cupboard in every room that soldiers do not use. Red carpets on R5's walls are not in either video: keep one behind the desk because it explains the dead sound, dull it to `#5a2f28`, remove the others.

### 18. Signs: small enamel plates, not big red letters
- **Seen:** small dark plate with pale letters high on the door (V2 1:51), a diamond plate with an orange number on blue (V2 4:36), typed sheets in window frames (V1 0:21), red-brown stencil only on a cabinet door (V1 18:44).
- **Have:** red wall lettering up to 0.7 m, clean.
- **Build:** plate 24 × 10 cm, `#16203a` with cream letters, at 1.75 m on the leaf of each named room, Russian over Georgian. Diamond 18 cm numbers on the door frames, high and with gaps (58, 61, 63, 64 …), so there seem to be more rooms. Keep the stencils "Exit" and "Diesel", 40 % smaller and half worn: players need them.

### 19. Lamps: the old ones are dead, the working ones are the soldiers'
- **Seen:** no working light in either video. Old fittings: open double-tube fittings in pairs on the vault, some hanging by one end (V2 4:08, 3:18; V1 13:39), bare bulbs on long flex (V2 2:23).
- **Build:** dead double tubes in H, F, R7 and P. Where our lamps burn, a visible newer cable `#1c1c1c` with a work lamp clipped to the duct. Same positions, strengths and count: no change to light pool or stealth.

### 20. The found map shows more than we built
- **Plan:** three sectors, ribs on both sides, five entrances [P].
- **Have:** `drawPlan` draws only our rooms.
- **Build:** on the paper only, 14–18 pale ribs 6.4 × 14 m, no doors, on both sides of C1 and C2 beyond our rooms, and dashed corridor on past W and E. Draw our own arrangement, do not trace the real plan. H is on it as "Учебная комната / სასწავლო ოთახი"; P and the falls are not, since they changed later.

## Room H in detail

Real parts: vault, stage, dolls, holes, heap, cabinets (room 92), blackboard (room 85), everything on the wall below (owner's photo). Desks, and joining the rooms, are ours.

**Shell**
- `H:[52.4,20.5,58.8,33.7, 0,3.3, style,1.5]`. Vault along z, spring 1.5: a standing player fits right up to the wall (1.78 m at 0.32 m from it). Ends at 33.7, so the light volume (z up to 34) needs no change. 0.4 m of wall to D.
- Door `d27`, H–C1, x 54.5, z 20.35, width 1.2, wood, closed, opens into the room. It lies straight ahead when you come down C4: from the yellow corridor the torch falls on it first.
- Dado green `#1f4a38` to 0.95 (in the real room it is low), white-grey `#b5b0a6` above. No line. Both lamps dead: two double tubes along the crown, one hanging by an end. No emergency lamp. The torch does the work.
- Stage: full width, z 31.5–33.7, 0.18 high, dark boards `#4a3a2a`, one broken through.

**Things, from the door inwards**

| x | z | what |
|---|---|---|
| 56.9 | 20.56 | Blackboard on the end wall beside the door, seen on turning round: three leaves, together 2.4 × 1.0, bottom edge at 1.0; the right leaf hangs from one corner. Smeared chalk only, no words |
| 53.2–54.0 | 23–27 | Three low white cabinets in a row, 0.45 × 0.45 × 0.9, one fallen |
| 55.0–58.2 | 23–30 | Six double desks (1.2 × 0.5 × 0.72), green-grey `#5f7466` tops on brown frames: two on their side, one snapped in the middle, one without legs at one end, two standing |
| 54.6–57.0 | 25–30 | Eight chairs, four broken, two stacked |
| 58.0 | 28.5 | Heap of exercise books and paper, 1.6 × 1.2 × 0.4, one striped cloth |
| 53.2 | 32.4 | Empty wooden box on the stage |

Keep a clear line 1.2 m wide from the door at x 54.5 to the stage, for the nav grid and for the sight line to the wall. The two standing desks and the cabinet row are cover.

**The wall** (south end, z 33.7, facing the door). Scale from the photo, assuming the dolls are about 0.4 m tall; the height over the stage in V1 13:28 agrees. Origin: on the paint line, 0.95 above the stage, x 55.6. Offsets are right (+) / left (−) as you look at the wall, up (+) / down (−), in metres.

| What | Offset | Notes |
|---|---|---|
| Doll 1 | −0.08, feet 1.15, top 1.52 | dark-brown curly hair, face and arms blackened, leans with the head to the left |
| Doll 2 | +0.09, feet 1.22, top 1.62 | dirty-blond curls, both arms raised; tied to the first by a short wire at hip height |
| Star | tips in drawing order (−.72, 1.06) (−.29, .81) (−.83, .76) (−.43, 1.08) (−.56, .58), back to the first | five straight strokes of red spray `#b3202c`, 4 cm wide, soft edges, thicker blobs at the tips; one tip down, crooked |
| Holes | about 45 | grey craters 2–5 cm, white chipped rim; densest from (0, 1.2) down to (+.25, .5), few to the left; two on the paint line |
| Ornament | −0.10, from +.15 to −.21 | broken brass candelabrum foot, 0.2 wide, small figures round a stem, `#6b5426`; the top piece hangs separately |
| Peeling | +.28 to +.85 | green paint torn off below the line in one long flap, cracks running down to the right |

Grey scuffs all over, as if things had been thrown or dragged. Model dolls and ornament ourselves, plain vinyl toys without detail. Paint the wall ourselves; do not use the photo as a texture.

**Play:** no guard, no loot marker, no line from Tako, no objective. The room tone drops and the drip stops while she is inside [G]. The earlier idea that soldiers avoid it: a searching guard stops in the doorway, points his torch once at the wall and goes. If built, make it cost the player something, or the room becomes a free refuge (for example, the guard then stays in C1 for 20 s).

## Colours

| Where | Lower wall now | Lower wall | Upper wall |
|---|---|---|---|
| C1 west, C3, C4 | `#7b8578` | `#5f6b52` | `#aaa598` |
| C1 east sheet | – | `#24452c` | `#a5a094` |
| C2 sheet | `#33453a` | `#8a6420` | `#a8a290` |
| R1, R2, R7 | `#5b918f` | `#3f6f66` | `#aba698` |
| R3, R4 | `#5b918f` | `#7d7d4c` (olive, V2 2:56, 3:13) | `#a59f8a` |
| R5, R6, P | `#5b918f` | `#47817d` (turquoise, V2 3:31, V1 17:26) | `#aeb0aa` |
| F, D | `#4f7f80` | `#2f5f50` (V2 2:13, 2:21) | `#9da29b` |
| R8, R9 | `#5b918f` | `#7f7038` over blue `#6f8894` (V1 27:20) | `#a39d8c` |

## What must stay as it is

- Ladder, hatch, lock, S and A1 floor plan; three ways in; the bolt on d16; quiet door d13.
- `data.hot.*` points, the lever and valve, desk and microphone in R5, all of `data.doors` d1–d26 with their swing sides.
- Routes: yellow man (12, 5.1)–(53, 5.1), engineer in D; reinforcements from the tunnel T.
- New walls are safe for the plan: H, P, W and E were checked against all rooms for overlap (closest gap 0.30, the same as our other walls). Not checked: nav, light bake and frame time in the game.
- After the change run `tools/bunker.mjs` and take the nine views again, plus H from the door, P, W, C1 east.

## Suggested order

2, 3, 4, 5, 6 change every view and need no new rooms: do them first and look at them together. Then 1. Then 7, 8, 9 and 20. The rest room by room. Cut from the bottom if time is short.

## Not settled

- The real room under our diesel hall and filter hall is wider than one frame shows; their sizes are ours.
- Compressor room, washroom, first aid and R5 have no clear match; they follow the general style only.
- The photo's place is certain from the dolls and holes; when the star and ornament were added is unknown.
