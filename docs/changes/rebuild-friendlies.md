# Friendly fire and first aid

Read together with the surrender, conduct and critic notes. Main commits 022782a and a560c44.

## Behaviour

- Protected characters under story.civilians stop a direct trigger pull. An unobstructed aim shows their name, a hold-fire warning and a crossed teal ring. Move off the person and release before firing again. No ammunition, gunshot or noise event is produced by a blocked shot. A newly yielded enemy stops a burst as well. A deliberate new press on a yielded enemy goes through the separate surrender rules.
- Checks use the same animated limb capsules and distance convention as soldiers. A closer soldier or opaque wall blocks recognition. Windows use the full visibility check because they can break. Hidden characters including Gela during his hidden phase are skipped. The HUD samples every 75 ms while idle and checks every trigger frame before firing. A broad distance check avoids reading bones for off-axis actors.
- The old shot listener used to hurt whichever civilian was under the crosshair regardless of the actual ray. Only resolved projectile, hitscan and explosion impacts now report wounds. A bolt no longer chooses a more distant civilian over a closer enemy or barrel. The no-argument story.hurtCivilian() and explicit civilian:hurt path remain fatal for scripted failures.
- A stray hit or blast first wounds a protected person. For 1.5 seconds successive hits count as part of that incident. A further incident on the same untreated person fails the mission. Hold **E** nearby for 1.8 seconds to give first aid. This costs time, requires being on foot, and consumes no inventory item. The first aid and wound events each carry id, who and a copied position. The conduct system handles consequences. Pending wounds persist with the story checkpoint. A freed captive pauses to allow treatment. A character who leaves in a scripted scene can no longer be treated.
- Lamp Nine has Gia, Lomov and Vetrov. Vetrov raises his hands when Tako has a sightline from up to 18 m in the bunker. His existing line and key sequence still happen close up. Lomov no longer performs an aiming gesture towards Tako. Winter protects Vazha and Gela. The shared director protects captives in the Baths. The Stairs has no marked cages. Homecoming includes Nanuli. The knife struggle in Two Cups remains scripted. The safety does not confer immunity on regular hostile actors, including armed men in Last Dispatch and the tower chapter. Ambient city meshes outside story.civilians are outside this safety system.

## Reproduce

- node --test tools/friendly-test.mjs runs five checks for ray ordering, cover, hidden characters, burst timing, wound grouping, checkpoint recovery and moving captives.
- node tools/gpu.mjs tools/test-first-aid.mjs uses a throwaway Lamp Nine profile. It places Tako at the doorway, freezes enemy thinking, centres the SMG on Vetrov and uses real fire inputs. It sends two explosion events to isolate the medical prompt and uses the actual E hold. The integrated run kept 30 rounds through the held trigger and sweep, fell to 28 on a fresh press away, and produced one wound and one first aid event. No mission failure or runtime errors. The captured first-person frame is in shots/milestones/first-aid.jpg on this machine. The test writes an updated image to the system temp directory as ww-friendly.jpg.
- tools/test-critic.mjs independently tests the original crossbow failure and interruption of a live SMG burst on surrender. Both checks use staged encounters, not a full bunker playthrough. Inspect whether the label obscures raised hands and dialogue on other aspect ratios.

## Combined regression

On 28 December the merged development checkout passed 529 assertions across 18 Electron suites. The console log contained no errors and the first map loaded in 11.1 seconds. These are staged mission and equipment checks. This run did not profile the packaged build or exercise all story scenes in one playthrough.

    node tools/gpu.mjs tools/check.mjs --only mission,tactics,ghost,melee,ladderGrip,homes,breakables,checkpoint,guns,traps,stairs,metro,winter,cups,cellar,vera,rustaveli,mast

The 451 original assertions were supplemented by 43 guns and 35 traps checks. Surrender and carry were run separately by the surrender owner.
