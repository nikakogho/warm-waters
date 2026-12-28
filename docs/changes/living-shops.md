# Living city · street economy

Branch codex/living-shops. The main integrator owns campaign wiring, map markers, the city save envelope, GPU coordination and packaging. Run from the merged checkout with the real dependencies.

## In the game

Open the street index on M and pin the green ₾ markers. Walk to a counter while it is quiet and press E. Use up/down or W/S to browse, Enter or Space to confirm and Escape or E to leave. The pointer also works. The game is suspended while the shopping panel is open. Expensive or unavailable rows show the reason. The local prices skill reduces purchases by 15% with rounding. One dressing sells for ₾12, well under its discounted purchase price.

| Service | Position (x, z) | What changes |
| --- | --- | --- |
| Safehouse | -382, -222.4 | Store up to 8 dressings and 180 rifle rounds. Rest until 06:00 or 21:00 for ₾18. A timed job blocks rest. At level 3 a ₾750 refit doubles capacity and raises healing from 35 to 75 HP. |
| Bakery | -319, -222.4 | Shoti or khachapuri restores 12 or 32 HP. |
| Pharmacy | -288, -222.4 | Buy or sell field dressings and pay for treatment proportional to missing health. |
| Garage | -232, -222.4 | Bring damaged vehicles within 18 m, stop and exit. Repair price scales with damage. Burnt-out vehicles can be rebuilt for ₾530 after flames die. Keep the collection bay at -241, -224 clear. |
| Vera workshops | -274, -485.6 | Buy reserve ammunition, fit suppressors, red dots and larger magazines, or buy an SMG, shotgun and launcher from levels 3, 4 and 10 respectively. |

A counter is a staffed, open street stall against a facade. The clerk is ambient, not a combat actor. No shop changes preset difficulty. The arms dealer uses the existing weapon API. To direct a modification to a specific compatible weapon, equip it before visiting. The locker stores dressings and loose AK rounds, not full weapons. The economy, car condition, active inventory and locker are saved in the same city envelope on leaving after a trade. A later quiet autosave can retry if saving is blocked. Wreck recovery uses the existing vehicle and ID.

## Validation

- node --test tools/shop-test.mjs covers prices, bag and reserve limits, level gates, trade conservation, attachment ownership, sleep, timed jobs, repairs, rebuild conditions and upgrade restoration. Seven tests passed.
- node --test tools/shop-access-test.mjs builds the integrated northern terrain and real collider BVH. Two tests passed, including E target selection on the actual player interaction module at all five counters and 65 vehicle bay clearance samples. No AI or frame rendering in this test.
- node tools/gpu.mjs tools/shop-live.mjs stages the wallet, health, scout and counter approaches for real E targeting, keyboard purchases and a city profile reload. Temporary screenshots use the ww-shop- prefix.
- The merged Electron run passed with all five correct player prompts and no game errors. The staged wallet went from ₾1,125 to ₾634. Reload restored that balance, one carried dressing, one stored dressing, an AK suppressor and 320 vehicle HP. Checked the bakery exterior and arms panel visually. The street screenshot captured the prior prompt fading out immediately after teleportation. This run did not drive between counters.

Source commits on the feature branch were 2b1ce4a, 12ebbaa, 87db72e and fb43672. The merged hashes may differ.
