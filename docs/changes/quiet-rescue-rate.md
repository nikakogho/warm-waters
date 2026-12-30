# Quiet rescue in the opening: how often it is exposed

No defect found, no source changed. The cautious route of `tools/test-play-session.mjs`, unmodified, Rebel, development builds, 2026-12-30:

| Source | Fresh page | Restarted in the page | Exposed in all | Deaths |
|---|---|---|---|---|
| claude/vehicles (main 4cdab82 merged) | 2 of 8 | 15 of 34 | 17 of 42 (40%) | 3 |
| 989ea37 | 3 of 10 | 10 of 36 | 13 of 46 (28%) | 4 |

The difference is not significant (Fisher p = 0.27); a modest rise cannot be ruled out. One failed run is therefore no regression, and one calm run no proof.

- The cable lands 4 to 7 m from the patrol of `north1`, whose first wait (1 to 14 s) and pauses (2 to 6 s) are random. If he turns as Tako arrives, he sees her.
- `street1` notices her on the cable in 9 of the 17 current failures. She is fully visible while riding.
- Soldiers of the district war were not involved: in fresh runs the nearest extra man was 780 m away.
- Not repeated on the packaged 8f23550 build. Hedges, leaves and lighting were not examined separately.
- Test tools: `occupation.js` keeps search heat over `reset`, so repeats within one page can start with guards searching. Use a fresh page for each attempt. Players reload the page and are not affected.

Balance options, the owner's decision, not applied: move his patrol from the landing, a fixed first wait, less visibility on the cable, or a cue for when to ride.
