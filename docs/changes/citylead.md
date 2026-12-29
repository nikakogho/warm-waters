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
