# Warm Water · One excellent hour in Tbilisi

## Handoff to Claude after Gemini batch, 1 January 2027

Gemini completed and shipped four milestones on `main` and paused to preserve Gemini usage per owner request (Claude to resume next). Live Windows build updated from committed HEAD, rollback `5622a6ff` preserved in `dist/retained-5622a6ff` (22.3+ GiB of redundant old `dist/` builds, stale `assets/baked/` caches, and scratch tar/rollback captures pruned safely).

**Shipped in this batch:**
1. **One Honest Frame** (`9579296b`): Full-scale two-path photo & military lorry recovery job at Camera gate on Rustaveli, relocated Needle Co-op/Sewing stalls off Besiki St onto Shota Rustaveli Ave (`m = -76 / -72`), Giorgi garage `noRebuild` guard, and travel/layout/UI fixes. See [One Honest Frame](changes/one-honest-frame.md).
2. **Agent Testing CLI (`tools/ww.mjs`)** (`431a56f9`): Added Full-scale targets (`survey`, `survey-stairs`, `survey-new`), `roam [hour]`, `time`, `hold`, `view`, `inspect vehicles|interactables`, and multi-viewpoint `strip` contact sheets.
3. **Rustaveli & Vera Streetscape Visual Leap** (`4b1921b1`): Enabled stone planting wells on all 293 avenue plane trees, added dressed-stone verge curbs (`d = 15.08`) + 1,480+ roadside grass/wildflower/shrub tufts + cast-iron kerbside litter bins next to avenue benches, and added wrought-iron Tbilisi Juliet balconies and limestone window hoods to upper storeys (`0` new textures, `collisions: 15,440` unchanged, Ultra 1080p `14.4 ms` median vs `15.4 ms` baseline).
4. **Subsurface Signal Hijack + Rocketbox `heavy`/`sniper`/`named_section` + Prison PA Muster & Dynamic Riot**:
   - **Subsurface Signal Hijack** (`src/city/subsurface-hijack.js`): Repeatable 90 s district trunk blackout (120 s cooldown) at Relay No. 6 (`rustaveli`, `liberty`) & West Clinic (`vera`, `rustaveli`) disabling automated base MGs, muting fort alarms/repairs, suppressing war-tower reinforcements, and dimming street lamps; repeatable 45 s convoy kerb-berth reroute (180 s cooldown, gated on Relay decode / Clinic ledger) pulling live military traffic to tunnel exits for ambush/hijack.
   - **Rocketbox Soldier Upgrade** (`src/actors/types.js`, `src/actors/people.js`): Rebased `heavy`, `sniper`, and `named_section` onto Rocketbox human meshes with fitted ballistic armour/visor/pauldrons/ammo pack (`heavy`), hooded ghillie mantle/optic scarf (`sniper`), and grey greatcoat (`named_section`) — `0 MB` new assets, lighter LOD0 tris than `rifleman`, verified in `gym.mjs` (`shots/soldiers.png`).
   - **Prison PA Override & Dynamic Cellblock Breakout** (`src/city/prison-pa.js`, `prisons.js`, `prison-guards.js`, `prison-people.js`): Interactive PA muster console (`PA_LOCAL = [24.8, 22.75]`, 60 s cooldown, denied when fuse cut) turning both tower snipers and drawing patrols to the main gate for 25 s; two-lane staggered yard breakout with active guard pull onto runners and fuse-silenced `prisonAlarm` escalation.
5. **Front-Angle `gym.mjs` + `heavy` Altyn Visor Polish (`114ebb4a`), Zero-MB Unused Scanned Props (`f369ed41`), & Liberty Prison Underground Infiltration Breach**:
   - Added `--angle` / `--pose` camera orbit flags to `tools/gym.mjs` and fixed `heavy`'s Altyn helmet pivot & reflective ballistic glass slit (`src/actors/types.js`, `src/actors/gear.js`).
   - Placed 711 zero-MB multi-LOD scanned props already shipped in `assets/props/` (`src/city/scanned-dressing.js`: 71 manhole covers, 385 facade AC units, 118 power boxes, 41 utility cabinets, 23 portable generators, 17 military crates, 56 security floodlights across Rustaveli, forts, prisons and bases; `tools/scanned-dressing-test.mjs`).
   - Built **Liberty Prison Underground Breach** (`src/city/subsurface-breach.js`, `subsurface-spine.js`, `site-tunnels.js`, `prison-sites.js`, `tunnel-map.js`): connects the Relay No. 6 spine (`spur -821, -710`) directly into Liberty Prison's under-yard works tunnel (`local (-20, 31.9)`) via a 3-lane underground lock chamber (Liberty tier-1 pass, explosive blast bulkhead, and prison-side one-way escape latch) with bilingual signage, underground map markers, save/reload persistence, and replay isolation (`tools/subsurface-breach-test.mjs`).
