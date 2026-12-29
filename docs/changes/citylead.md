# Survey skyline and street incidents

Main integration review on 2026-12-29, during parallel development. Board decisions in 7645f9a. Root owns release. Use each lane’s change note and the release log to check what shipped.

## Shared state

- Survey buildings and the hillside share the far-city depth pass. A generated shell replaces any matching proxy. Compare the same six views in the skyline probe, including the edge of the ridge where shell footings must use the final blended surface. No new walkable district or collision change here.
- An inspected civilian car keeps its existing traffic brakes. A nearby observer or a sustained binocular view can provide a lead. A pedestrian seeing a loaded relief truck can provide another. Resistance deduplicates that witness signal by district and delivery serial. A false order and a physical intercept compete for the same truck.
- Crossings live in the survey crossing list, separate from pavement walkers. Exclude their centre lines during site selection, even when the actors have streamed out. Resistance hits use traffic damage with resistance attribution. A short brake pulse must never cut short the truck’s longer stop.
- Claude’s tyre work is on the drivable fleet. Check garage saves and district transfer, including the repark path, when importing VEH-003. The ambient relief truck uses a separate traffic model. Use the local HQ inbox for current ticket status.

## Verification

57 focused Node checks passed in the working tree at 01:23 UTC. Repeat from PowerShell with the following commands.

~~~powershell
$tests = Get-ChildItem tools/*-test.mjs | Where-Object Name -Match 'sky|resistance|road-|curb|pedestrian|ambush|fort'
node --no-warnings --test --test-concurrency=2 $tests.FullName
~~~

Use the shared GPU queue for Electron probes. Road inspections exercise a staged approach with live braking and observation. The curbside and ambush probes inject events, and the latter freezes AI during contact. Measure the frequency of complete unscripted chains separately before tuning. Count eligible deliveries, first and second lead timing, false orders, aborts and physical stops over the same route. A single early lead can spend the delivery before the next witness reports.

## Street pass after 8b8b7e9

These updates supersede the earlier commissioning notes above. Board assignments are in d8171bf. Check the release log for the installed build and local HQ for vehicle work.

- The survey now has three courtyard shortcuts with pedestrian navigation. Gate changes need a fresh survey navigation bake. Survey layout 6 relocates old checkpoints caught inside a gate and returns affected parked vehicles to their bay with damage preserved. The road graph stays separate. Court and street names appear above the minimap. Of 227 input steps on the survey routes and funicular branch, 216 produced labels. The rest fall on unnamed ways or the end of the route.
- Shopfront art supplies anchors for 30 pedestrian browsing stops. Eighteen pairs of pavement segments now connect. Distant walkers can report the current transport, subject to their schedules, local disturbances and visibility. The same two sight checks per poll cover both live and distant walkers.
- A single lead in the full survey buys time to observe the truck. The truck keeps moving. A physical intercept needs a sighting of this delivery, corroboration, a kit and room to deploy. The compact layout retains its original radio intervention. A courier battery reaches the cell only after the inspected vehicle clears the checkpoint. Preserve this vehicle identity, damage and driver check when integrating VEH-006. Engine and window saves, transfer, workshop repair and delivery are in 4ed658c.
- The 300-second street probe reported a sighting in Rustaveli, a jam, another sighting in Vera, spikes and a delayed arrival with both soldiers alive. It stages the starting situation. The open and blocked sight runs in tools/courier-routes.mjs vary visibility artificially. Neither result estimates how frequently this occurs during ordinary play.

At 528717a all 130 focused checks passed. Repeat from PowerShell.

~~~powershell
$tests = Get-ChildItem tools/*-test.mjs | Where-Object Name -Match 'frontage|street|foot-courts|errand|resistance|road-inspections|curb|pedestrian|ambush|survey-resume|transfer|garage|shop|survey-map|district-map|tyres|engine|windows'
node --no-warnings --test --test-concurrency=2 $tests.FullName
~~~

## Daylight, Hotel Lile and flight review

- See streetqa.md for the 22 matched daylight views. The repeat used packaged 9eea547. It may predate the last courtyard trees. The combined façade and sign buffers measured 7,748,016 bytes. The avenue tree batch has a separate budget.
- Hotel Lile is a fictional survey location on Rustaveli. Layout 7 relocates old checkpoints and parked cars. Keep both guestbook and hotelRecon in the campaign snapshot. The quiet staff route and an exposed lobby entry were both tested from staged curb positions. A failed ghost attempt can still finish at the street phone after the search ends.
- The radio unlocks the optional flight at the west rail. The cable remains available. The city summit launch is separate and checks its landing against a reachable road, with a return to the lower station for inaccessible landings. Checkpoint eligibility excludes flight. The tower trial isolates movement with AI paused. See flight.md for deployment and crash checks.
- At f9a1714 the focused Node suite passed 87 checks. The static clearance sweep covered 80,333 samples and all 95 fort routes passed with nav-b5ea9e. This does not substitute for a full playthrough. See local HQ before importing later Claude changes. VEH-007 is already integrated.
