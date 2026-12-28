# Street departures and returns

Main commits 55fecb8, 1731959 and 1013362.

Finish The Stairs, find the gold Story marker on M and go to the public phone. Hold E on foot to enter the next operation. The five later chapters retain their own authored levels, cinematics and field checkpoints. The loading card identifies the destination, time and brief. The tower operation departs from the lower funicular station in Full-scale streets and from the tower substation in Compact city.

- On victory the campaign writes the existing pending receipt before the countdown. Return to city goes straight back. Read results cancels the ten-second countdown for that screen. Waiting for a clip to finish saving suspends travel. A failed save requires a manual retry. Replays keep their normal results menu.
- Continue campaign recognises the saved away flag only for the currently available operation. It resumes that chapter checkpoint or starts the operation if the field save is missing. Death and pause still allow leaving without a payout. The city save stays separate from mission replays.
- Returning players can hold E at the old phone to pin the next meeting. It uses the same map route function as Enter at a street index entry. No further directions are offered after the tower. Travel pins are not persisted.
- The handset, cable, keys and steel box share a single merged geometry. Each nearby box takes two draws, including a two-sided 384 by 248 plaque. The plaques total 1.82 MiB of raw RGBA texels before mipmaps. Only the live and completed boxes render, within 85 m. Markers retain the previous nonblocking interaction volumes. They do not add obstacles or navigation cells.

## Verification

Run from the root.

    node --test tools/chapters-test.mjs tools/consequences-test.mjs tools/growth-test.mjs tools/residents-test.mjs tools/migration-test.mjs tools/residents-survey-test.mjs tools/survey-map-test.mjs
    node tools/gpu.mjs tools/test-chapters.mjs --survey
    node tools/gpu.mjs tools/test-chapters.mjs

27 offline checks passed. The directed trials stage progression and position, then use an actual interaction and cross-level launch, check the death exit, inject four conduct events and force a Winter victory. They do not test combat difficulty. I inspected shots/milestones/call-box-survey.jpg and call-box-compact.jpg. The survey trial passed five chapter prompts and an automatic return to the exact starting position. Eight residents, 210 lari, seven reputation, two conduct reports and the replay checkpoint all checked out. That run preceded the redial assertion and the survey name correction.

The compact trial passed the same five prompts, Read results cancellation, manual return and second call at the original position. The call pinned Two Cups at (-354, -221) with a 10-point path. No runtime errors in either trial.