6. **Heavy Armor Combat & Detachable Pieces + Post-Disarm Pistol/Knife Melee AI**:
   - **Heavy Armor (`src/ai/targets.js`, `src/actors/types.js`, `src/actors/armor-drop.js`, `src/actors/index.js`, `src/weapons/ballistics.js`)**: Separate front chest plate (`PLATE = 110`, 75% frontal absorption) and Altyn helmet (`HELMET = 90`, 80% headshot absorption; removed accidental `3x` head double-multiplier), zero frontal stunlock while armor holds, sparks/clangs on both, and rigid-body detachment onto the floor exposing his Kevlar backing torso and untinted Rocketbox face when each piece breaks (`snapshot`/`restore` preserves both).
   - **Disarm Struggle (`F`) Outcome & Generic Melee Enemy AI (`src/ai/index.js`, `src/ai/surrender.js`, `src/ai/combat.js`, `src/ai/fire.js`, `src/actors/guns.js`, `src/actors/poses.js`, `src/player/struggle.js`, `src/player/loot.js`)**: Winning the `[F]` rifle struggle now physically drops the soldier's primary rifle and randomly switches him 50/50 to either a drawn backup pistol (one-handed pistol rig + pistol stats) or a combat knife (`role = 'melee'` sprint-chase + telegraphed `knifeSlash` wind-up/strike/recovery); verified in `tools/heavy-disarm-test.mjs` and `gym.mjs` (`shots/heavy-and-disarm.png`).
7. **Four Zero-MB Systemic Tactical Upgrades**:
   - **Shootable Compound Floodlights (`src/city/compound-lights.js`, `src/city/scanned-dressing.js`, `src/player/stealth.js`)**: All 56 placed fort/prison/base `security_light` fixtures glow at night with shared instanced lenses + 2 pooled nearest `PointLight`s, dynamically raise player night stealth visibility (`P.lit`) inside their yard cone, shatter in sparks/glass with `15 m` AI noise when shot or blasted, obey district/prison/base blackouts, and persist across saves.
   - **Interactive Parked Car Alarms (`src/city/car-alarms.js`)**: Shooting, blasting, or melee-striking a parked civilian car trips a 12 s procedural klaxon + flashing amber headlamps (`34 m` `'alarm'` AI noise every `1.75 s`) to pull street patrols and fort sentries off post; a second shot disables the battery.
   - **Liberated Forts as Living Resistance Forward Posts (`src/city/fort-liberation.js`)**: Captured forts visibly drape Georgian crimson-and-white resistance banners on the sandbags and rear wall, stream in 2 friendly armed `rebel` fighters (within `85 m`) who open real covering fire (`ai.rebelHit` / `ai.damage`) on occupation enemies within `48 m`, and unlock a reusable `[E]` Resistance Supply Cache (`+35 HP` + `+30 AK / +12 Pistol` reserve ammo, `180 s` cooldown).
   - **Military Convoy Engine/Fuel Weak-Points & Staged Crew Bail-Out (`src/city/convoy-disable.js`, `src/city/convoy.js`, `src/city/life.js`, `src/city/army-traffic.js`)**: Shooting a Ural truck's front hood / side fuel tank or BTR APC's rear engine deck / fuel cells deals bonus weak-point damage, forces limp speed (`<= 4.2 m/s`) + black smoke at 50% engine HP, and at 0% engine HP stalls the burning vehicle (`7.5 s` cook-off), clears seated cab figures, and forces surviving driver/gunner crew to bail out on foot in combat. Verified by `tools/tactical-systems-test.mjs`, full `npm test` (`2,607/2,607` pass), and live GPU night/day renders.
