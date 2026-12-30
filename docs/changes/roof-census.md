# Common stairs and roof access

CPU/source baseline after the research compounds, before opening any stairways. From the repository root run `node tools/roof-census.mjs` for a short inventory or append `--json` for every assessed lot. No renderer, packaged files, saved games or nav bakes are needed. The tool builds the actual graded ribbon, uses the revised approach polygons, calls the seeded Old Town house builder and captures Compact terrace colliders. Custom shells are reviewed separately below.

## Residential stock

| Generator | In scope | 3+ storeys | 4+ | 5+ | At least 16 m on downhill side | Preliminary 3+ fits | Of those, 5+ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Full, survey frontage | 444 | 287 | 126 | 77 | 80 | 72 | 21 |
| Compact, terrace modules | 39 | 27 | 16 | 5 | 5 | 25 | 5 |
| Shared Stairs | 145 | 44 | 0 | 0 | 9 | 1 | 0 |
| Shared Baths | 175 | 46 | 0 | 0 | 3 | 4 | 0 |

Choose one northern layout and add the two shared rows once. Old Town counts include 4 Stairs and 9 Baths special addresses in the first column only. The split follows the city map's x = −200 boundary. Survey storeys are generator counts. Compact counts come from actual height divided by 3.28 m. Old Town uses the built reference floor to eave divided by the storey height (estimated 3.175 m unless overridden). Downhill is roof or eave minus lowest sampled ground, using corners in the north and quarter edges in Old Town. A steep plinth can look taller than the habitable part.

Excluded from the ordinary stock are 154 distant survey lots without collision, 2,013 scenic skyblock source rows, the cinematic backdrop, six boundary-only old house lids per layout, Compact's non-solid back rows, and 58 solid Compact terrace lots beyond our conservative street limits (centres east of x = −136 or north of z = −550). The latter rule deliberately skips some edge masonry outside the signed cordon. A collision lid alone does not establish that a building can be reached from a public street.

## Pilot shortlist

The geometry pass samples a 5.2 × 8.7 m dogleg core plus side clearance, a two metre apron, local slope under the vestibule and first ascending run, and a plausible integer number of 2.85–3.55 m rises. Survey entries use existing centre door bays on unsplit street faces. Old and Compact entries use face midpoints. Results are provisional and include no movement, prop, combat or pathfinding guarantee. `entry.sign` is one workable side, `entry.h` is pavement height, and `entry.sill` a trial rise above pavement. Actual tuned doors can shift to fit the one metre navigation grid. Always identify survey lots by seed **and** first vertex. Seeds 35914 and 18019 recur among physical city lots.

| Full district | Solid 5+ | First test | Other 5+ trials |
| --- | ---: | --- | --- |
| Liberty | 8 | 34786 edge 0, seven floors, gentle pavement | 12807, 55805, 28011 |
| Rustaveli | 25 | 61234 edge 8, seven floors | 24361, 32951, 39374, 33662, 13978, 62617, 45395, 37117, 19222, 19360 |
| Vera | 21 | 21264 edge 6, five floors | 9148, 40699, 21943 |
| Mast | 21 | 21507 edge 1, six nominal floors, seven rises on uphill site | 21502 |
| Stairs extension | 2 | 36198 and 47911 require a bespoke solution | — |

District follows occupation at the proposed door or first corner. Run the 11-storey 45395 as a vertical stress case. 12807 is about 33 m from the proposed Liberty underground entrance. Reserve the covered route and existing paired escapes, rooftop sentries and the side-route chain. Survey 23745, 22643 and 22645 have fewer than five floors but a downhill wall at least 16 m high.

Compact first trials are the four-storey Vera terrace at (−273, −506) and five-storey pairs along the −210 street. The five tall centres are (−180, −415.5), (−180, −391.8333), (−228, −513.25), (−228, −391.8333), (−228, −252). Prefer street-facing over rear-facing doors after checking prop clearance.

