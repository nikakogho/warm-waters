# Reconstruction coordination · 28 December 2026

This batch started at 63054f8. Work took place in the shared main checkout with narrow file ownership and path-specific commits to avoid multiplying asset trees. Main owns packaging, pushing, release hashes and the final test record. See [the team boards](../boards/README.md) for short, per-agent decisions and [the release log](../LOG.md) for the shipped build.

## Handoffs

| Group | Interface to preserve | Evidence and next check |
| --- | --- | --- |
| Streets and simulation | Royal Bath metre frame, one road-height function, separate compressed and surveyed layouts. Keep route geometry, frontage, landmarks, patrols and map aligned. | [Source routes](tbilisi-route.md), [ribbon](rebuild-ribbon.md), [frontage](rebuild-frontage.md). The published survey line includes wrong-way segments and authored elevation. See the [controller trial](rebuild-surveyqa.md). |
| Combat and story | Stop held fire on surrender, distinguish a new trigger pull, check line of sight before the player fires, use a single conduct receipt per act. | [Independent critic](rebuild-critic.md), [friendlies](rebuild-friendlies.md), [surrender](rebuild-surrender.md). Vetrov at 6.98 m is a reproducible ambiguity. The original encounter may involve another character. |
| Persistence | Carry conduct only after a completed trip. Restore wounds alongside story characters. Keep independent location archives, health and vehicle IDs across layout transfers. Never change replay saves during campaign travel. | Test travel twice. Check previously damaged cars, occupied parking, the campaign wallet, mission completion, prisoners, the camera and checkpoint phase. |
| Performance | Hold the packaged revision fixed during tests. Use the GPU queue and record actual buffer dimensions. Count physical memory, private commit, dedicated and shared GPU bytes separately. | [Hardware trial](rebuild-budget.md), [navigation](rebuild-nav.md), [disk](rebuild-storage.md). The reduced nav heap is an isolated graph measurement. Whole-game savings need a new packaged process sample. |

## Observations during integration

- The 63054f8 checkout passed 97 offline checks. A shared-tree pass during the first integration, with HEAD moving from 1570b87 to 8c5c6e8, passed all 157 discovered assertions. These counts belong to different runs. Recheck the final revision separately.
- The 0f3322d commit passed a relative import path check across the 97 changed paths in src, tools and desktop. This checks path availability only. Dynamic assets and runtime imports still need the packaged tests.
- The geometric centreline sampled every half metre measured 2,930.11 m including the connector and 1,229.46 m on the spur. First-leg corners near distances 59, 179 and 676 m are particularly tight. This sample did not measure the street shoulders, building collisions or driving difficulty.
- The critic repeated the Vera doorway with enemy thinking suspended. A trigger pull went from immediate failure to a hold-fire cue and zero projectiles. The SMG trial forced the surrender after a real hit and walked to the prisoner for restraint. These checks cover interaction timing. They do not establish full combat balance.
- During development, the compact save could lose vehicle condition on first transfer. A liberty-saloon with 45 HP north of the shared streets arrived in the other layout without a vehicle record and could return at 320 HP. The fix in 3e5f01a passed the offline transfer regression.
- Board tests run six concurrent writers, page the result with a cursor and reject invalid input. A single card is one file. The queue and claims remain independent of these notes.

Run the offline checks from the main checkout with the command below. Keep the complete release evidence, pending limitations and user-facing instructions in the shared log.

    node --test --test-concurrency=2 tools/*-test.mjs tools/test-uptown.mjs src/ai/test/tactics.mjs

