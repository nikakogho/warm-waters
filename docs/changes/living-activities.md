# Neighbourhood requests

Branch codex/living-activities. Five turquoise cork boards each offer four authored requests in order. Hold E near a board to accept its next request. Hold E for longer at any board to abandon a job and retry later. The story continues during optional work. The current request temporarily occupies the street compass. Finishing or cancelling the request returns that compass to the campaign.

| Board | Requests |
| --- | --- |
| Baths overlook | Clean sheets, Guest register, No hot water, Wet negatives |
| Betlemi | Evening edition, Wrong frequency, Quiet feet, The school run |
| Liberty Square | Station clocks, Undelivered, Free current, Cold chain |
| Rustaveli | Empty seats, The seal maker, Ghost signal, Night bus |
| Mtatsminda | One last ride, Hill watch, A little peace, First descent |

The five physical boards and active drop use the player interaction system. Only one request can be active. Deliveries need a short hold on foot. Cutting a tap takes 2.4 seconds, creates audible noise and broadcasts a signal. Two quiet jobs fail on firing. For surveys, use B to centre the marked plate through binoculars from 6–55 m away, with clear sight for 1.25 seconds. Timed drives need a vehicle through each gate in order. Park a vehicle nearby before taking a timed run. The timer counts active simulation seconds. Pauses and the separate Metro ride simulation do not consume the timer.

The campaign snapshot stores completed request IDs, current step and remaining time. The progression ledger separately rejects repeated side.<id> grants. A Courier skill improves cash earnings. The printed board quotes the base reward and the completion toast shows the actual payout. No difficulty settings change.

Test with node --test tools/activities-test.mjs. It checks completion and unique grants across all twenty jobs with mock controls, save round trips, retries, timer expiry, shot policy and interrupted observation. For integrated geometry use node tools/gpu.mjs tools/test-activities.mjs. That script uses the real map and actors, freezes the garrison, stages each stop individually with damage suppressed and injects player controls. Vehicles are staged on each gate. It does not establish a successful continuous drive or the difficulty of completing assignments under fire.

## Verification

The integrated city first passed 49/52 staged interactions. Three stops were unreachable from nearby connected navigation cells. Commit 3d262de relocates those stops to the washhouse and two Betlemi locations already reached during other jobs. The second Electron run passed all 52 checks (5 boards and 47 assignment steps) with no errors. The poster on the Baths board was legible in a first-person capture. All 3 offline checks passed. Base rewards total ₾1,504 and 3,470 XP before skill modifiers.
