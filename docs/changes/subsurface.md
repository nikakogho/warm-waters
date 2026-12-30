# A walk under Sololaki

Site survey at 8756cc7. Revised after checking the gallery from 2ae0af3 and its in-progress survey integration in the 5b608fa working tree. This is fictional infrastructure in the game’s metre frame. CPU checks only.

## The service gallery

The stairs connect Lermontov Street in Sololaki to the southern approach to Freedom Square. The two 6 m cells are 182 m apart across the district boundary at z = -390. Both entrances use a coloured lintel and bilingual signs. The ochre passage leads to Sololaki and the teal one leads to Freedom Square. The east-west branches meet two separate gates on level Y = 10. The gate at z = -414 uses a card. The bolt at z = -432 faces east and is reachable from the Square side. A first visit from Sololaki without a card may end in a retreat. Keep the signs readable from that direction.

| Cell centre (x, z) | Surface Y | Ribbon distance | Nearest other collider* | Role |
| --- | ---: | ---: | ---: | --- |
| -747, -333 | 13.34 | 15.94 | 9.02 | Sololaki. Door at (-747, -330), facing +Z away from the road. |
| -723, -513 | 20.22 | 14.26 | 4.40 | Liberty. Door at (-723, -516), facing -Z. Approach from the west. |
| -561, -255 | 10.9 | 15.2 | 6.60 | Later branch toward Betlemi. Check gravel at the edge and the detention yard before cutting. |

*Screening distance in metres from centre to nearest triangle bounding box along the more separated horizontal axis, excluding regular 6 m ribbon deck faces. This measures static clearance only. It cannot establish walkability or rule out passing vehicles.

CPU survey used buildSurvey, an empty scene, Batch and Colliders with cityMast=0 and constant old-town seam height 8.52. At z below -210 the ribbon uses roadHeight directly. Sampled the proposed centreline every 15 m in Z. All 13 samples had ground and passed u.navWhere. This checks the horizontal envelope only. Queried the main visual batch and scene triangles in 6 × 6 m boxes from 0.3 m below ground to 4 m above. Two cutout triangles graze the southwest corner of Sololaki. Keep the opening centred, retain a perimeter apron and inspect leaves in game. At Liberty an awning approaches to 3.61 m from centre. Neither site requires removing the street itself.

## Approaches and second link

After the cuts were wired, a separate probe used the current survey colliders, Physics and a standing 1.85 m Motor at 4 m/s in 0.1 m increments. The following approaches passed both ways with continuous floor contact, headroom, no wall hits and arrival within 14 cm. Moving traffic, guards and radial player interactions were absent. For the actual branches see tools/subsurface-test.mjs.

- From Lermontov Street start at (-751, -346) or (-743, -346). Walk to z = -328, turn toward x = -747 and enter at z = -330. The two flanks are open. Approaching head-on from the road reveals the closed back wall. A painted down arrow on that wall could help.
- From the Square road start at x = -738 and z = -518, -519 or -520. Walk east to x = -723 then south to the door at z = -516.

The Liberty–Rustaveli link now branches from the original gallery near (−723, −498). Follow the western passage to [Relay No. 6](relay.md), a staffed switching centre under the city at (−855, −735) on level Y = 15. The eastern passage accepts Recovery Works clearance. A red branch ends at a blast door. The western passage from Rustaveli stays open. The Metro remains separate. The table gives the original street survey at the two new openings.

| Cell centre | Y | Ribbon distance | Nearest other collider | Street entrance |
| --- | ---: | ---: | ---: | --- |
| -801, -651 | 22.05 | 15.1 | 4.12 | Liberty, door at (-801, -648), facing +Z. From (-816, -646) walk east to x = -801, then north to the door. |
| -909, -819 | 23.69 | 15.1 | 8.10 | Rustaveli, door at (-909, -822), facing -Z. From (-894, -824) walk west to x = -909, then south to the door. |

Both approaches passed the same Motor test in both directions. The 6 × 6 m cells are free of visible props from ground to 4 m above it. Keep the first door clear of metalwork 3.95 m from the centre. The direct span is ~200 m. All 201 equally spaced centreline samples and both offsets at x ±3 m had ground and passed u.navWhere. A bent route will need its own check. Reject the tempting site at (-819, -585) for a straight link to Rustaveli. It leaves the horizontal nav envelope near (-822, -593). A roadside obstruction also blocked the northern approach to (-813, -687).

A later Betlemi branch could end at a brick pump house without opening directly into the detention yard. In a hillside utility bunker offer a noisy generator floor and a longer quiet inspection gallery. In a disused hospital, let a service card open a records door quietly or a blast peel off the hinge and draw an ordinary search. Put a trolley with salvage behind a grille with an inside bolt, visible before the player discovers the other entrance. Save the open state separately from the loot receipt. Never require a consumable to retreat. No real hospital site has been selected.

## Existing spaces and constraints

- The survey Two Cups house in src/city/cookhouse.js has a lower courtyard around (-454, -202), near surface grade. Standalone src/world/cups.js has its own cellar test. Neither supplies a deep gallery at that coordinate.
- Vera’s Lamp Nine is physical below the same scene at offset (-1857, -14, -2204). src/city/shelter-geometry.js caps its shaft. src/city/shelter.js moves the player to ENTRY. Borrow bunker room visibility and light discipline. Keep the shaft, enemies and chapter sequence intact.
- Metro portals (-852.41, -690.93) and (-1713.61, -1730.38) have surface shells. src/metro/index.js stages a separate ride and moves the player at arrival. Club Chala also renders a separate scene. Neither is through-walkable. A later public corridor should emerge beside the ticket hall, never inside the staged railway.

## Acceptance before expansion

1. Remove both the visible faces and matching collision through each cut. Join the four interpolated sloping edges, keep street height queries for traffic and use physical floor hits below. src/player/movement.js can recover a player who has no floor within 40 m or is surrounded by backfaces. Count every recovery as a failed walk.
2. Walk both ways with ordinary movement and no setup after reaching a mouth. Check standing and crouched, turn around halfway, climb out, cross the pavement overhead and return. Check the two mouths at night and look for sky leaks. Roof undersides must block sight and projectiles. Rebuild survey nav after final geometry, check lower and upper paths at the same XZ, then recheck campaign and replay.
3. Try the wrong side, reload before opening, open from the right side, reload in the passage and on each stair, then return after taking salvage. Keep older surface saves out of new walls. Review src/city/survey-resume.js version gates and verify a below-ground save keeps its actual Y. Restore earned progress independently of transient props.
4. Watch soldiers, alarms, traffic and encounters above the gallery. No through-floor spotting, forced interaction or instant heat reset. Leave the district strength rules alone. Compare frame pacing and draw calls from the street and inside the gallery before adding ambient lights or new actor pools.