8. **Wave-2 Zero-MB Systemic Upgrades (Generators, 46 Compound Fuel Drums, West Clinic → Vera Base Breach, Radio Callers)**:
   - **Interactive Portable Generators (`src/city/compound-generators.js`, `src/city/scanned-dressing.js`, `src/ai/perception.js`, `src/city/compound-lights.js`, `src/city/base-defense.js`, `src/city/forts.js`, `src/city/prisons.js`)**: All 23 placed compound `portable_generator` units now run as live tactical machines — masking player footsteps within `9 m` while running, offering `[E]` quiet sabotage (`1.4 s` hold) to cut local site lights/alarms/base tripod MG for `90 s` while luring the nearest guard (`22 m` stall sound), and rupturing in a `0.9 s` hiss + `5.5 m` explosion when shot (`~35` dmg) or blasted (persisted across saves).
   - **Expanded Compound Explosive Fuel Drums (`src/city/fuel-drums.js`)**: Extended native `fuel-drums.js` from 2 forts (4 drums) to all **5 forts, 6 prisons, and 6 military bases** (**46** interactive drums total) with solid collision cylinders, binocular scan cues, AI danger avoidance, chain reactions, and player double-tap quick detonation.
   - **Underground Breach #2 — West Clinic (Vera) → Vera Military Base (`src/city/subsurface-vera-breach.js`, `subsurface-clinic.js`, `subsurface-spine.js`, `base-sites.js`, `site-tunnels.js`, `subsurface.js`, `tunnel-map.js`)**: Connects West Clinic's Store north wall (`-1697, -1754`) through a 3-lane underground lock chamber (Vera tier-1 pass, explosive blast bulkhead, base-side one-way escape latch) and a 260 m subterranean gallery straight into Vera Military Base's under-yard works tunnel (`local (-29, 55.9)`), with bilingual signage, underground map labels, save persistence, and replay isolation (`tools/subsurface-vera-breach-test.mjs`).
   - **Telegraphed & Interruptible Reinforcement Radio Callers (`src/city/radio-callers.js`, `src/city/forts.js`, `src/city/site-guards.js`)**: Active reinforcement callers across all 17 forts, prisons, and military bases now display a pulsing amber overhead beacon + expanding signal ring, amber silhouette highlight, alert pose, and audible radio squelch during their `3.5 s` call window — dropping or disarming the caller confirms prevented reinforcements cleanly (`tools/tactical-wave2-test.mjs`).
9. **Seamless Metro Stair Entry/Exit & Living Metro Commuters (`src/metro/entrances.js`, `src/metro/forecourt.js`, `src/metro/platform.js`, `src/metro/commuters.js`, `src/metro/railway.js`, `src/metro/index.js`)**:
   - **Open Street Vestibules & Grand Marble Platform Stairways:** Opened the centre 3-door bay on Liberty Square and Rustaveli Metro pavilions into lit marble entrance lobbies leading seamlessly into a real 16-step grand Tbilisi Metro staircase (`x = -6, z = 9.4..17.4, y = 0..3.5 m`) — walking into the vestibule enters the stairwell automatically, walking up the exit stairs returns smoothly to the street vestibule, and alighting climbs out via the stairs instead of a flat platform teleport (`tools/metro-stairs-commuters-test.mjs`).
   - **Living Metro Commuters (`src/metro/commuters.js`):** Populated both station halls (`12` commuters per station, `0` extra textures) and the 3-car R46 train (`8` fellow riders swaying with train motion) with seated bench waiters, strolling platform walkers, stairway arrivals/departures, and active train boarding/alighting when doors open.
   - **TODO (deferred per owner request):** Upgrade the Liberty Square & Rustaveli Metro shafts from static stairs to animated moving **Tbilisi Metro escalators** (moving treads, moving rubber handrails, inclined shaft lighting).

**Critic-vetted Top 5 Next Highest-ROI Priorities (0 MB, campaign/replay safe, zero silent difficulty drift):**
1. **Convoy-to-Fort Logistics Loop** (`hijack.js` + `convoy-disable.js` bonnet salvage-patch + `fort-liberation.js` drive-in drop → stocked ordnance rack, 3rd rebel defender, bounty).
2. **Thin-Cover Ballistic Penetration + Supersonic Near-Miss Audio** (`weapons/ballistics.js` single-pass rifle/carbine/LMG penetration through thin wood/glass/cloth/plaster + exit splinters + procedural enemy bullet whip-crack near camera).
3. **Curated Rooftop-to-Rooftop Ziplines + Mid-Zip Drop Takedowns** (6–10 `Motor.fits()`-validated spans linking existing `roof-entry.js` roofs across Rustaveli/Freedom Sq/forts via `cable-rig.js` + `movement.js`).
4. **Vehicle-Attached Remote Mines ("Rolling Fire-Ship" Ambush)** (`player/traps.js` local-transform attachment to `vehicles.cars`).
5. **Night/Blackout Officer Illumination Flares** (telegraphed 1.8 s upward-aim flare launch during night/blackout combat → drifting shootable parachute flare raising `P.lit` in `ai/dark.js`).

