# Under the Line · two optional jobs

[Independent selection](line-selection.md) recommended measuring an actual passing train and working on a mural in the gaps between trains. Each job has its own 140 XP receipt. They can be interleaved and completed in either order. The public platforms remain available without accepting either request. Both use the existing player movement, patrol and hold E systems.

## The Count Is Wrong

Start at the north platform's west inspection board. Three symbols stand for three coaches. The signed declaration gives the same empty weight for all three. The scale and printer are across the track in the occupied weigh room. A recorder needs an entire train pass within 5 m of the player. A partial pass never produces evidence. If interrupted, return to the armed scale and let a fresh train pass.

The instrument matches each physical coach's centre to the window. Direction changes the order of arrival. Its symbol stays with the same car. The overloaded car varies by assignment. The printed slip and complete trace survive leaving the area. To challenge the declaration, take the printout back and make a single selection at the inspection board. An incorrect submission consumes the strip and requires another measurement. A confirmed inspection permanently marks that board. It does not stop service or claim a rescue.

## Hold Still

Read the tiler's request at the north platform's east mosaic. Two original pieces remain in the guarded workshop on the other side. Find both, return them to the wall and fit them during a clear interval. The next passing train presses the rubbing. A warning interrupts unfinished work. Completed pieces are retained. The single backing can preserve one of two inscriptions. The selected design remains on the wall.

## Checks

The recorder tests use the real train clock and body offsets with a lightweight scene. They cover both directions, every loaded coach, late arming, interrupted readings, rejected evidence, a fresh attempt and save restoration. The joint tests interleave both commissions, check both completion orders, remove and rebind prompts and verify no second award. These tests simulate player positions and guard alerts.

Run the native probe through the shared graphics queue with `node tools/gpu.mjs tools/test-line-jobs.mjs both`. It stages completion of The Stairs and a public platform start. It uses the game's crossing indication for timing and the recorded weights for the press choice. This guided walkthrough leaves first-time player comprehension untested. It checks in-memory receipt restoration separately from a disk save.

## Packaged play

Build 668a20d2. The first west trial triggered a genuine sighting and alarm while the player stayed exposed at the recorder. All three patrols responded and the player died. In another run, the player reached the eastern desk with one fragment before the guard raised the alarm. Remaining there cost the player their life.

After a warm restart from the quiet story checkpoint, the west trial staged the public Rustaveli portal at local (−70.7, −5). The player walked to the `shots/line-jobs/both-declaration.jpg`, crossed via the west ramp, crouched through the west door and armed the recorder. Waiting behind the switchgear allowed a full reading. The probe watched patrol position to time movement, picked up the print, crossed back and made the matching selection. The award and inspection survived direct restore. The native save returned true. The trial reported 100 health, zero sightings, zero damage, zero kills, zero rescues, all three guards on patrol at the end and no runtime errors. See the `shots/line-jobs/warm-count.json`. It did not test a cold reload.

Build 41e5af2e. The first `timed` run began with a fresh visit at the public Liberty Square threshold (70.7, −5). The player walked to the damaged mosaic, crossed during a clear interval, waited for the workshop patrol to move away from each doorway, collected both pieces and walked back over the same crossing. A passing R46 pressed the rubbing. The place name was chosen once vibration stopped. Health stayed at 100. All three patrols remained active. No sightings, alarms, hits, kills, rescues or runtime errors were recorded. The claimed reward and restored design survived direct state restore and the campaign save succeeded. Neither partial staging nor a second attempt was needed in this run.

Run this east check with `node tools/gpu.mjs tools/test-line-jobs.mjs timed`. If interrupted, it retains each failure separately and tries the alternate order, then allows a staged warm retry using previously reached fragment progress. The successful walkthrough used normal patrols and watched their positions for timing. Earlier eastern attempts lost the player after a sighting on the way out of the workshop. No guard placement, perception or difficulty settings were changed for the walkthrough.

Local evidence under `shots/line-jobs/` includes `timed.json`, `timed-mosaic.jpg`, `timed-passing-coaches.jpg` and `timed-restored.jpg`. For first-time players, show only `timed-mosaic.jpg` and `both-declaration.jpg`. The moving train capture includes dialogue describing the final choice.

## Signatures and a cold restart

On live build 2f68861d, run `node tools/gpu.mjs tools/test-line-jobs.mjs signatures --restart` with `WW_PACKAGED=1`. The guided walk from the staged Liberty Square platform succeeded on its first attempt. It used patrol positions and the crossing indicator for timing. After collecting both pieces and waiting for the R46, the player chose the workers’ signatures. All three guards were patrolling at the end, health remained at 100 and no alerts, hits or kills were recorded.

The game saved and exited. A new packaged process opened the same isolated campaign beside the mural. Both pieces, the fitting, the rubbing, the signatures and the paid receipt survived. No further mural actions appeared. Both processes reported zero runtime errors. The local records are `shots/line-jobs/signatures.json`, `signatures-restart.json` and `signatures-restart.jpg`. This cold restart covered the signatures ending alone.
