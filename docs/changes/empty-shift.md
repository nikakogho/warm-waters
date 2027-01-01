# Empty Shift

The orange facade hoist on Taras Shevchenko Street in the full survey has a blue-green control with a red lever at each stop. Look at the street side of the eleven-storey block at approximately (-1167, -1030), near the Rustaveli lockup. The yellow button still carries the player uphill or down. Crouching does not change either control.

Hold E at a blue-green control with a red lever for three quarters of a second. The empty cradle goes up, runs back down and releases a tethered pail of offcuts onto the pavement. Starting from its usual rack the trip takes about ten seconds. The character stays on foot. Slip inside the adjacent stairwell during the run or watch the lockup from the roof. Until it lands the cradle cannot take a passenger. The blue-green control at street level then reels the pail back in. The roof lever cannot retrieve it. The normal passenger ride works even with the pail on the ground.

The landing uses the ordinary distraction hearing rules at the point of impact, with a radius of 32 metres before walls and other hearing checks. Nearby men can turn or investigate. A soldier in combat keeps fighting. No investigator is tagged for the player and the district, rewards and patrol assignments do not change. On an empty street the pail just clatters. The signal comes from the actual pail, around 27 metres from one lockup post, with a closer opportunity when a Besiki patrol rounds the corner.

The hoist and its cargo are transient. A reset parks the empty cradle, with the pail attached, and never replays a saved noise. Pausing freezes movement. Death or a menu transition during a run cancels the release. The added metalwork uses the existing material atlas and changes neither city collision nor navigation.

## Reproduction

Run node tools/sadarbazo-world-test.mjs for the shared survey fixture in tools/lib/roof-hoist.mjs. The fixture checks both controls, street-only retrieval, control during the empty trip, real pavement height, listener selection through cover, combat behaviour, interruptions and both original rides.

Run node tools/gpu.mjs tools/test-hoist-pail.mjs for the native free-roam test. It stages the district and player start, then uses ordinary movement and E presses. Captures and the listener log are in shots/benchmark/hoist-pail.

The full-scale section of sadarbazo-world-test passed 71 checks. On package c793139a the first probe placed the player immediately next to the street control. The nearest spawned guard was 36 m away, and nobody heard the drop. The depot does not add new men within 30 m of a player already in free roam. The retained probe instead starts on the roof and rides down so the actual lockup detail can stream in. It never adds a listener or changes the alert state. The sentry depot-rustaveli-lockup-1 investigated from 26.55 m to within 22 cm of the impact. A screened guard at 25.15 m stayed on post. The player reeled in the pail beside the investigator, rode to the roof and sent it down again. The run finished at 100 health with no game errors. See investigate.jpg and rewind.jpg for the approach and arrival, and report.json for the distances.
