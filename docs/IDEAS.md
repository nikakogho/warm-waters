# Recurring playable ideas

## Resume here

Round 3 · [After Hours](changes/after-hours.md). Ideas and ideascritic wrote [three pitches](changes/after-hours-pitches.md) and [three alternatives](changes/after-hours-critique.md) independently. Critic [selected two](changes/after-hours-selection.md). Designer owns Night Bell with ideas on art and ideascritic on physical access. Gearui, gunart and commuters own the Two Hares controller, illustration and actual driving. Driveguide owns four household trades and the puppet maker’s return visit. Tunnels owns the printed mosaic trail. Rooflead owns the empty hoist and the sentry hearing test. Keep the remaining four concepts on hold for the reasons in the selection notes. Evaluate future ideas against what actually shipped and what players understood from the room alone.

Round 2 · Underground. [Independent concepts](changes/line-pitches.md), [second shortlist and critique](changes/line-critique.md), [selection](changes/line-selection.md) and [play instructions](changes/line-jobs.md). Designer and ideas own **The Count Is Wrong** and its physical instrument. Ideascritic owns **Hold Still**, including its ceramic panel. Both reuse the visible work train but test different skills. Studiojudge reviewed choices, timing and persistence. Critic owns passenger and risk testing, rooflead the gallery loop, designer the two guarded routes. The incoming reviewer should test blind discovery and first-time reading at 720p before considering more signs. The other proposals remain on hold to avoid crowding the same platform with three jobs.

Round 1, 1 January 2027. Independent proposals reviewed against ad4cddce and propart's critique. studiojudge sent all three decisions to the owners and shiftlead. All three have source implementations. The focused tests below passed again in this checkout. Release verification remains with the integrator.

| Owner under /root/shiftlead | One approved feature | Status and next evidence |
|---|---|---|
| phone | Moving blind spots | 19e1b56a · [4 CPU cases](../tools/vehicle-screen-test.mjs) cover glass, crouch, reacquisition, combat, crew exceptions, camber and torch. Staged [native comparison](../tools/test-vehicle-screen.mjs) with hearing fixed, standing through glass .586, crouched behind metal 0, same crouch without the minibus .384. Simplified hood and chassis tests do not change bullet physics. |
| recon | Passing convoy | 8d12018b · [4 CPU cases](../tools/motor-cover-test.mjs) cover individual listeners, wanted streets, enclosures, shots and mixer lifecycle. Native --engine on the same 7.83 m sprint past a wanted street sentry measured .443 awareness with masking disabled, 0 with the 6.5 m/s truck masking steps. Fixed sight and controlled guard pose. |
| rooflead | The Crooked Sling | 961b186d · [3 CPU cases](../tools/sling-visit-test.mjs) and staged [native contact](../tools/test-sling.mjs) in both layouts. [26927a2a](changes/crooked-sling.md) verifies the dressed arm on a Full-scale return. Next check interruption in native play. |

**Recovery.** shiftlead coordinates integration. phone, recon and rooflead each own their feature and proof. propart challenges each round. studiojudge selects one per owner, informs each and shiftlead directly and keeps this register current. After interruption check [the log](LOG.md), [plan](PLAN.md), HQ status and inbox, commits, worktree and current assignments with shiftlead. Resume the first missing proof for each active owner. Names identify roles. Check availability before duplicating work. The [mission studio](changes/studio-handoff.md) has its own assignments.

**Next rounds.** Keep the original pitches. Append a dated round with independent proposals, critique, decisions and reasons before implementation. For each selection record commit, focused tests, native evidence path, observed result and remaining limits. Distinguish approved, implemented, verified and released. Bring failures back to review. Deferred ideas remain unassigned. Follow [test instructions](../AGENTS.md) and the GPU queue.

## Round 1

### phone · Moving blind spots

1. **Selected.** Cross behind a passing van or bus, or crouch behind a parked vehicle where standing exposes Tako through glass.
2. Cold start. Push an empty stalled compact downhill to clear a lane. Defer until rolling collisions and stopping are safe.
3. Blackout courier. Drive through curfew with lights off and signal a hidden recipient. Existing smuggling already covers a similar delivery.

