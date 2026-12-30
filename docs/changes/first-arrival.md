# The freeze on the way to Freedom Square

Found on 2026-12-30 by running from Sololaki to Rustaveli in real time (`tools/test-first-arrival.mjs`, 1280x720, High, development build, hidden window).

- **Seen:** at the same place in both passes one frame of 8.3 s and about sixteen more of 0.1 to 3 s, some 20 s in all. The page's own update and drawing were normal.
- **Cause:** `city/operation.js` prepared the next mission in a hidden frame as soon as he was within 85 m of its gate, whether he meant to go in or not, and threw it away beyond 150 m, so it came back on every pass. The frame shares the page's thread. The profile of the slow frames shows the winter world, its textures, navigation and actors being built.
- **Fix:** nothing is loaded before he goes in. Going in shows the loading picture, as it already did when he was quicker than the preparation. That wait was 15 to 17 s when it was measured on 2026-12-28.

`node tools/gpu.mjs tools/test-first-arrival.mjs [label] [--profile]`; with `--profile` it lists what ran inside each slow frame.