**Recommended next steps for Claude:**
- Playtest uninterrupted end-to-end stealth/action runs using the new emergent loops (Relay No. 6 blackout → fort/base assault, convoy reroute tunnel-mouth ambush, prison PA muster + covert extraction, and blind discovery of One Honest Frame).
- Place unused multi-LOD scanned props already in `assets/props/` (`water_manhole_cover`, `old_military_crate`, `portable_generator`, `security_light`, `exterior_aircon_unit`) across Rustaveli & military forts (`0 MB` cost), and inspect front-angle `heavy`/`sniper` poses in live combat.
- Ask owner before pruning the 3 retained historical `dist/Baseline-*` builds (~3.69 GiB) or older sibling worktrees (~5.95 GiB).

## Earlier work · After Hours, 1 January 2027

Previous live build `5622a6ff` (rollback `2f68861d`). [After Hours](changes/after-hours.md) covers Night Bell, Two Hares, Empty Shift and gallery prints. The [quiet Night Bell test](changes/night-bell.md) timed Ward 03 using guard positions, repaired the bell and returned through Ward 02 with 100 HP, peak awareness 0.21 and no alerts. Other target wards still need quiet trials. See shots/night-bell/quiet-1798793077161/quiet-receipt.jpg.

[After Hours](changes/after-hours.md) starts at 538e063e. The signatures choice survived a real restart. Night Bell and Two Hares now appear in M → Story & jobs. Next check a blind, uninterrupted play session from street discovery and a cold restart at the repaired ward.

[Under the line](changes/under-the-line.md) is live. [Two railway commissions](changes/line-jobs.md), the revised Anton and Viktor story, metro street furnishings and [two car families](changes/estate-suv.md) shipped together. Build 2f68861d adds the adapted [R46 train](changes/metro-fittings.md) to both services and [furnished bedrooms](changes/bedrooms.md). Independent first-play discovery remains to be checked on both rail jobs. Preserve the current 144 m line and ordinary passenger travel.

[Delivery 38 and Last Departure](changes/station-release.md) are playable in Full-scale free roam after The Stairs. The passenger platforms have separate new interiors. For subsequent review, test unaided discovery and uninterrupted shelter exits after a cold reload. Do not count the two new jobs as chapters or board requests.

[Mission register](MISSIONS.md) lists playable stories, how to start them, and what remains on the drawing board. [Gameplay ideas](IDEAS.md) tracks proposals, reviews and implementation.

**Latest Windows build 5622a6ff.** Rollback 2f68861d. [Coupé correction and shape measurements](changes/coupe-shape.md). Open M to browse the city with mouse or keyboard. Click a marker to inspect, click again to pin, or click a street directly. Use Clear, right-click or Backspace. Scroll to zoom and drag to pan. Esc → Gear shows stolen prototypes and pins. Both Gear and Field guide open the [base and prison dossiers](changes/site-puzzles.md). This build also contains the [stair and ladder expansion](changes/roof-census.md), four northern interiors and [geometry updates](changes/asset-review.md).

For the new tower select **Shops & leisure → Iveria Hotel** in Full-scale. Walk in from Rustaveli Avenue at the Vera boundary. Call the [lift](changes/hotel-lift.md) with E, walk in and aim at one of its two brass buttons to choose your destination. The lobby, floor 19 and roof are playable. At the forecourt, E at a parked car door steals it. See [modern vehicles](changes/modern-vehicles.md), [wardrobe](changes/nearby-people.md) and [package costs](changes/asset-costs.md).

After One More Turn, choose **Story & jobs → The Second Key · Wedding hire** in Full-scale. Stow the weapon with 0 and use E at the posted hire order. See the [mission routes and evidence](changes/studio-handoff.md). The officer arrives in the [pearl sports coupé](changes/coupe.md) followed by an SUV. After recall and before signing, hold E at the empty car to steal it. This costs the driver the hire.