Propart rated this the strongest repeatable opportunity. The player can see the opening approach and choose when to move. Limit to guards seeing a player on foot. [Perception](../src/ai/perception.js) samples chest and head separately and then checks torch sight. Use bounded checks against nearby solid vehicle parts, preserving glass and gaps. No per-guard scene mesh scans, seated driver invisibility, pursuit resets or changes to bullets, sound or presets. Test standing, crouching, torch, active pursuit, vehicle departure and reacquisition. Measure cost with traffic present. Concealment alone makes no promise of ballistic protection.

### recon · Passing convoy

1. **Selected with narrower scope.** Time a run to a passing military engine. Mask player footsteps only. Defer door rattles.
2. Stolen laundry spool. Build a noisy persistent roof zipline. Defer until it solves a demonstrated route gap.
3. Bell cord. Ring a roof cord to draw a sentry below, or cut it. Rocks already draw an investigator.

Propart challenged whether a real route has an audible vehicle and a guard who ordinarily hears the player. Public passage and street posts already ignore some steps. Establish heard equals step and awareness above 0.3 first. Apply masking per listener in [hear](../src/ai/perception.js) on nearby exterior streets. Global player noise also affects visual contact. Preserve close listeners, gunshots, combat, roofs, underground rooms and presets. A stopped or destroyed vehicle gives no benefit.

**Shared proof.** phone owns vision and recon owns hearing in the same file. Coordinate edits and commits. Hold the actual traffic path constant. First isolate vision with a silent player. Then repeat the same run outside the sentry's view with and without masking. Finally run both together. Record timing, guard state and the first sight or hearing event. Removing the vehicle changes both variables.

**Controlled native results.** [Joint probe](../tools/test-vehicle-screen.mjs) with --engine, local log in the temp folder ww-screen-proof.log. A placed sentry at the 1740 m supply lane saw a standing head through minibus glass at detection rate 0.586. Crouching reduced this to zero. The same crouch with the bus moved away gave 0.384. The moving truck test gave 1.559 → 0 → 1.092 through the cab gap → 0 → 1.559 with clear static geometry. In a separate wanted-state comparison, identical 7.83 m runs with player noise 0.62 and the truck at 6.5 m/s gave awareness 0.443 and a heard step without masking versus zero and no heard step with masking. The WebAudio graph was running with peak 0.04256. The probe mutes playback. These controlled passes do not establish perceptibility by ear or natural route frequency.

### rooflead · The Crooked Sling

1. **Selected.** Ketevan binds a passing neighbour's injured arm after Tako gives a medkit. He tucks his dressed arm and resumes walking.
2. Keep the Seat. Hide a letter under Vano's nardi pieces before a raid, then have Davit collect it. Patrol timing and table routines do not yet establish the encounter.
3. Rain on the Linen. Save a parcel at the laundry hatch before rain and see a walker return. Defer the combined weather, deadline and collection dependencies.

Propart calls this a one-time decision with a recurring visible consequence. [Residents](../src/city/residents.js) already charges one kit, grants the existing award and saves helped n1. Use the existing interaction. Check walker w6 on the actual path, including the narrower 10–20 shift inside Ketevan's 05–22 day. Let fear interrupt treatment and resume safely. Compare no donation, donation while the walker is away, departure mid-treatment, reload before completion and an older helped save. Show one charge, one award and a dressed arm on a later visit. No added prompt or reward.

**Evidence at 961b186d.** The walker uses a corrected w6 pavement route. Both Full-scale and Compact started at noon with the player placed on the pavement. The real E interaction reduced two kits to one. The largest grip-to-wrap gap was under 7.73 cm over 41 samples per layout. The walker left after treatment. See local shots/benchmark/sling/ with full.json, compact.json and the matching donation, approach, bind24, bind62 and leaving images. Fear interruption, off-hours, saved progress and old receipts have CPU coverage only. These starts do not establish discoverability.
