# One More Turn from the street

The full-scale city uses a single playable terrace, tower, garden and wheel. Continue on foot from the upper funicular landing. Before the operation is due the garden remains open for scouting. When One More Turn is next, take the mission ride at the lower station to begin. Continue past the flowerbeds and take the service stairs on the right. You can leave via the return carriage and come back without resetting progress.

The relay sits on the third balcony. Take it and choose the cable or the striped launch rail. For a flight, press E at the rail, then Space at the chute cue. A missed pull remains lethal. In the fair, lose the patrol before holding E at the blue operator call station under the wheel. Handing over the relay returns you to free roam. The campaign awards its usual one-time mission receipt.

Nine guards cover the tower and six cover the wheel. Shooting or cutting the local alarm, interrupting a call or jamming the signal prevents a patrol response. A completed call orders a nearby reserve toward the reported location. Direct sightings can still start combat. The two local groups share a persistent roster. There are no new arrivals spawned on exposed paths. When reloading, surrendered guards stay out of duty and their prisoner models are absent.

## Save boundary

The full-scale campaign uses the usual ww.city.v1 profile. Compact and standalone replays keep their own earlier operation. An old survey save already away on the tower chapter can continue its field checkpoint, return normally or abandon that trip. On abandonment the next tower ticket begins the integrated route. Completed chapters do not replay. Visiting the compact layout retains the saved hill roster and supplies.

A/B probes may set cityMast=1 for an isolated ww.city.v1.mast-test profile or cityMast=0 for the previous survey summit in ww.city.v1.lower-test. The explicit flags keep development trips out of the normal profile.

## Regression checks

- `node --no-warnings --test tools/mast*-test.mjs tools/summit*-test.mjs tools/city-glide-test.mjs tools/chapters-test.mjs` covers motion, routes, equipment, guards, receipts, saves and geometry.
- `node --no-warnings tools/mast-pressure.mjs 12` samples patrol exposure with simulated traversal. In twelve night runs, four full routes went undetected. A crouch around the southern perimeter from the cable stayed clear in all twelve. Daylight direct routes were exposed. This measures AI perception using scripted paths, without exercising player motor controls.
- `node tools/gpu.mjs tools/test-mast-approach.mjs` stages completed previous chapters and a player at the lower ticket office. Normal input and the ride skip visit the upper station, walk to cover under live patrol observation and return to the street.
- `node tools/gpu.mjs tools/test-mast-resume.mjs` stages the east objective at the upper station with one dead sentry, writes the ordinary campaign snapshot into the isolated profile, reloads Electron and rides down. Guards and objective survive.
- `node tools/gpu.mjs tools/test-city-mast-climb.mjs` stages defeated guards and a player at the first ladder. Three climbs, radio pickup, cable and operator call use real movement. The optional --live variant attempts the same exposed sprint with guards present. It is an expected failure if the guards kill the player.
- `node tools/gpu.mjs tools/test-city-glide.mjs` starts on the balcony with AI decisions paused. It uses the real pickup, launch, chute and landing logic.
- `node tools/gpu.mjs tools/test-mast-map.mjs` captures the native HUD and paper map at the upper station.
- `node tools/gpu.mjs tools/test-summit.mjs` exercises ordinary survey mode without a test flag, including an unskipped tourist round trip and a subsequent mission ride.

## Cost

The summit adds about 3.8 MiB to navigation. The bake skips rays for 97.1% of the new columns. Keep the nav mask and all disconnected area seeds when editing the plateau. The near group contains the tower, wheel and fair. At distances over 850 m a lower detail skyline replaces it. The fair, garden, cover and intercom added 939,424 bytes of vertex data, 1,524 collision triangles and 247 scanned prop instances together. These are component budgets, not total process or VRAM deltas.