Stop 5–10 metres short of a [staffed checkpoint](changes/vehicle-checkpoints.md). Civilian traffic turns back between 22:00 and 06:00. For a military ride, hold E to tie a soldier who surrendered today, review the code in Esc and answer with 1–3. Use 4 to withdraw and drive away. A taxi lifting the arm does not authorize your vehicle. See [quiet routes](changes/quiet-routes.md) for twelve verified approaches. Follow-ups include saloon instrument clearance at steep downward angles, a safe save beyond the Sololaki wicket after nonlethal extraction and a full native delivery to the relay after inspection. Keep the earlier [street guide](changes/city-play.md), past unverified heists and camera obstruction checks separate. Do not import private handoff branches.

### Occupation and passage roadmap

1. Verify and release the six large military facilities separately. Check both public access and actual guard connectivity from the city network. Exercise a three-pass theft, a loud gate, power loss, a vehicle approach, the Mast walker and a real save/reload. Do not promote an inactive or disconnected garrison.
2. Vary the 14 pickets, 5 forts, 6 prisons and 6 large bases. Track approach geometry, recognizable equipment, guard movement, weapon roles, road interference and at least one feasible quiet window per location. Compare before and after capture in the same camera. Retire only local occupation duties while preserving unrelated civilian routines. A completed rescue of one person does not clear a prison.
3. Census tall buildings by walkable street frontage, roof geometry and actual reachable footprint. Separate distant scenery, mission-critical or landmark exceptions, and ordinary eligible blocks. Pilot a სადარბაზო vestibule and a continuous stair flight to the roof using real player capsules, soldier search and return paths, doors, collision, nav baking, old saves and streaming. Report measured coverage before extending by block type. The first two-stop hoist serves a single Rustaveli block. A shared elevator would need physical passenger clearance, AI boarding and call priority, interrupted rides, save safety and patrol tests before deployment to other buildings.
4. Connect below-street routes through real openings. First validate two surface mouths, both directions of travel, a one-sided obstruction and recoverable progress after reload. Continue into linked districts, hillside bunkers and a disused hospital with card and blast options. Match ground cuts, terrain occlusion and nav across campaign and replay. No automatic roof or underground transfers.

Beyond the Sololaki, Freedom Square and Rustaveli gallery, survey the next physical links toward Vera and the hills before cutting entrances. The hillside bunkers and disused hospital still require design, construction and proof. Audit the 37 unopened tall survey blocks, the separate Old Town shells and the 3–4 floor stock. Test partial capture, local patrol thinning and one real quiet window per site before treating the shared guard variants as distinct puzzles. Recheck the same named public streets, missions and escape routes after each bake.

### Dependencies beyond Relay No. 6

Only Relay No. 6 is built in the connected network. The following are working names for proposals. Keep the two staged Metro journeys and Lamp Nine separate.

- **Betlemi Pump House, Baths.** Survey a southern branch from Sololaki, the ravine grade and two real street stairs. Keep the mission descent and detention yard perimeter intact.
- **West Clinic, Vera.** Survey a branch beyond Rustaveli into an abandoned hospital. Choose an ordinary footprint outside mission areas. Check space for an infirmary and a surface exit, a quiet records card, a breach route and an inside release. Keep critical progress independent of remaining explosives.
- **Ridge Defences, Mast.** Find a hillside adit and a separate high exit beyond Vera. Check mountain terrain thickness, streamed sight lines, cliff falls, a generator bypass and standing AI clearance. No exact building or tunnel alignment has been chosen for any of these extensions.
- Use the [37-address breakdown](changes/roof-census.md) to choose the next court or narrow approach. Test both ends of a chase and the separate timed noise investigation. Autonomous rooftop reconnaissance and shared passenger lifts remain unimplemented.
- [District guard routes](changes/occupation-variants.md) document six pairs of prison and research patterns. The 14 pickets still share four plans. Keep a checklist of real, unassisted quiet approaches, guard response, local troop counts and visible withdrawal after liberation. Do not infer all 31 playthroughs from path tests.

Next play questions: can a person find the cable and the Betlemi approach without the bot’s knowledge? How does a person find the last three defenders? Test at street height before adding guidance or changing enemy behavior. The linen shopper can now lift the bag from the shelf and flee with it. There is no person-to-person handoff. Keep the 82 m Lermontov picket spacing. Local shots/milestones/lile-hotel.patch remains an unshipped planter trial.

