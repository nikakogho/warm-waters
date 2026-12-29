# The Night Register

Main runtime ef3cef0. The hotel and records are fictional. The approach follows the surveyed street grid. Hotel Lile is on Rustaveli at road distance 1905. Travel to the Infiltration entry after The Stairs in Full-scale streets. Other live chapters and active requests take priority. The hotel never reserves a mission slot. Retreat or continue another lead whenever you want.

## Choices

Copy the arrest list from the back office. The troops watch the lobby and move on three short patrols. The street phone can ring reception once while the power is on. The nearby patrol hears the same noise stimulus as other distractions. Inside, the staff switch cuts the lamps and reduces light used by perception. The optional blackout remains in effect after a save.

After the copy, get back outside. Break combat contact and lose pursuit. The street phone always accepts the report. The letter box accepts it only if the five hotel soldiers have suffered no deaths and none confirmed a sighting. A quiet lethal takedown still counts as a death. A surrender keeps a guard out of the fight without a kill. Detection never fails the job. Delivering earns 260 XP and 70 GEL, or 525 XP and 145 GEL for a clean job, before existing bonuses.

The normal quiet-save rules apply. Only the first payment uses the guestbook receipt. Hotel state travels through Compact unmodified. The register, lights, diversion, witnesses and soldier health are independent of a particular scene. Five stable guard slots stream in at 140 m. Faraway guards must be calm, off screen and untagged to withdraw. The site checks proximity every 0.4 s and adds no pathfinding loop. No custom AI or difficulty adjustments.

## Tests

- node --test tools/guestbook-test.mjs checks the light boundary, wall and other-mission gates, surrender, death, surviving guard health, report outcomes, compact transfer, pursuit and one payment across reload.
- node tools/gpu.mjs tools/test-guestbook.mjs stages prior chapter progress and a start at the kerb. Normal movement and interactions take it through the staff door, along the laundry passage to the office and back to the street box. The live run had five active guards, zero sightings and zero kills, and paid once. Measured light was 0.035 in the dark office and returned to the exterior value at the box. See shots/milestones/lile-0.jpg through lile-2.jpg. No invulnerability, AI suspension or teleport after the starting point.
- node tools/gpu.mjs tools/test-guestbook.mjs --front walks in openly at the main entrance to test exposure. This trial drew a confirmed sighting with all five guards alive and zero runtime errors. See shots/milestones/lile-front.jpg.

No new voice generation. The short lines are subtitled. Intelligence reaches Lela via an event. Civilian evacuations are implied in dialogue.

## Room 01

Once the names reach Lela, check Service on the map. Give the detail a chance to withdraw. In continuous play the player needs to leave the area, go more than 195 m from the phone and break sight before calm sentries withdraw. A completed campaign save also restores the hotel without its temporary detail. Tagged posts lose their tag on successful withdrawal only. The original mission outcome stays fixed at delivery.

When the hotel reopens the lights come back, the archive becomes Room 01 and a bed replaces the register on the raised platform. The room is on the same ground floor. At the brass bell, hold E for one stay. A clean hand-in gives the local rate of ₾20. A compromised run costs ₾32. Bargain applies the usual 15 percent discount. Checking in saves a key you can keep until use. Face the pillow to wake at 06:00 or the other end for 21:00. Rest returns the key, advances the existing city weather clock and heals up to 50 HP. It never clears heat, refills ammunition or grants immunity. Active requests, operations, searches and inspections block both check-in and rest. Upper floors remain scenery.

Run node --test tools/guestbook-test.mjs tools/hotel-recon-test.mjs for the receipt, compact-layout transfer, clock choices, alert and payment gates. Run node tools/gpu.mjs tools/test-lodging.mjs to stage a completed save state at the kerb, walk to reception, rent a stay and use the bed. The GPU check stages the completed state and a wound. The original stealth route still has a separate probe.
