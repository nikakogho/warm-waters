# Carbon Copy

After The Stairs in Full-scale, either deliver the hidden battery case or help a Rustaveli courier keep their parcel. Recovering a seized case works too. An older save with the successful delivery already recorded opens this ride. An old, unrecorded rescue alone cannot be inferred.

## Giving Natia a lift

- Look for **C · Natia** on the map, about 150 m north of the Rustaveli checkpoint. She waits on the west pavement at survey metre 1660. Drive toward Freedom Square, pull up at her kerb with a passenger seat free and sound the horn with **H**. Wait until she gets in.
- On the avenue, a staffed checkpoint can stop even an unmarked car carrying her. An earlier pass for the empty car does not cover this passenger. Waiting calmly for a permit is a valid route. The guard copies her name into the register, and she must change routes. Ignoring a stop risks the ordinary plate report.
- Before the first turning, pin **Natia · Griboedov South** to skirt the checkpoint. Take Griboedov, then the southern connector and Besiki. The pin switches back to the drop after you reach the connector. A rolling forged manifest or an unseen crossing during a blackout can also keep her name off the list. Liberated districts have already stood down.
- Pull over south of the van bay on a quiet street. The drop is at metre 1360, leaving 15 m clear of the original van. She needs room to step out. The routine drop pays 100 XP and one reputation. An unrecorded, unreported drop pays 150 XP and three reputation. Before Last Dispatch, a clean drop teaches the Blue Four reference.
- A short dismount lets her wait by the parked vehicle. Return in the same vehicle and honk. Going away or wrecking the car ends the attempt without a mission failure. The recorded name or reported plate survives a retry. The completion receipt cannot pay twice.

## Regression checks

Use these commands in the main checkout. The probes stage a successful delivery and an available taxi, then use the ordinary controls for boarding, driving and the drop. Keep the original van in its bay.

- `node --test tools/carbon-copy-test.mjs tools/carbon-inspection-test.mjs tools/inspection-test.mjs tools/father-ride-test.mjs tools/smuggling-test.mjs tools/truck-check-test.mjs tools/occupation-test.mjs`
- `node tools/gpu.mjs tools/test-carbon-copy.mjs` for the direct route, including native shots in `shots/milestones/carbon-copy-*.jpg`.
- `node tools/gpu.mjs tools/test-carbon-copy.mjs --sim --bypass` for the longer surveyed streets with real steering and no image capture.

Both routes ended calm with 100 HP. The direct route recorded one checkpoint clearance. The detour avoided the post entirely. VEH-025 closed the exposed wheel well. The right-facing taxi view now shows the rear bench in build 8cfc5eb.

## Rustaveli street dressing

A green newspaper shelter marks Natia’s waiting place on the shop side of the avenue. The same small Tbilisi print turns up on a tailor’s delivery crate beside the payphone. These are fictional props, present with or without the courier and phone. They have no interaction or collision and do not change the road, walking routes, passenger approach or save data.

Each site builds once on first approach within 130 m, culls outside that radius, and costs two draws when visible. The sites share a 768 × 512 canvas atlas and a small soft contact shadow. Together they use 3,164 triangles. No external assets or rebake.

- Run `node --test tools/kerbside-print-test.mjs tools/carbon-copy-test.mjs tools/father-ride-test.mjs` for clearance, geometry budget and passenger regressions.
- Run `node tools/gpu.mjs tools/test-kerbside-print.mjs` for native views at the pickup and phone. Compare `shots/milestones/print-after-*.jpg` with `print-before-*.jpg` captured on the previous code.