**09:36 verified Windows delivery 9a04a68.** Full-scale Baths cable cue merged from Claude dc0305c under ART-036. Optional, subtitle-only. The packaged campaign scout freed Zaira and disabled the north alarm without being seen. Keep patrols and difficulty intact. See docs/changes/cable-cue.md for both trials and their limits.

**Visual delivery 125af5c, included above.** Parliament street-level foundations, garden trees, character joins and the Avlabari skyline. For repeatable views and reference footage use docs/changes/visual-benchmark.md and docs/changes/gameplay-references.md. Both CC0 texture trials were rejected on visual grounds. See docs/changes/asset-scout.md. Remaining issues include flower placement across the path, bare riverbank and pavement trees with no cutouts. Review these before adding more detail.

**08:47 verified delivery 003623e.** Release hold lifted. Winter transition, full packaged walks and 720p map passed, see LOG. New mission preload work must pass both full walks and a Winter return. No further cache regeneration needed unless geometry changes.

**Owner returned · 30 December, 08:58.** Overnight timer stopped. Owner approved “Wait… now” for the cable. Claude confirmed via ART-036 at 09:12. Keep guards, balance and difficulty intact.

- Second pass, 09:03. Give Otar’s flank a physical cover cue based on the pursuit trial. Keep Luka’s folded case visible and its current map directions useful until he recovers it or gives up. No new triggers, loot, actors or mission gates.
- Design lead and critic review first-hour choices. Manager owns visible picket stocks, audit walks the red rug under pursuit, portraits owns Zaira’s apron, armory handles hit feedback and iteration owns relief continuity. Main integrates and packages.
- Main also owns the intelligence pass. Known relief destination in binoculars and identification toast. Pinned disembarkation point expires with that assignment. Exercise hidden, identified, partial, destroyed and reassigned loads.
- **The first voluntary detour** — return to the last question in changes/vision-hour.md. Compare heading straight for Freedom Square with taking one nearby picket first. Find what the player sees on the street that would justify the risk. Check existing evidence before duplicating a test. Use the manager for gameplay critique and a visual reviewer for what the street communicates. Prioritise a tangible visible consequence of the existing liberation state over another menu or checklist. Preserve difficulty, rewards, patrol rules and optional access.
- **Follow-up** — monitor the occasional blockage near (-758,-560) on the second pass of the Square. Direct crossing succeeded on three of four packaged passes on 3833422. New walker uses a normal sidestep/jump and records hits, stops on unresolved obstruction, no recovery teleport. No general collision changes. Earlier CPU submission flags 27 and 33 in the visual report are unresolved but no sustained stall measured in live play.
- **Check work before continuing** — `node tools/team.mjs inbox`, `node tools/gpu.mjs list` and `recent`. Main owns releases. Claude owns the district bot, lockups and traffic. Only merge ready commits. Do not repeat completed checks without cause. See LOG for rescue outcomes, native phone, all 14 outpost approaches and the packaged freeze fix.

- Delivered physical access checks, district save and reinforcement corrections, chapter and binocular warnings, two courtyard stories, architecture and soldier shading, a licensed prop and regression tools. Read [the district scenarios](changes/vision-hour.md), [native automation](changes/city-check.md) and [visual workflow](visual-loop.md).
- Prioritise any outstanding failures in the latest log first. Keep civilian starts outside enemy perimeters and preserve required infiltration, escape, rescue and mission access.

## The experience we want

Set out on a mission, spot an opportunity, attract a patrol, escape through a courtyard, intercept a convoy and return to find the original situation changed. The player should be able to understand what caused the change. Aim for one continuous, rewarding hour, including time spent wandering without an objective.

## Ranked priorities

