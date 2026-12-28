# Side streets

Main revisions 0352b57 and f764bfb. Full-scale layout only.

Six surface links join existing survey nodes in the Royal Bath metre frame. The names below abbreviate each route. Each follows several OSM ways. Street geometry and footprints © OpenStreetMap contributors, ODbL 1.0. See [source, projection and attribution](tbilisi-route.md). The game allows both directions and authors slopes, widths, kerbs and street furniture. These are unsuitable for real traffic directions.

| Link | Approximate length | Connection |
| --- | ---: | --- |
| Kote Abkhazi | 365 m | Boris Kuptin back to the square approach |
| Lermontovi | 343 m | Sololaki via Ivane Machabeli to the lower station road |
| Besiki | 592 m | 9 April to Rustaveli, avoiding the square |
| Griboedov | 603 m | Mitropane Laghidze to the Metro approach |
| Kostava | 433 m | Merab Kostava to Niko Nikoladze |
| Kiacheli | 434 m | Giorgi Akhvlediani past the hairpin to Leo Kiacheli |

## Contracts

- Keep uptown.roads as the two original polylines. Shops, chapters, patrols and parking use arc length along these. Use uptown.lanes for the six links, each with label and points. The combined set of lines, uptown.lines, is for terrain and skyline.
- uptown.distance is a clearance field expressed in equivalent main-road metres. The secondary surface contributes its actual centreline distance plus 5.5 m. This gives 4.5 m from centre to asphalt edge on ordinary side streets. uptown.kerb adds room to turn at the Kiacheli hairpin. It only affects drawing within the existing pavement. The mesh clips at distance 10 and 15. Linear interpolation across a 6 m cell can place the kerb inside the lane. Bisection now finds shared edge crossings within 2 mm. The height interpolation and collision triangles are unchanged by this rendering pass.
- The renderer clips away 9.6 m on both sides of each secondary centreline when generating frontage. The 548 resulting footprints are real but simplified, with repeated procedural designs and some open gaps. The streamed detail test measured 7.996 MB with the analytic terrain and 13,810 frontage collision triangles. The ribbon test reported 109,406 graphics and 38,614 collision triangles, within the previous limits. These are separate geometry counts, not RAM or frame benchmarks. Constants can vary slightly with the old-town ground sampler.
- Overhead lamps require walls on both sides. The cables and metal caps are part of the existing street batch. Lamp inserts reuse the normal light pool. Keep the overhead flag when selecting switchboxes to avoid inaccessible buttons above the road.

## Reproduction

From the root with the original shots/atlas/osm.json cache, run python tools/geo/lanes.py --check and python tools/geo/frontage.py --check. Omit --check to rebuild both files in that order. Shapely 2 is required for clipping. After geometry changes verify the survey nav bake.

- node --test tools/lanes-test.mjs tools/ribbon-test.mjs tools/survey-skyline-test.mjs tools/survey-driver-test.mjs tools/frontage-test.mjs tools/pavement-test.mjs tools/survey-life-test.mjs tools/survey-shops-test.mjs tools/survey-landmarks-test.mjs passed 30 checks.
- node tools/lanes-ground.mjs drove the scout with throttle and steering in both directions on every link, 5,463 m over 12 isolated trials. No hits, flips or airborne steps. Starts are staged at each junction with static collision only. This does not test through traffic, ambient people or approach turns from every adjoining street.
- node tools/gpu.mjs tools/shot-lanes.mjs takes twelve staged views under shots/milestones/survey-lanes.jpg, the junction and an interior reach per route, in table order. The first pass exposed angular kerbs and stretches of bare paving, prompting the rendering change and facade planters.
- Second Electron pass confirmed the sawtooth edges were gone at the previously affected views. No runtime errors. The actual scene contained 551 detailed fronts, 79 planters, 294 trees and 36 overhead lamps, with civilians present. Open gaps remain around Lermontovi and the side roads have little moving traffic.
