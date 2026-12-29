# Hotel Lile, Rustaveli

Hotel Lile is a fictional guesthouse in a gap between existing mapped buildings, 1,905 metres along the main survey route on the east pavement. It does not replace a real named hotel. Its ground floor is part of the ordinary street collision scene and nav grid. The upper stories are a facade. There are no portals or changes of renderer.

## Shared coordinates

Use `world.uptown.hotel.at(x,z,h)` for local metres. The street is toward positive Z. The lobby threshold is (0,7) and the linen entrance is (-10,7). Infiltration through the linen corridor reaches the fuse panel on the left, then the records room on the right. The phone and mail drop are outside. The quest logic in `guestbook.js` controls the six lamps and the removable paper slip on top of the register. The floor light pools approximate warm light and do not cast extra shadows. The breaker also changes enemy visibility through the quest. The lighting, signage and desk book are hidden beyond 115 metres. Architectural details use the existing city batches.

## Validation

- `node tools/gpu.mjs tools/bake-start.mjs survey --nav-only --verify` matched the cold and warm survey, 485914 nodes at introduction. Re-bake when changing collision.
- `node tools/gpu.mjs tools/test-hotel-doors.mjs` stages the player outside each door, pauses AI and walks in and out on controls. It checks nav fits for the five guard positions. Screenshots 0 to 4 are in shots/milestones/hotel-*.jpg.
- `node tools/gpu.mjs tools/test-guestbook.mjs` is the separate stealth run with combat decisions live. Add `--front` to check the conspicuous route.
- For layout versions before 7, `survey-resume.js` moves saves overlapping the new walls to the public side of reception.
