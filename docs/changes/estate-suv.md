# City hatch and Crossover

Follow the main avenue from Stairs through Liberty towards Rustaveli and Vera. The apple-red **City hatch** is parked on the right in Liberty around 673 m from the start of the road. Continue towards Rustaveli for the marine-blue **Crossover** on the left around 1,077 m. At Vera there is one of each across the avenue from the other.

Approach on foot with hands free. Check the reputation cost in the prompt and press E to take the car. Come to a stop before pressing E to exit. Park within 18 m of a garage counter for a repair quote.

|District|Parking slot|Finish|Survey X, Z in metres|
|---|---|---|---:|
|Stairs|0r52|Glacier blue hatch|−435, −218|
|Liberty|0r673|Apple red hatch|−744, −573|
|Rustaveli|0l1077|Marine crossover|−930, −883|
|Rustaveli|0l1556|Garnet crossover|−1179, −1287|
|Rustaveli|0r1793|Canary yellow hatch|−1324, −1473|
|Rustaveli|0r2134|Pearl crossover|−1588, −1664|
|Vera|0l2824|Jade hatch|−1809, −2141|
|Vera|0r2824|Sage crossover|−1793, −2148|

Each slot retains its permanent `parked-` ID. Earlier saves with an adopted executive saloon at any of these slots restore that saloon and its original color. New adoptions save the style and recover its finish from the matching ID. The internal style `estate` denotes the City hatch. A before-and-after comparison of all 490 survey boxes showed 16 changes, the two body volumes of each new car. The minimum center distance to another parked car was 9.6 m.

## Handling

Gameplay measurements from `node --test tools/vehicle-profiles-test.mjs`. A flat asphalt course accelerates from rest for three seconds, brakes from 16 m/s to below 1 m/s and measures one second of steering from 10 m/s. HP represents damage capacity.

|Car|Mass kg|HP|Peak km/h|3 s speed m/s|Stopping m|Turn radians|
|---|---:|---:|---:|---:|---:|---:|
|City hatch|995|237|112|19.70|9.89|0.938|
|Crossover|1630|328|114|18.88|10.09|0.965|
|Executive reference|1480|304|119|20.58|9.76|0.983|

The hatch uses front-biased drive and short suspension travel. The crossover distributes power more evenly, has a 38.3 cm wheel radius, more suspension travel and better dirt traction. The test exercises hull damage, engine wear and a puncture, pays for one repair through the garage API and verifies that a second charge is rejected.

## Assets

The [1990s Compact Hatchback](https://mint.gg/free-3d-models/1990s-compact-hatchback) and [Black Crossover SUV](https://mint.gg/free-3d-models/black-crossover-suv) are CC0 from Mint. The hatch cabin additionally uses the adapted [MMC Works interior](coupe.md), CC BY 4.0.

|Vehicle|Shipped GLB bytes|Embedded images bytes|Near triangles|Far triangles|
|---|---:|---:|---:|---:|
|Hatch|1,376,896|598,054|36,525|6,556|
|Crossover|899,468|334,580|29,859|7,247|

Parked finishes share one instanced paint batch and one glass batch at close range. Far cars use one sealed batch per model. Each adopted vehicle has an articulated wheel at each corner, steering column, live instruments and four independently breakable windows.

## Verification

The 41 focused CPU tests passed with `node --test tools/vehicle-profiles-test.mjs tools/modern-vehicles-test.mjs tools/profile-seats-test.mjs tools/steering-grip-test.mjs`. These include all eight slot adoptions and same-ID reloads of prior saloons.

A development run of `node tools/gpu.mjs tools/test-vehicle-profiles.mjs --expansion` captured all eight parked finishes in one application session. The probe teleports to the street, uses the E prompt, seats a guest, steers under throttle, exits on foot, damages the car and punctures a tyre. It checks a garage quote at the test location and round-trips the theft snapshot through reset. It does not drive to a garage or restart the application.

|Metric|City hatch|Crossover|
|---|---:|---:|
|Starting height above kerb anchor|0.620 m|0.621 m|
|Ground contacts|4|4|
|Distance after short throttle and steering|1.006 m|0.987 m|
|Repair quote|90% hull, 1 flat|93% hull, 1 flat|
|Restored copies|1|1|

Both retained the same finish, exact damage and deflated tyre, with the parked copy hidden. The driving shots show a clear forward view and hands on the rim. The crossover screen and side mirrors appear as plain blue panels. Local evidence is under `shots/benchmark/profile-views/` in `finishes.json`, `expansion.json` and the individual parked, seat, grip, motion and passenger images. The local contact sheet is `expansion-review.jpg`.
