# Snipers who see the roofs, and patrols that come to an alarm

Rooftop snipers watch neighbouring roofs. When a base or prison sounds its alarm, the responding patrol comes from the street.

**Roof snipers** (`src/city/roof-watch.js`). A sniper posted on a roof now also watches the other roofs, up to 130 m. He warns once, then needs four seconds (two if your gun is out) before he reports you. Crouching and distance slow him; a parapet, a ceiling, darkness or his smoking pause hide you. The street is as free as before, and soldiers in the street look up no farther than before. A stolen uniform passes.

**Alarm in a base or prison** (`src/city/occupation.js`, `respondToReport` in `src/ai/index.js`). Until now two of the site's own guards were taken as "the patrol" and nobody came. Now two soldiers arrive from the street 8 s after the call, out of your sight, and search round the entrance. They do not enter the yard, because soldiers do not stop at closed gates. Destroyed radio or signal tower: 10 s later. Jammed radio, blown fuse, freed district: nobody.
They use the ordinary reserve places, so the city never holds more reserves than before.

Checks: `tools/roof-sight-test.mjs`, `tools/occupation-test.mjs`, `tools/test-outside-patrol.mjs` (in the game).
