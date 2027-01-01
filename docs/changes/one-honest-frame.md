# One Honest Frame

Full-scale free roam after The Stairs, outside active chapters and replays. Compact preserves the saved record without spawning the site or map leads.

## What shipped

- **Controller & registration:** `src/city/honest-frame.js`, `src/city/frame-visit.js`, `src/city/frame-site.js`, `src/city/frame-cars.js`, `src/city/frame-inspector.js`, `src/city/frame-sight.js`, `src/city/frame-camera.js`, `src/city/frame-shop.js`. Registered in `src/city/systems.js` as `honestFrame`, wired to compass targeting and layout/travel guards (`campaign.js`, `chapters.js`, `passage.js`, `activities.js`, `hotel-lift.js`), and listed in `src/ui/directory.js` (`Job lead` in `Story & jobs` while open; `Needle Co-op` and `Press desk` under `Service` in `Shops & leisure` once unlocked).
- **Real binocular photograph:** From either Rustaveli pavement near Camera gate (`m = 1508`), open binoculars (`B`) while the live Granit inspector is handling the red cloth bolt. `frame-sight.js` checks camera frustum, binocular lens shape, angular subject size, torso self-occlusion, world colliders, steam, and intervening moving vehicles on the white cuff, red bolt, and outward tailboard independently. Pressing `E` copies the live WebGL framebuffer into a bounded JPEG contact print. Status bar moved to `top: 68%` so it clears Dali’s subtitles.
- **Lorry theft, checkpoint crossing, and wreck salvage:** Claims static `army-camera-b` (`army-presence.js`) and adopts a single live `frame-truck` tagged as an army ride (`military-ride.js`), facing ordinary staffed checkpoint inspection and combat rules. Taking the truck before photographing forecloses the negative (with an entry warning while the inspector is still active). Wrecking the truck drops one recoverable red cloth roll onto the nearest clear surveyed kerb; `noRebuild: true` in `shop-market.js` blocks Giorgi’s garage from rebuilding a wrecked `frame-truck`. Carrying the roll on foot sets `honestFrame.active`, blocking fast travel, layout switches, lifts, chapters, and notice boards; entering a vehicle drops it back at the recovery point.
- **Relocated Needle Co-op & persistent consequences:** Visual QA caught that the initial WIP coordinates (`m = -50 / -46`) spanned the mouth of Besiki St. Relocated `stop`, `shop`, and `service` to `m = -74 / -76 / -72` on solid Shota Rustaveli Ave pavement clear of side streets, lamps, and parked cars. Publishing at the press opens the `Press desk` audit board (live gate staffing reports) and displays the player’s actual captured photograph on the Special Edition board. Delivering the truck reopens `Needle Co-op` with one free dressing and daily ₾28 dressings; delivering a salvaged roll grants one free dressing only. Both paths share one once-only 180 XP receipt (`job:honest-frame`).

## Verification

- **CPU suite (`npm test`):** 2,584 pass, 0 fail (4 skipped), including 21 dedicated tests across `frame-inspector-test.mjs`, `frame-sight-test.mjs`, `frame-camera-test.mjs`, `frame-shop-test.mjs`, and `frame-visit-test.mjs`.
- **Live persistent city (`live.mjs`, `godMode = false`, 6 active guards around Camera gate):**
  - Read clipping via real `E` hold; inspector spawned and worked with `100 HP`, `alert: calm`.
  - Framed all three subjects from east pavement (`at(58, 11.7)`); confirmed live torso self-occlusion (`reason: turn`) from opposite west pavement when inspector faced away; captured real 24,979-byte JPEG contact print (`shots/frame-qa/03b-contact-print.jpg`).
  - Published at Press desk (`+180 XP`), verified Special Edition board rendered player’s actual photo and Audit desk reported live staffed checkpoint state.
  - Entered `frame-truck`, drove under real controls across staffed Camera checkpoint (triggered real military inspection and combat response), parked at Needle Co-op kerb, unloaded after breaking contact (`+0 XP`, once-only reward confirmed), sewed first free dressing, and verified full page reload restored single truck, photo, publication, and XP receipt cleanly.
  - Verified wreck branch: truck destruction spawned kerb salvage roll, Giorgi garage refused rebuild (`offersRebuild: false`), picking up roll set `active: true` and `canTravel() === false`.

## Remaining limitations

- Live trials staged post-Stairs free roam and street positions rather than a full blind playthrough from chapter 1.
- Crossing Camera gate quietly with a surrendered soldier’s daily code while driving `frame-truck` relies on the existing verified vehicle-checkpoint system (`vehicle-checkpoints.md`) and was not separately re-run end-to-end here.