1. **Geography and urban density.** Make Abanotubani to Freedom Square enjoyable on foot. Use real street photos, maps and walkthroughs. Fill empty strips with recognisable blocks and connect courtyards, alleys, stairs, rooftops and interiors. Check slopes, collision, district identity and the view from both ends of every shortcut.
2. **People and animation.** Investigate reusable, appropriately licensed skeletal animations and motion capture. Prioritise starts, stops, turns, foot placement on slopes, weapon grips and transitions into cover. Add civilian conversations and routines, gestures, injury, surrender and death reactions. Inspect motion from both sides in gameplay.
3. **A living occupation.** Connect the existing base, convoy, patrol, rescue and resistance systems. Start with one interrupted resupply and follow its consequences through departure, return and save/reload. Keep distant simulation cheap. Candidate relationships are below.
4. **Combat feel.** Iterate on the same courtyard encounter using stealth, a firefight and a retreat. Review recoil, weapon weight, reloading, impact debris, penetration, directional echoes, enemy callouts, injury, flanking, suppression, retreat and discovery or movement of bodies. Compare actual play footage with commercial shooter references. Preserve challenge and leave difficulty presets alone.
5. **The military base.** Make preparation matter. Evaluate stolen transport or uniforms, underground entry, a recruited informant, disrupted power and communications, a rebel diversion, a night wingsuit landing and a dangerous tank assault. Let the outcome change nearby occupation. These are options to test, not promises to implement every route.
6. **Campaign identity.** Give Tako more personal stakes through Georgian speech, neighbourhood gossip, family, food, humour, religious life, Soviet infrastructure and tensions inside the resistance. Develop a recurring antagonist who responds to the player's actions. Give rescued neighbours reasons to reappear.
7. **Visual quality.** Prioritise people and building geometry, then terrain, vegetation, light, atmosphere and shadows, then guns, vehicles and props, then UI. Build toward 40 repeatable views and short sequences. Compare matching shots, inspect them and record frame pacing, CPU, RAM, VRAM, package size and development scratch space. Keep 720p, 1080p and 1440p comparable. Investigate 1440p stalls with presented frames before changing defaults.
8. **Autonomous playtesting.** Start early alongside the first milestone. Extend the short scripted sessions toward 15–30 minute runs for a newcomer, stealth specialist, aggressive player, explorer and someone trying to break the game. Capture decisions, navigation failures, missed prompts, deaths and video or screenshots. Distinguish fair difficulty from bugs. Record any setup shortcuts and avoid claiming a staged check proves a complete playthrough.

### Occupation ideas to test

| Action | Possible visible consequence |
| --- | --- |
| Destroy a supply convoy | Nearby posts use up ammunition and wait for a physical replacement delivery |
| Disable communications | Slower, less coordinated reinforcement |
| Steal a military vehicle | A new way past a guarded entrance |
| Free prisoners | Some later join resistance cells |
| Harm civilians | Fewer witnesses offer useful information |
| Repeatedly ambush one road | Rerouted convoys or a new checkpoint |
| Secure neighbouring posts | Rebels patrol openly and streets become safer |

Audit what already exists before building. Prefer a few connected behaviours that players can notice, exploit and interrupt.

### Suggested effort for the next cycle

| Area | Share |
| --- | ---: |
| Geography, architecture and street detail | 25% |
| Character animation and behaviour | 20% |
| Occupation and emergence | 20% |
| Combat and the base | 15% |
| Testing and optimisation | 12% |
| Narrative and cultural identity | 8% |

These are planning estimates. Coordinate Claude's assets, vehicles and physical interactions through HQ before allocating work. Defer distant districts, mass weapon additions, unrelated quest batches, multiplayer, engine migration and expensive effects that mask weak scenes.

## Keeping the plan current

The lead maintains this file. Use the [shared log](LOG.md) for shipped results and [HQ](hq/README.md) for live ownership. Earlier NEXT and HANDOFF lists are background where they differ from this plan. The owner's latest instructions take precedence.

- At startup or after compaction, read **Resume here**, the latest log entry and team status/inbox. Reconcile them with the actual build and branch. Preserve any pause.
- Before a milestone, record its intended player outcome, owner, test and next action in **Resume here**. Afterward record the build, evidence, limitations and remaining work in LOG.md, then move the resume point forward.
- When a request arrives mid-run, add a dated line below with its priority, owner and status. Say whether it interrupts, runs alongside or follows the current milestone. Preserve the exact return point for interrupted work. Apply explicit changes of direction and retire superseded items.
- Before handing off or pausing, update outstanding decisions, unmerged submissions and the next action. Keep the checkpoint short. Move completed detail to the log.

### Changes and interruptions

- 2026-12-29 · Owner paused development to conserve usage. Roadmap recorded. The subsequent alarm integration request is complete. No new assignment sent.

- 2026-12-30 · Owner resumed work with aggressive parallel teams. Integrated the street and district changes, access safeguards and follow-up work above. No separate assignment is pending for Claude.
