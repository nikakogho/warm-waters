# Surrender, mercy and local consequences

## Playing

Keep a loaded weapon aimed at a fighting guard within 12 m and tap **Y**. He must see you. The order carries up to 16 m and can draw attention. It creates a short opportunity for surrender, never a guaranteed nonlethal takedown. A competent squad can continue shooting. Holstering, aiming binoculars, reloading or holding an empty gun exerts no gunpoint pressure.

A guard in trouble can give up on his own. Look for the gun falling and the open hands. Hold **E** to secure him. Face a tied guard up close and press **Y** to ask once about the nearest known guard, or hold **U** for 0.8 seconds to release him. An intelligence report gives an approximate bearing and distance. It does not create a live marker or satisfy a tagging objective. A released guard leaves the recovery roster and attempts a short unarmed retreat, staying in place when no safe exit is available. He remains spared. An abandoned, unsecured guard can still escape to an alarm. A comrade can still free a tied guard.

## Implementation

- src/ai/surrender.js keeps the established inactive combat roster and distinct yielded flag. Every decision uses the guard's existing nerve. Recent injury, isolation, disarmament, an empty magazine, visible officers and the order affect the score. No random reroll on each command. Heavy and mission-specific exclusions remain in effect.
- src/ai/surrender-orders.js checks aiming and local line of sight. Y and U go through the normal action system. It scans tied guards while the sights are lowered and keeps no extra per-guard simulation running out of view. A closed map or a failed action does not create a second UI. The release uses the shared path scheduler. The original dropped rifle is loot.
- The continuous trigger receives 0.45 s of fallback grace after surrender for ordinary firearm damage. Enemy shots, blast damage and a deliberate fresh press bypass it. Weapon-level safety also handles trigger release. The guard's own skeleton and mesh supply the dropped weapon. No new character models, textures or sound files are required.
- The game emits enemy:questioned, enemy:released and enemy:prisonerHurt, each carrying enemy and pos. Questioned also supplies answer. Harm includes the current witnesses, lethal and escalated. The latter is true for a fatal follow-up to an earlier injury. Only the prisoner and nearby conscious witnesses facing the harm with a clear view refuse to surrender afterward. The old global refusal value is intentionally ignored. Blasts and indirect fire damage do not trigger a deliberate execution event.
- Checkpoints retain tied, questioned, released and harm status for mission guards. Release motion is transient. On reload a released guard remains unarmed at the saved position. Street-post casualties remain separate under the city roster. No additional XP or money is issued here. Conduct and reputation belong to the city system.

## Checks

- node --test tools/surrender-orders-test.mjs passed seven offline checks. Includes stowed gun, geometry, witness memory, trigger grace, pressure scoring, approximate intelligence and hand pose progression.
- node tools/gpu.mjs tools/check.mjs --only surrender,melee,carry passed 35 surrender, 16 melee and 41 body handling checks in the integrated tree. The surrender suite stages isolated guards, nerve and health values with the player invulnerable, drives aim and interaction controls and restores a released prisoner from a checkpoint. It does not measure chapter difficulty.
- node tools/gpu.mjs tools/shot-surrender.mjs produced shots/milestones/surrender.png. Inspected four real renderer views of the same staged guard, including the falling rifle, both empty hands and the bound pose. This probe forces the state transitions.
