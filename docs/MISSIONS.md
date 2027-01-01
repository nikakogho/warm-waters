# Warm Water mission register

**Live Windows build 5622a6ff · 1 January 2027.** Seven campaign chapters. Two linked optional missions follow the finale on Full-scale streets. The city also has standalone jobs, 21 Full-scale notice-board requests (20 in Compact), local encounters and military operations. These are different ways of counting content. A map pin, alternate ending or extra approach does not add a chapter.

**Rollback 2f68861d.** After Hours adds [Night Bell](changes/night-bell.md) and [Two Hares](changes/two-hares.md), [Empty Shift](changes/empty-shift.md) and [the tiler’s returns](changes/line-prints.md).

**Earlier in 2f68861d.** [Detailed railway coaches](changes/metro-fittings.md) now run in the passenger halls and service tunnel. [Bedrooms](changes/bedrooms.md) changed without moving the physical obstacles. Both rail jobs have [guided play evidence](changes/line-jobs.md). The live package includes the revised coupé and seats, 29 packaged camera checks and the wedding theft, exit and garage reload evidence in the [release record](LOG.md). The new package adds lead discovery (8b166f49), chassis and driver changes (2f78aee3, 57c01bd7), street fleet and theft persistence (8a18886e), and a [dark red coupé](changes/coupe.md) in Vera before the wedding (80450ca3, 9945f40a). Taking a street car never advances the wedding.

**New in 668a20d2.** [Under the Line](changes/under-the-line.md) opens a shared rail corridor, two jobs and the revised wedding encounter.

