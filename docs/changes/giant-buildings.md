# Giant buildings in the distance

Owner report: buildings far away sometimes swell and take half the screen, once a church.

Cause: the skyline is drawn in its own pass behind the playable world. Its simple stand-ins were kept away from streets by the position of their centre, and the small churches were not checked at all. One church stood on the avenue pavement at -1010,-1090: from the kerb its wall was 5 m away and covered 28% of the picture, with nothing solid there. Two long blocks reached a street in the same way (one near -1140,-930, 15 m).

- `cine/landmarks.js`: no stand-in church within 60 m of a street.
- `cine/backdrop.js` `besideRoad`: blocks are judged by their walls (42 m).
- `city/avenue-church.js`: a real church with walls, set back from the pavement at -994,-1077.5. It uses the Metekhi church model (`oldChurch` in `world/far.js`, 2,954 triangles). No objective there.
- `tools/backdrop-test.mjs` keeps stand-ins away. `node tools/gpu.mjs tools/scan-backdrop.mjs <name>` looks down every road: 82 of 2,156 views had a stand-in nearer than 90 m on over 2% of the picture, now 29. The nearest is 38 m, and those looked at are ordinary buildings behind the boundary wall.

The church adds collision: bake the navigation again.
