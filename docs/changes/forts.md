# Full-scale installations

Runtime on main in 190edbe and 7ced241. Geometry and control anchors come from fort-sites.js and fort-geometry.js. The compact layout carries the archive through a transfer. Enemy placement, sabotage and awards begin after The Stairs enters free roam.

## Approach

Stow weapons on public streets. The compound interior is restricted even when holstered. Carrying an exposed weapon up to 36 m from its centre allows guard perception to run normally. Light, occlusion, direction, recent sightings and stealth still matter. Pin a site from the operations map to approach it. At 31 m its pin clears so the compass can point at the local control.

Cut the red alarm or hit its panel with a bullet. Enemy bullets can break the same panel. A sighting starts a 3.5 second call. Stopping the witness, disabling the box or a resistance jam can interrupt the call. Local combat can still draw attention. Sabotaging the signals station disables other yard alarm calls. The alarm report goes to occupation through city:fortAlarm, keeping independent story alarm objectives untouched.

Hold E at the amber control to sabotage a site. You can withdraw after sabotage and return later to capture. The detention yard records begin supplying intelligence only after capture. Defeat or accept the surrender of all five soldiers, lose pursuit and hold E at the flag. The normal capture award is 300 XP, 105 GEL before bonuses and three reputation. An unseen capture adds 150 XP. Existing difficulty settings are untouched.

## Persistence and cost

Five fixed rosters use stable IDs. Active sites check guard activity every 450 ms. A nearby garrison materialises within 185 m. Beyond 235 m, only unseen, untagged guards who can safely withdraw may stream out. HP, armour, tag, a returning soldier's position, surrender, alarm damage and sabotage persist. A fallen member stays absent until replenished by the shared finite truck pool. Surrendered soldiers have a distinct protected vacancy. From 68867fd the prison and barracks use a nearby road stop and a longer walk. Run node tools/fort-routes.mjs and node tools/gpu.mjs tools/test-fort-relief.mjs. The latter stages casualties and truck arrival, advances AI and garrison time separately, and checks the two long approaches without simulating moving traffic. A live relief truck only changes roster health on actual arrival. Capture closes the roster permanently.

## Checks

Run node --test tools/forts-test.mjs and node tools/gpu.mjs tools/test-forts.mjs. The latter stages roaming, positions and casualties with AI decisions suspended. It exercises guard placement, actual ballistic collision with one alarm, four held wire cuts, console and flag holds, capture events and ledger restore. It does not establish combat balance or demonstrate a complete stealth run.

All four offline tests passed. The staged city trial passed on 7ced241 with five guards at each site, five working alarm interactions, five sabotage and capture receipts and no runtime errors.
