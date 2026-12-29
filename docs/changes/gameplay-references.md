# Gameplay references · ranked experiments

Design proposals for the full-scale city. No gameplay changes here. The old docs/NEXT.md mixes shipped and proposed features, so check docs/CITY.md and the live modules before assigning work.

## 1. Hear a lone sentry before turning the corner · small

[Ubisoft’s Far Cry 6 stealth retrospective](https://news.ubisoft.com/en-us/article/1coXQaIzFcbrESiapwUQJK/improving-stealth-in-far-cry-6) describes giving stationary guards audible habits after playtesters felt surprised unfairly. Warm Water has moving footsteps and paired conversations. The quiet lone sentry is the gap, especially at the hotel stairs and service doors.

Use the existing idle sweep in src/ai/calm.js to occasionally play a positional clothing shuffle or short murmur from src/audio/events.js. Limit to a nearby stationary guard, skip dialogue, sleep, surrender and combat, and cap the whole scene at one cue per eight seconds. Keep it independent of the player’s gaze. No tags, extra sight rays or AI noise events. Compare two approaches to a blind corner with the same guard and verify the same detection thresholds. Fits NEXT items 6 and 7.

## 2. Ask a courier for help on an observed target · small

[EA’s Battlefield 6 squad tactics](https://www.ea.com/games/battlefield/battlefield-6/news/squad-tactics-how-to-win-in-battlefield) describes marking targets and requesting help across complementary roles. Give one existing courier pair a player signal. On the Operations map, request help with a truck already identified through src/city/dispatch-intel.js. Display a request expiry rather than a promise.

For 60 seconds bias the existing destination score in src/city/resistance.js toward that manifest’s district. Keep pressure, travel, equipment, intelligence, cooldowns and physical trap placement intact. Bound the request to one manifest ID and expiry. Clear it at unload, loss or expiry. A fresh truck assignment needs fresh intelligence. Test a loaded truck with equipped couriers against identical trials without kit and under a search. Only the first should have a reliable opportunity. No added actors or path queries. Fits NEXT items 10 and 11.

## 3. Keep a notebook of scouted hotel entrances · small to medium

[Rockstar’s GTA Online heist guide](https://www.rockstargames.com/newswire/article/51974aa3aa1427/the-cayo-perico-heist-tips-and-tricks) connects on-site reconnaissance to route planning and optional preparations. Mark the hotel service entrance, alarm and two exits only after looking directly at them. A discovered exit on src/ui/operations-map.js remains available during a retreat. Let players enter without scouting.

Reuse the binocular focus pattern in src/city/dispatch-intel.js. Check one nearby, in-view anchor at a time and store four discovery bits in the site save. Distinguish a known door from a presently open door. Test occlusion from the opposite pavement, reload after learning two clues and escape through an unmarked exit. Avoid permanent live guard markers. Fits NEXT items 5, 8 and 11.

## 4. An escape route the player earns · medium

[Rockstar’s starter tips](https://www.rockstargames.com/newswire/article/o349k5525534k7/gta-online-starter-tips) suggest losing pursuers underground. Use an existing pedestrian passage in src/city/foot-courts.js instead. Let a previously rescued local reveal the nearer mouth on the map. Give the far end a recognisable visual landmark so the turn works in a chase without opening the map.

Keep the existing last-seen report and plate timers in src/city/occupation.js. A witnessed exit should restart pursuit. An unseen exit should let the ordinary search expire. One saved discovery flag and an existing map pin suffice. Test both exits with active guards and a change of vehicle. No automatic heat cancellation. Fits NEXT item 11 and the freed-captive follow-up.

## Outcome in 0be948d

The first three experiments shipped. Nearby stationary sentries can make spatial sounds with a shared cooldown. A sustained observation of a live relief vehicle requests courier priority. Hotel reconnaissance records actual staff and lobby openings, the drop box and the street phone. The notes appear in the map directory and clear on hand-in. Each needs its own unobstructed sight line. Discovery is optional and does not modify sight, reward or guard state. See tools/test-scout-hotel.mjs and tools/hotel-recon-test.mjs. The fourth experiment remains a proposal.
