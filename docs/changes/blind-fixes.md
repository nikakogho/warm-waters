# Two small faults the blind player found (ART-036)

- **"Spotted" and "Hidden" at the same time.** The centre notice follows the soldiers' alert, the badge at the top right the city's search. While any soldier is in combat alert the badge now says "Break contact" instead of "Hidden" (`src/city/occupation.js`). Text only: search time, heat and backup are unchanged.
- **"Nice evening. Lovely river." at 08:29.** The line is recorded, so it stays, but it is only chosen from 17:00 to 23:00 of the city clock. Where there is no city clock it is left out (`timely` in `src/story/lines.js`, used in `src/story/index.js`).

Tests: `tools/occupation-test.mjs` (the new badge test fails without the change), `tools/city-story-test.mjs`, with the reminder and cable tests 51 of 51. The whole suite was not run and neither change was viewed in the game.
