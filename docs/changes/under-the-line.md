# Under the line

Baseline 4e06869e. The regular train is currently a small camera-controlled stage. Walking is clamped to the platform, so cutting a doorway alone would lead nowhere.

1. Survey an actual traversable alignment from the existing underground network near Liberty Square. Keep public trips intact. Expose a marked platform-end passage and a matching path back. Include a walkable active track, actual cover and utility rooms. Keep any necessary scene handoff at an identifiable threshold, never skipping the active crossing.
2. Run visible trains with spatial warnings, signals, clear retreat paths, refuges and swept contact. Test both catching a careless crossing and surviving with ordinary input. No changes to difficulty presets. Restore old saves safely.
3. Run independent mission proposals, criticism and selection. Implement distinct optional jobs grounded in the new geometry. Verify opposition, discovery, consequences, interruption, and one-time persistence.
4. Reassess the licensed R46 source for meaningful architectural and train details. Keep the existing Tbilisi character. Maximum cumulative shipped content from that source 10 MB. Load local details on demand, release on departure, compare matched views and draw/memory costs.
5. Release in verified increments. Check travel both ways, the new walk on the actual game renderer, portal boundaries, checkpoints, replay isolation, clearance and interactions. Keep the previous executable for rollback. Do not interrupt active play.

## Where to play

Full-scale campaign, after The Stairs, between other assignments. In M → Story & jobs, choose **The Count Is Wrong** to reach Rustaveli or **Hold Still** for Liberty Square. On foot, hold E at the metro. The train still boards in the centre. Follow **Track access** to the platform end and hold E at the striped opening. The station view hands off to the game world at that threshold. There is no fare or special item. The platforms share a 144 m service section under Freedom Square. The moving three-car works train has a different timetable from the passenger service.

Walk along the north side to either job. The four recessed bays offer cover. At the three sloped crossings, a vertical green bar means clear. A flashing red X and approaching horn warn of a train, and steady red means occupied. Wait clear of the rails. Cross promptly on green and leave the track on the opposite ramp. The south workrooms are restricted. Break contact before working at a machine or returning to a passenger station. At either north door hold E, then press R on the platform to leave for the street. You can also follow either [gallery link](live-line-geometry.md) on foot. The service map shows the ramps and rooms.

[Job details and test scope](line-jobs.md) · [Art source and adaptations](metro-fittings.md) · [Campaign registry](../MISSIONS.md)

## Verification for 668a20d2

The Windows package is 959.80 MiB. The 4e06869e baseline was 957.31 MiB. Checked 1,026 packaged files against the revision, all three changed GLBs byte for byte, and all nine navigation file names against the index. The survey graph rebuilt and then reloaded with 747,461 nodes. The 433-test integration run and final 205 checks have overlapping coverage. Developer and packaged probes used isolated profiles.

- [Platform controls](../../tools/test-metro-access.mjs) passed on the package. After staging the prior chapter, the player walked through both signed transfers and returned, boarded at Liberty and exited Rustaveli. In a separate placed trial the player crossed the east ramp on green. Walking into the moving train after the red cross resulted in death. No new surface discoveries entered the war log underground. Native frame folder `shots/metro-access`.
- [Gallery circuit](live-line-geometry.md) passed in development with the same source. The test started at the Freedom Square street stairs, walked to the live track, used the local map and returned to the service network at full health. No instant rescue. Frames in `shots/benchmark/live-line-walk`.
- [Portrait and review](../../tools/test-key-review.mjs) passed on the package. The proof staged prior chapters and then the keys outcome before the second episode. It observed the son's self-portrait demand and followed the contact to a calm ledger challenge, checking the living commander after a script snapshot round trip. See `shots/second-key/review-portrait.jpg` and `review-ledger.jpg`. The earlier 4e06869e run verified the full keys branch, staff substitute, hearing and publication.
- [Street entrances](../../src/metro/forecourt.js) gained bilingual cases, lamps and door hardware. See `shots/forecourt/overview.jpg`. [City hatch and crossover](estate-suv.md) occupy eight existing parking locations. The driver views and damage retention checks used an in-session reset. No disk restart was inferred. The first revision retains a simple box-shaped train shell with [adapted underframes and station details](metro-fittings.md).
