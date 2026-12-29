# From the Baths to the back streets

The title loads the existing menu, settings, credits, saves and audio over a captured game view before creating the selected world. Plain packaged launches use this path. Explicit query strings and mission transfers still open the full runtime. For an interactive development world, use the explicit routed URLs in the tools. A title-only context has no player or nav.

## Leaving the Baths

- Clean sheets is optional. Leave the brass key at the washhouse for ₾34 and 100 XP. If Zaira is still captive, the night porter points to a nearby landmark, without tagging her exact location or changing the alarm. Rescuing her clears the lead. In the full-scale city, her existing Kiacheli route becomes available.
- On M, press R to select your current request. Enter pins its active step. Delete and then Enter returns the job to the original board. Delete a second time backs out. Returning a request resets its progress and leaves unrelated pins alone. Timed requests still expire under the regular rules.
- After liberation, press M then S to pin the next story meeting from the street index. Arriving at Betlemi shows the E prompt even when a request is open. Later chapter departures still require finishing or returning the request. Ordinary map pins can lead to the funicular and then across the summit.
- `node tools/gpu.mjs tools/test-map-request.mjs` uses one native session with staged player poses, combat frozen, scripted rescue and flag progress. It checks real board interactions, map keys, single payment, pin cleanup, arrival and the first leg from the summit.

## Heading uphill

Two new links follow OpenStreetMap data. Starting at Griboedov, follow the south extension, take Besiki and climb Kirile Ukleba toward the funicular spur. This route is 576 m compared with 1,055 m on the previous graph. The game allows both directions. Eight side routes now show the actual names of their individual segments and preserve their original save IDs. Rebuild lanes, frontage and distant shells together after network edits. Keep geometry attribution with generated data.

- `python -B tools/geo/lanes.py --check`, then the same check for `frontage.py` and `skyblocks.py`, using the cached survey.
- `node --no-warnings tools/lanes-ground.mjs` drives the real vehicle body in both directions along every lane and the joined bypass with static collision. Dynamic traffic is tested separately.
- `node tools/gpu.mjs tools/test-bypass.mjs` samples ten pavement walks in one native city session. These are staged viewpoints, not a continuous drive.
- Save revision 9 moves old player poses clear of changed solid walls and reparks overlapping vehicles while keeping damage. The bypasses reuse ten visible pedestrian rigs. Two local cars share the existing vehicle meshes.

## Supplying crews

In the full-scale city after The Stairs, a local courier without batteries may point out a nearby closed cache. A known cache replaces that side street in the index. A liberated block needs no lockpicking. Otherwise the normal tools and latch timing still apply.

When storage is available, E keeps the money and a dressing if there is room. Y gives the local network one tool instead. Both choices pay 55 XP and four base influence. The same one-time claim is used for both. Full stock, an active interrogation or a manifest interaction prevents a conflicting handoff. A tool is useful only when a crew has intelligence and an opportunity. Search pressure, cooldowns and existing troop dispatches still apply.

Run `node tools/gpu.mjs tools/test-cache-crew.mjs` for staged crew conditions, the actual locks, full-store rejection, personal loot, donation and a 45-second radio jam. Run `node --no-warnings --test tools/cache*-test.mjs tools/resistance-test.mjs tools/request-map-test.mjs tools/activities-test.mjs tools/survey-resume-test.mjs tools/sector-fill-test.mjs tools/skyblocks-test.mjs tools/street-names-test.mjs` for focused CPU coverage.