**Earlier in 4e06869e.** [Delivery 38 and Last Departure](#two-new-free-roam-jobs) are integrated after the fleet package. Neither changes the [campaign registry](../src/missions/index.js) or the board count. See [release evidence and asset credits](changes/station-release.md). [Studio backlog](#studio-backlog) tracks reviewed scripts. [IDEAS.md](IDEAS.md) tracks separate recurring pitches.

## After Hours · Full-scale after The Stairs

Use M → Story & jobs between assignments. Compact retains completed state, and mission replay leaves both activities out. These are independent of the seven story chapters.

| Start | Player choice | Return |
| --- | --- | --- |
| Night Bell · Vera, West Clinic street stair | Read Lamara’s note and compare the three spoons. Hold E and step back at the matching ward. Release in the green band or use the permanent red cutter. | The repaired bed can still call the nurses’ desk. The green RING button can draw a guard. A severed cord stays dead. Both outcomes pay 120 XP once. |
| Two Hares · Iveria forecourt after dark | Park with a headlamp shadow centred in each moon. Change the shutter on foot with E for a solo show. | Watch the silhouettes, then find the resulting print in the lobby. The maker’s workshop appears on the map after the first performance. Both prints can be collected. |

The [pitch decision](changes/after-hours-selection.md) records the other four ideas and their dependencies. See [playtest notes](changes/after-hours.md) for initial reader confusion and the stages of both jobs.

## Under the Line · Full-scale city after The Stairs

Two independent commissions worth 140 XP each. Both are optional, with separate progress and one award per job. Compact archives the state. Replays do not start either job. M → Story & jobs pins the appropriate passenger entrance. Follow **Track access** instead of boarding the centre car and hold E at the end door. The station scene transfers to a shared fictional 144 m passage. On this side, patrols, moving trains and city physics are live. The end doors return to passenger service while calm. Both sides also connect to [older galleries](changes/live-line-geometry.md) on foot.

| Start | Task | Permanent result |
| --- | --- | --- |
| The Count Is Wrong · Rustaveli Metro, north wall west inspection board | Cross to the guarded weigh room, arm the scale, stay close for a complete reading, print the strip and match the overloaded coach by symbol | The empty declaration becomes an inspection order. A wrong report needs another measurement. |
| Hold Still · Liberty Square Metro, north wall east mosaic | Recover two pieces from the workshop, fit them between trains, then let a passing train press the rubbing | The restored panel preserves the station name or the workers’ signatures. |

See [player directions](changes/under-the-line.md), [mission detail](changes/line-jobs.md), [design selection](changes/line-selection.md) and [recurring ownership](IDEAS.md). Test blind discovery separately from scripted walks.

## Find a mission

Start **New campaign → Full-scale streets** for the complete city. Use **M → Story & jobs**. Click once to inspect, again to pin, or select with arrows and Enter. **S** in the street index returns to the story lead. Walk to a marker and look at the actual person, paper or door. Use **E** at its prompt, holding it if a progress ring appears. **0** stows a weapon. **B** scouts. **Esc → Recent messages** recovers missed dialogue this session. Check Papers for documents.

If a lead is missing, check the chapter, layout, alert and current escort first. Finish a board request or return it with **M → R → Delete → Enter**. Carry a stolen prototype out, get a prisoner safe or finish the handover before travel. Save on foot after breaking contact and check the confirmation. Mission replay has separate checkpoints and results. It grants no campaign receipts.

## Campaign order

These seven IDs come from [the registry](../src/missions/index.js) at 799eb1e2. The hidden test map is excluded. [Trips](../src/city/trips.js) and [chapters](../src/city/chapters.js) define progression (6a379c70, 92635f18). Campaign systems owns transitions and the story team owns the corresponding mission and dialogue. The older [plot proposal](STORY-ARC.md) preserves design intent. Use the runtime for current order and available endings.

| Order and ID | Shipped chapter | How it starts and what advances it |
| --- | --- | --- |
| 1 · baths | Warm Water | Start in Abanotubani. Descend to the baths, rescue neighbours, clear the garrison and raise the flag. After scoring, M then C locates remaining captives. Leaving for Betlemi ends the last rescue window. |
| 2 · stairs | The Stairs | Meet the resistance at Betlemi with E. Hold to confirm if anyone is still held. Reach the long roof, scout the post, cut the searchlight feed, recover the radios and escape. Look for Overdue **before** finishing. Completion opens city free roam. |
| 3 · winter | The Second Winter | From the square take the Gudauri bus. Ride the lift, disable the avalanche weapons and ski to the trapped bus. V changes skis. This trip leaves the street simulation. |
| 4 · cups | Two Cups | After Gudauri, enter Nanuli’s Sololaki courtyard and climb the outside stairs. Hold E for tea, follow the struggle prompts and escape the house. |
| 5 · vera | Lamp Nine | After Two Cups, descend the Vera Park shelter shaft. Take the evacuation plan for M, find Gia, open the desk with Vetrov’s key or Nino’s picks, restore power if needed and finish the broadcast before leaving. |
| 6 · rustaveli | Last Dispatch | After Lamp Nine, enter the dispatch passage. Recover both lists, disconnect the radio, break pursuit and hand over outside Rustaveli Metro. Carbon Copy can help. |
| 7 · mast | One More Turn | After Last Dispatch, hold E at the lower funicular. Take the tower radio from the balcony and reach the wheel operator. This unlocks Wedding hire. |

Full-scale plays chapters 4–7 in the live city. Compact uses the street phones and its own operation routes. See [CITY.md](CITY.md#continue-the-story) and [replay routing](../src/core/replay-route.js). **Next campaign check** — walk the uninterrupted seven-chapter chain in each layout, resume after each transfer and verify that replay results stay isolated. Individual chapter probes and staged receipts cannot establish that result.

## The Second Key and In Person

**Shipped as optional Full-scale free-roam missions in one saved visit.** Neither occupies a chapter-select slot. Compact carries the visit as data. The two missions share a record but require separate decisions. [Visit controller](../src/city/key-visit.js), [signature rules](../src/city/key-state.js), [review](../src/city/key-review.js) and [handoff](changes/studio-handoff.md).

### The Second Key · Wedding hire

The same story received a new scene in 0d244d94. The son asks for a portrait with the commandeered red coupé. This request is optional to witness. The armed escort, custody, deal and refusal branches remain available. Later the colonel remembers the earlier decision.

1. Finish One More Turn. Clear other escorts, requests, Dead Letter and active operations. Leave the Metro, funicular or boxing session. On M choose **Story & jobs → K · The Second Key · Wedding hire** on Rustaveli. Look for the outdoor Hire 47 desk, not an interior hall.
2. Press 0, then use a fresh E at the posted driver’s copy. The paired dispatch radio needs both Last Dispatch and One More Turn. Use E there for a quiet recall, including with random surrender disabled. An ordinary visit lasts 45 seconds before another lap if the car is usable. A partial legacy record without the radio pair still allows publication at the appointment.
3. The moving encounter is an alternative. The lieutenant drives the wedding coupé (dark red) with a separate armed SUV escort. The street controller checks an obstruction by the player’s vehicle and an armed player on foot near the stopped coupé for four seconds. If he yields, identify him at the desk and take custody in person. Killing the escort is unnecessary.
4. Use E beside the lieutenant to accept custody. Keep him in sight and lead him to the contact. A separation over 65 m ends the handover without a signature. At the contact both people must be present. Hear both offers, then use E at the chosen object. No reading timer. The officer must still be within 4 m of the contact when signing.

| One recorded outcome | What changes |
| --- | --- |
| Keys | Return the hired car for the couple’s departure. |
| Staff | If the car is wrecked or stolen, the commander supplies transport. The original car’s loss persists. After recall, holding E by the empty coupé before signing transfers it to the player and costs the driver the hire. |
| Hearing | Choose the forms. The couple walks and claimants arrive. No prisoner release is promised. |
| Published | Use the notice after reading the order, at an appointment or after death. This forgoes the exchange and suspends the exception. The death flag survives publication. |

### In Person

After **any** recorded outcome, wait eight seconds of game time. Return to the same contact on foot, calm, unwatched by a search and holstered. Use E to accept the optional contract. Follow the new pin to the Granit transport annex. The father is a separate serving commander. Challenge his signature with E at the ledger while he is alive, unrestrained, nearby and unaware, or confront him. Secure a surrendered commander with E for custody. Killing him after surrender voids the contract. The record distinguishes a ledger challenge, custody, a combat kill, death by another cause and a failed contract. The prior agreement survives all five. Leaving the offer open is valid.

**Owner premise and adaptation.** The [original brief recorded by the studio](changes/studio-proposals.md) called for a spoiled adult son driving a luxury sports car under armed escort, a live kidnapping to force a local warlord’s hand, then a later assassination mission against his father. The [reviewed version](changes/studio-vetting.md) casts the pair as fictional Granit officers, Lt Anton Sokolov and Col Viktor Sokolov. The signed exception and eleven outstanding transport claims explain the father’s personal appearance. The player can compel an exchange, publish instead, and later pursue the father or challenge his authority. The campaign’s Belsky arc, civilian protections, prison rosters and district control remain independent. The early prisoner-for-son bargain, indoor wedding hall and guaranteed release were never shipped.

| Responsibility | Evidence and remaining work |
| --- | --- |
| Discovery · fleet release | 8b166f49 adds a pause hint, one quiet notice per offer, prerequisites under **M → Story & jobs**, and details for Roll call and Homecoming. Pins expire when their action disappears. [Ten focused checks](../tools/key-leads-test.mjs) cover saves, replays, blocked offers and pin continuity. [Native controls](../tools/test-key-leads.mjs) passed at 1280 × 720 on development ac31c499 with staged chapter and hearing receipts. Check discovery on 9945f40a and ask a player to find both leads without instructions. |
| Visit designer and campaign integrator | 0412b2a8, fa62bc3d, 92635f18, 39066fa7. Five focused suites passed 30 checks including legacy and Compact data, seat transitions and surrender settings. Recheck safe saves after leaving the guard, interrupted custody, concurrent patrol ownership and reloads after each outcome. An immediate custody save was refused in the native test. |
| Site and route owner driveguide, vehicles owner phone, cast owner props | 06474474 packaged appointment, walking exchange, signed keys save and reload. Alternate branches reused staged states. Obstruction proof stopped at surrender. 472b546d changed distant traffic later. 8118196b and 5c4e2f55 brought the [premium coupé](changes/coupe.md) and a packaged theft, 5.115 m drive and garage save. Repeat an uninterrupted street interception through signing in traffic. |
| Review owner critic | e1c09702 and [handoff evidence](changes/studio-handoff.md#verification). A staged keys outcome led to a 77 m walk, contract acceptance and calm ledger challenge. Native arrest and combat outcomes remain to be checked. Run a blind discovery trial before claiming players understand the dispute or find the second offer. |

## Two new free-roam jobs

Both open on Full-scale streets in free roam after The Stairs, outside a running chapter. Neither requires the wedding or a finale receipt. Compact preserves the records without running these encounters. Replay grants neither. The [map directory](../src/ui/directory.js) puts the showroom and shelter in different groups.

### Delivery 38 · Rustaveli

**M → Story & jobs → 38 · Showroom.** Enter on foot. The paid invoice identifies Granit’s dark green saloon. Portraits show the same officer taking repeated deliveries while the family has waited two winters. The child’s drawing identifies the family car. The [visit](../src/city/showroom-visit.js) separates buying the blue car, delivering the family’s keys and stealing the military car.

- **Buy** with E at the sales counter when clear of pursuit. Browse with W/S, pay with Enter or leave with Esc. The blue coupé costs ₾420 or ₾357 with Bargain and grants permanent title. A sale leaves the ticket and fleet car available. The [V12 Goblin](changes/asset-goblin.md) costs ₾1,800 or ₾1,530 with Bargain. Clear the kerb, then buy it on the second row. Turn left outside and walk past the fleet shutter to the green car. Both purchases are optional and independent.
- **Quiet handover.** Holster with 0. Use E at 01 red cloth, then 02 blue leather, then call 38 at the desk beyond the red samples. Treat injured visitors before proceeding. Watch the family receive the keys and the guard inspect the receipt. Service opens during the diversion. Request another check if needed. Witnesses can still raise the alarm.
- **Alarm.** Use E at the emergency release, including after starting the samples, to open both shutters. For either theft route, hold E at the dark green saloon and drive that car out to Rustaveli. Crossing into the street resolves the theft. Reading, buying or calling a number alone leaves it open.

[Independent vetting](changes/showroom-vetting.md) c4b93ffe selected Number 38 plus The Delivery Photograph. See [proposals](changes/showroom-proposals.md), [critique](changes/showroom-critique.md) f728ecfd and [handoff](changes/showroom-handoff.md) d5692226. Designer owns the visit and map (6d25e4ed, 3f8602a4), tunnels the site and shutters (0ea822f0, 3bd71012), ideas the family and gallery, ideascritic the cars and threshold (6cb5ad88), studiojudge sales (49eb4073) and propart the watch.

### Last Departure · Liberty Square shelter

**M → Shortcuts → Last Departure** or cycle foot escapes with F on the map. Follow the pin to the Rustaveli service stairs. At the foot turn left, follow the right bend and turn right into the first green spur before Relay No. 6. The [shelter](changes/liberty-shelter.md) is separate from the passenger platforms. Finish conflicting jobs and inspections first. Enter on foot with empty hands and watch for three guards.

Hold E for 1.3 seconds at the northwest desk to take the blue passenger list. Spend it once for 140 XP and one saved [station outcome](../src/city/station-shelter.js).

- **Close the register.** Lose the patrol, then hold E for 2.2 seconds at the bunk shelf. Holster with 0 for permanent passage once pursuit ends. Filing cannot remove an active pursuit.
- **Call a decoy.** Hold E for 2.5 seconds at the south intercom. The false departure draws patrol attention north and marks eligible targets if any remain. Future checks stay in effect.

Rooflead owns structure and navigation (51eb4470), peopleart the visuals, recon the patrol and choices (3d88d350) and shift lead the access pin and saved state (36f309f2).

**Evidence.** Native [showroom checks](changes/showroom-handoff.md) came from staged pavement starts. The inspector walked behind the ticket partition and the family received their keys. The quiet exit preserved 100 HP and a single saloon on reload. Changing from red cloth to the emergency release brought real fire, 78 HP in the car and an alarmed exit. The [V12 proof](../tools/test-showroom.mjs) staged the balance and verified one car after a 12.84 m drive, reload and rollback. The packaged blue coupé sale passed a drive, on-foot save and cold reload with one owned car and no theft. The purchase tests do not measure time to earn the price.

The [shelter choice tests](../tools/test-station-shelter.mjs) started in the intake office. Both branches kept three guards alive and 100 HP. An exposed decoy attempt led to detection. Using the east wall kept the caller hidden and drew the guards 16.30, 7.11 and 5.96 m north. A separate [street walk](../tools/test-shelter-walk.mjs) used 20 waypoints. A continuous quiet journey and cold reload of each shelter outcome remain open.


## Optional street roster

The following entries are shipped. Each row groups a thread with its consequences. Unless otherwise stated, look in Story & jobs after The Stairs on Full-scale streets. IDs in this section identify source or integration changes, not claims of complete live playthroughs.

| Thread | Access, controls and consequence | Maintainer and evidence |
| --- | --- | --- |
| Last chance at the baths | After the flag, use M then C to find captives before departure. Clean sheets can provide the cable clue to Zaira. This is a continuation of chapter 1. | Campaign · 8d7f8975 · [last call](../src/city/last-call.js) |
| Overdue | During The Stairs, before completion, accept at the gold book box. Use the west reading-room door, optional returns chute and gold drawer. Return the index after losing pursuit. The offer requires the reading-room doors. | Infiltration · 03f021be · [controller](../src/city/reading-room.js) |
| Roll Call → Homecoming | Both layouts. E at the square kit, both repeaters in either order and the hill transmitter. After all four visit Nanuli at the Blue Key, check the ledger and bakery receipt, then choose a page. Compact uses the kitchen and cellar. | Campaign · 0f3322d9, f45888cf · [Roll Call](changes/cityjobs.md) |
| Cold water | Rescue Otar at the baths. After The Stairs find O on Lermontovi, stop with a seat available, sound H and wait for him to board. Drive toward the baths and lose pursuit. | Family rides · f85dc6f4 · [ride](changes/father-ride.md) |
| Dead Letter | D at Parliament. Scout with B and hold E for the search order. Warn Nino within 95 seconds. A sighting costs 35 seconds once. A clean warning before Lamp Nine enables the desk shortcut. | Infiltration · f85dc6f4 · [order](../src/city/dead-letter.js) |
| The Night Register | Hotel Lile on Rustaveli. Scout with B, optionally use the phone or breaker, hold E to copy the list. Use the drop box or lose pursuit and call Lela. The copied list can enable a planted transfer order after collecting the Besiki lockup list. | Hotel and lockup · ef3cef0, 052def28 · [hotel](changes/guestbook.md) |
| Free Press | Find P on Griboedov South. Take the seal and return calm. Hold E to print the schedule, or use Y to destroy the index. Check the changed prompt if intel is full. Free Press or Second edition can enable Mariam’s checkpoint distraction. | Resistance · d23b6e5b, 61fd23fe · [press](../src/city/free-press.js) |
| Smuggle batteries | Occupied Rustaveli needs a live checkpoint, crew intel and supply room, an available van in its bay and no conflicting pass or seizure. Holster and load at the rear. In daylight use the manifest prompt if available, then stop at the barrier. Unload at the orange relay when calm. | Cargo · b8b3dc4d, later test notes 08e80feb · [controller](../src/city/smuggling.js). Native checkpoint outcomes verified. Delivery and payment still CPU only. |
| Carbon Copy | Deliver the batteries or rescue a Rustaveli parcel. At C, stop and use H with a passenger seat for Natia. Wait through inspection or take Griboedov South. A clean ride supplies an early dispatch reference. | Extraction · f85dc6f4 · [ride](changes/carbon-copy.md) |
| The Spare Key | After Sololaki liberation meet Maia in the Lermontovi courtyard. Hold E at one of two hooks to leave the keys for late arrivals or in her care. | Neighbourhood stories · 33a0fb82 · [choice](../src/city/spare-key.js) |
| Red Kite | After Rustaveli liberation repair the projector in Besiki. Return from 19:00 to before 05:00. Wet negatives adds the fourth slide. | Neighbourhood stories · 8f23550f · [screening](../src/city/picture-show.js) |
| Relay No. 6 | M → Shortcuts. Enter from Rustaveli, use a Recovery Works pass from the square or breach the red branch. Copy call signs then decode the switchboard. | Underground · 3e4d0761 · [relay](changes/relay.md) |
| West Clinic | Reach the Vera service stairs or gallery. Enter records and photograph the delivery ledger. | Underground · 3e4d0761 · [clinic](changes/west-clinic.md) |
| Betlemi Pump House | Enter from the detention-yard side or Lermontov branch. Two Cups unlocks the lower street entrance. Drain the culvert or cross the hall, then copy the tap register and open the main valve. | Underground · 3e4d0761 · [water works](changes/pump-house.md) |

## Requests, sites and other counts

**Notice boards.** Hold E at a board to take its next unfinished request. One request can run at once. Hold E at a board to cancel. An occupied position can block acceptance. Some requests need B observation or a vehicle. [Base data](../src/city/activity-data.js) 3672fcaf defines five boards with four jobs each. [Activity registration](../src/city/activities.js) appends [the Besiki desk](../src/city/print-run.js) 61fd23fe only with the Full-scale lane and courtyard. Its reward variants still count once.

| Board | Jobs in order |
| --- | --- |
| Baths | Clean sheets · Guest register · No hot water · Wet negatives |
| Betlemi | Evening edition · Wrong frequency · Quiet feet · The school run |
| Liberty Square | Station clocks · Undelivered · Free current · Cold chain |
| Rustaveli | Empty seats · The seal maker · Ghost signal · Night bus |
| Mtatsminda | One last ride · Hill watch · A little peace · First descent |
| Besiki, Full-scale only | Second edition |

**Operations.** Full-scale has 14 pickets, five forts, six research bases and six prisons in the 31-site garrison census. The [district war roster](../src/city/war-plan.js) counts 38 targets on a different basis. It reuses those 14 pickets and five forts, then adds four supply targets, four transmitters, three lockups, two reserves and six informants. The two rosters overlap by 19. Research bases are separate from the five forts labelled “Base” in the war system. A district’s story and capture requirements are in [CITY.md](CITY.md#who-controls-the-streets). M then B or I cycles research bases or prisons. Esc → Gear or Field guide → Base & prison dossiers reveals one solution at a time. The [12 workshops](changes/site-puzzles.md) add approaches to existing sites (08c9c559, c43b6fe8, 503ca7f1). Six prototypes are rewards. Six prisons hold 12 people each. A single named rescue leaves eleven others. [Twelve quiet routes](changes/quiet-routes.md) cover staged approaches and one named escort per prison. Keep the Sololaki nonlethal safe-save refusal visible.

**Other encounters.** Shops & leisure includes Club Chala boxing (E, Enter, A/D, F, Space), Nardi with Vano and the Iveria lift. [Residents](../src/city/residents.js) also accept a dressing and acknowledge Roll Call. Zaira’s Kiacheli appearance, the hotel coat, a planted lockup order, a checkpoint diversion, courier rescues, seized parcels, raids, supply traffic and repeat matches are consequences, opportunities or systems. Track them separately from signed story outcomes. See [city guide](CITY.md), [boxing](changes/boxing.md) and [driving and street controls](changes/city-play.md).

**Next optional checks.** Campaign QA should test expired and interrupted requests across layouts, starting Overdue before the chapter ends, and the linked Nino and Natia shortcuts from clean profiles. Cargo QA owns a native relay delivery and payment. Site QA owns a quiet save beyond the Sololaki wicket, full 12-person rescue evidence and unassisted route checks. Narrative QA should check whether the key hooks and projectionist are discoverable after liberation.

## Studio backlog

Design records only. Read [initial pitches and revisions](changes/studio-proposals.md), [independent critique](changes/studio-critique.md) and [selection](changes/studio-vetting.md) at f1ffa039 and 75b2f7ab. Scores were design estimates. The studio chose the wedding arc (17/20). The remaining concepts have no active implementation assignment here.

| Proposal and steward | Status and next decision |
| --- | --- |
| The Fifth Slide · original designer · 16/20 | Preferred small experiment, deferred. At the repaired Red Kite screening let the player preview three private masks, expose or withhold the photo. Test whether a viewer can explain which detail is lost before committing. Requires a saved public decision and interrupted screening recovery. |
| The Last Valid Pass · critic · 15/20 | Fallback, deferred. Restore the evening register or move one family now. Demonstrate a last through coach and a later local departure with a private manifest. Resolve the liberated-district premise before building. |
| Two Seats for Sunday · critic · 14/20 | Deferred interlude tied to the wheel operator. Two soldiers hold tickets. Let Tako ask who paid before vouching for one or waiting for the friend. Prototype two persistent people, an interruption and a visible consequence for refusal. |
| Third Bell · original designer · 12/20 | Held. A referee can ring early, let the bout finish or substitute. Prove the clock, bus deadline, purse and exhaustion are readable during an autonomous silent round before extending Club Chala. |
| Father’s Signature → Open Session · critic | Merged in part into The Second Key → In Person. Personal certification, publication and a later confrontation survived. The inspection stop, public night-pass reopening, Liberty hearing broadcast and alternate permit outcomes remain unused. Do not schedule them as another sequel without a new decision. |

### Dealership alternatives

The [selected handover](#delivery-38--rustaveli) is now integrated. The Trade-in and The Trade-in Allowance remain reserves for a smaller yard. Winter Package needs a drivable low ridge. Rain on the Roof requires a viable split ramp and comes last. Demo loans and breakaway glass are deferred.

## Stewardship after compaction

**Register steward** — gearui. **Release and approvals** — shift lead and main integrator. The role names above identify the handoff lanes, not claims on an active session. Keep this register updated on accepted changes and releases. New independent pitch rounds go in [IDEAS.md](IDEAS.md). Do not silently promote a pitch into the mission roster.

1. Read AGENTS.md, the latest [LOG](LOG.md) entry, [PLAN](PLAN.md), [handoff](HANDOFF.md) and the latest campaign board. Check team status and inbox, claims, worktrees, git status and the live version file. Stay in the assigned lane. Never import a sibling branch on the strength of a note.
2. Compare the release hash to main for mission, story, city, map and test changes. Check registration, trigger, lockout, physical prompt, completion receipt and reload. Recount boards including the conditional print desk. Check that map categories still expose each route.
3. For each change record the exact revision, authoring lane, dependency, test evidence and next unresolved check. Distinguish proposed, source-only, candidate and released work. Mark staged starts, assisted play, CPU-only cases and untested outcomes. Keep saves and personal details out of shared notes.
4. Run the CPU suite with `npm test`. Queue a single native probe with `node tools/gpu.mjs tools/test-second-key.mjs keys 0` or `node tools/gpu.mjs tools/test-key-review.mjs` when appropriate. See [studio handoff](changes/studio-handoff.md) for branch-specific limits. Release belongs to the integrator. Recheck team status and inbox and hand off scoped commits and gaps.
