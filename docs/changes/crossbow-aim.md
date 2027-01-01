# The crossbow hits where it points, up to 25 m

Owner's decision, 2026-12-30. The bolt used to start falling as it left the bow: about 60 cm low at 25 m, so a bead on the chest struck a leg (`docs/changes/blind-player.md`, finding 1).

`straight:25` in `src/weapons/defs.js`: for the first 25 m of its flight the bolt keeps to the line of the bead, then it falls as before (7 m/s²). Smoke heads fly the same way. Speed 62 m/s, damage, spread, reload and ammunition are untouched, so a moving man still needs a lead.

Drop below the bead, m, from the real flight code on the CPU:

| | 25 m | 30 m | 40 m | 60 m | 90 m |
| --- | --- | --- | --- | --- | --- |
| before | about 0.6 | 0.83 | 1.48 | 3.31 | 7.42 |
| now | 0 | 0.03 | 0.22 | 1.15 | 3.90 |

Side effect: long shots are flatter too, because the fall starts later.

The field guide says so. `tools/crossbow-flight-test.mjs` checks 3 to 25 m at 24, 60 and 144 frames a second, level, uphill and downhill. The live check with a held soldier is `tools/test-bolt-aim.mjs`. Run on 0d1ce0e: 16 of 16 bolts at a held soldier landed on the bead (head, chest, belly, hips at 10, 16, 22 and 25 m; hips bead struck 0.86 to 0.88 m up). Moving men and longer shots were not part of it. The bots in `lib/district-bot.mjs`, `test-relay-west.mjs`, `test-war-outposts.mjs` and `review-chapter.mjs` no longer aim high inside 25 m; they have not been replayed since.