Old Town 613 (east-facing Baths apartment) and 869 (Stairs, by the seam) are initial geometry candidates. Also check 599, 614 and 827. A road distance of 99 means a street approach has not been established. Keep named properties, occupied interiors, authored house options, boundary crossings and nearby alarm, climbing and zipline endpoints out of automatic retrofits. Addresses 611 and 628 carry 5+ source tags but render lower. Tall downhill faces occur at Stairs 1061, 1062, 1182, 1183, 1197, 1200, 1265, 1267 and 1272, and Baths 596, 842 and 1350. These need slope-specific solutions. Keep 1200's existing roof route intact.

## Local movement checks

A separate temporary sweep used the sadarbazo fixture on the preliminary tall shortlist. The first pass sampled the road profile and the retry used nearby ribbon collision triangles, recalculated the offset doorway grade, and set the exterior path endpoint to the pavement height. Together the passes found at least one offset with a successful isolated player and soldier round trip on 19 of the 21 Full candidates and all five Compact candidates. Two Vera addresses, 40699 and 21943, remained unresolved. The final attempts required excess soldier capsule correction. Hold those back. These are isolated fixture results. The census itself does no movement simulation. Retest integrated addresses against the actual nav mask, surrounding props and street entrances.

## Bespoke buildings and protected routes

- Full `survey-landmarks.js` has Parliament (109 × 38 m, 23 m solid), Opera (39.2 × 41 m, 15 m solid plus a 6 m visual upper volume), station (9 m) and City Hall (7 m). A service stair at Parliament needs its own portico and objective review. The Opera upper volume needs matching collision before admitting players. The avenue church's 18 m central drum is a landmark. The hotel has a 3.9 m working lobby plus 9.9 m of solid upper mass. Keep the records, phone, patrol and breaker route clear.
- Compact `boulevard.js` has seven authored solids. Three ordinary 18 m fronts at (−274, −258), (−326, −330) and (−282, −437) are strong second-wave candidates. Other ordinary blocks are 14 m. Parliament is 16 m and Opera 15 m. Here the builder's n counts facade bays. Preserve the Two Cups cellar and courtyard.
- Stairs custom IDs 1225, 1224, 1212 and 1238 cover two churches, the bell tower and Ateshgah. Baths 600, 603, 605, 620, 621, 623, 625, 1307 and 1343 include bath terraces, domes, sacred architecture and mission paths. Retain existing decks, Narikala, zipline approaches and the 654 external stair. Tall spires, watch towers and radio masts are separate traversal objects.
- Six research compounds already have dedicated access through a maintenance hatch on a 6 m roof outside the vault. Prison wings have a 4.5 m roof. Keep these, fort roofs and guard platforms under their encounter designers.

## Integration gates

1. Cut the facade, trim, plinth, collision and lid together. Full uses `frontage.js` and `C.walls` plus `C.poly`, roof at highest corner + 3.2 n. Compact uses `uptown.js`, one plaster box and overlapping trim extending 0.37 m above the collision lid. Old `buildings.js` may use hips, soffits, a flat parapet or an inset plateau. An uncut soffit can still hide the last flight.
2. Keep essential stairs and walls resident. Put wear and fine rails in existing detail batches. Low quality can omit near detail. `DetailStream` unloads render meshes only, so measure collider triangles, nav nodes, resident bytes and build time before scaling up.
3. Scope guard pathfinding to each stair and roof. The normal ribbon nav mask covers 18 m and the outer fence lies near 34.17 m. Check for hidden fences through the rear of the building and prevent escapes into scenic ground. Keep roof landings separate from underground paths at the same x,z.
4. Verify walking up and down without jumping, chasing in both directions, corners and headroom, save and recovery, view from the street, falling and rooftop sightlines. Check an occupied and liberated district. A failed narrow fit is a reason to change the entrance or stair form, never to add an invisible ramp or unlock every objective from above.
