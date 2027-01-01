# The Second Key | playable prototype handoff

Decision from [independent vetting](studio-vetting.md) at 75b2f7ab. After One More Turn the wheel operator can answer on the paired set (story/mast.js). Verify both Rustaveli and Mast receipts for recall. A partial legacy record still permits publication. Full-scale street only. Compact keeps the visit as data. No effects on district liberation, ordinary patrol custody, unrelated pins or Belsky. Lt Anton Sokolov is a serving requisitions officer. His father Colonel Viktor Sokolov must personally certify the eleven remaining claims. Civilians stay protected.

## Assigned work

- driveguide surveys the Vera-side hire hall, circuit, foot route, contact and annex. key-site.js exports SITE with [x,z] points.
- phone owns key-cars.js, the visible seated driver, vehicle condition, circuit, road interruption and armed escort. Use locally available car assets. Confirm departure with props.
- props owns key-people.js, the wedding group, order desk, on-foot officer, his walk and handover, and consequences.
- critic owns key-review.js, the separate optional In Person offer, ledger challenge, commander's surrender or death and successor.
- designer owns key-state.js and second-key.js, player prompts, persistence, choices and combined checks. Shift lead authorises systems and directory registration separately.

All factories take (g,SITE,s). Mutate the shared JSON record in place. Each gets update(dt), restore() and optional dispose(). Only drive seats the son. Cars assign foot and phase visit on arrival or yielded at an interruption. A missed 45-second visit returns to drive with a usable car. Recall holds the appointment. Custody starts on a separate E near the identified officer. Require his presence at exchange and again on signing. The contact explains both options before the signatures. No reading timer. Keys or staff sends the couple away by car, hearing sends them home on foot, published suspends the privilege. Preserve dead independently of publication. Do not replace a lost escort. In Person can use the same contact after resolution.

## Evidence required

Compare ignoring, quiet recall, a street interruption, publication, each concession and the staff-car fallback. Exercise old records, seat transitions, surrender off/on, death, saves, district status and loss of transport or escort. Check native prompts and both bodies on foot. A staged starting point or restored chapter flag is a mechanical check. Reserve comprehension claims for an unbriefed player. Keep results and gaps separate.

## Finding the scene

In Full-scale free roam after One More Turn, open the map and select **Story & jobs → K · The Second Key · Wedding hire** on Rustaveli. Pin the desk. Press 0 to stow the weapon. Use a fresh E to read order 47, call the paired radio, and accept custody in person. Walk the officer toward the mapped contact, staying within sight. At the contact use E to hear both offers. Sign at the brass keys or the paper forms. Walking more than 65 m away leaves him waiting, without signing. An officer who has died stays dead. The public notice is available during the appointment and after death.

The alternative street encounter uses the moving car, a separate SUV and the officer's own surrender state. The first tests used an executive saloon with sports trim. The playable version uses the [sport coupé](coupe.md). The site is an outdoor hire desk and a separate pavement past the shops, without an interior hall or courtyard. The Russian rank line and Georgian photo request use subtitles. There is no recording dependency.

The optional **In Person** offer appears at the same contact eight seconds after resolution. Stow the weapon and use E. At the annex the ledger challenge, combat and a yielded commander's custody have different results. The original agreement persists. Map pins are optional. The guide respects unrelated pins and the handover blocks travel until completed or abandoned.

## Verification

Run the focused tests with Node's test runner by naming the key-state, key-visit, key-cars, key-people and key-review test files individually. The five files passed 30 tests, including old data, lost escort, missed visit, hidden replay, a pre-existing captured patrol across a Compact round trip, damage, a single officer through seat changes, three occupants, and the real interaction selector with staged characters at surrender settings 0, 1 and 2. The additional chapters, passage and map-actions files brought this run to 41 passes.

The native probe is `node tools/gpu.mjs tools/test-second-key.mjs keys 0`. It stages chapter completion and a starting spot on the public pavement. From there it uses W and E, with no health or immunity edits. An initial attempt exposed an unrelated parked-car style lookup crash on the pavement. The repeat with the vehicle fix, controller and campaign changes through 39066fa7 completed the quiet walk. Both cars approached, the armed escort dismounted, the lieutenant followed on foot and both bodies reached the exchange. The keys branch departed and the review offer appeared. The street remained calm. It reuses the saved appointment or handover for alternate observations, not fresh playthroughs.

The hearing sent the couple walking and brought both claimants to the forms. Staging the first car wrecked at handover preserved the wreck and seated the hired driver and both guests in the staff car. It moved from circuit metre 6.5 to 110.3. Publishing at the appointment suspended the exception and sent the officer to the queue. A separate staged street obstruction produced a yielded officer and one escort. Native proof of this obstruction ends at surrender. Existing CPU checks cover vehicle damage, loss of escort and the rest of the live custody decision. See `shots/second-key/keys-{drive,parked,take,walk,deliver,return,restored,block}.jpg` and the alt captures. The old keys-failure image records the first interrupted walk.

A second probe, `node tools/gpu.mjs tools/test-key-review.mjs`, stages an agreed keys outcome. It passed the 77 m walk to the annex with ordinary street AI, E at the contact and ledger, one living serving commander, a calm challenge and the earlier agreement intact after controller restore. This check did not exercise combat or arrest in the native build. The two test harnesses do not establish blind player comprehension, complete manual campaign progression or a successful street encounter under every traffic pattern.

## Packaged candidate 06474474

The same keys probe passed with WW_PACKAGED and WW_CANDIDATE set to 1 in the disposable Electron profile. The actual game registration was active. Captures included keys-hire-sign and keys-read with the bilingual HIRE 47 plaque visible, keys-drive with both approaching vehicles, keys-walk with the officer on foot, and keys-return with both offers visible. The independent obstruction check reused the same renderer. Its keys-driver frame shows the officer at the wheel through the windscreen, with a paper from the preceding publication still fading. Treat it as mechanical evidence only.

At every sampled stage there was at most one named lieutenant. After signing, the original car advanced 75.48 m. The restored staff alternative again seated three people, preserved the wreck and reached circuit metre 110.3. Controller restores tested the seat, custody, agreement and deployment states. The real campaign save matched the driving, recalled, exchange and signed states. The immediate save after taking custody beside the guard returned false despite a calm HUD. Existing safe-save rules remain in place. No guarantee of immediate disk persistence at the officer's side. The harness put the unmodified signed save back in its private profile after checking alternatives. A fresh page load restored keys, departed vehicle, exactly one lieutenant and optional In Person with no errors.

The later remote traffic release patch 472b546d was outside this packaged check. No comparison of blind players or repeat under heavier traffic has been made.
