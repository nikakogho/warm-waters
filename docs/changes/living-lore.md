# Fourteen days at the checkpoint

Street design proposal for the fictional 4th Granit Brigade, 28 December. These are writing and playtest notes. Check the code and the integration log for shipped features.

The brigade keeps extending a temporary railway permit. The easiest place to see the occupation is the queue for a stamp. One soldier reads the forms. His partner watches the street. The baker still sells bread. From the pavement you can tell which way to walk and what will get you stopped.

## Where to put people

| Street | What the player sees | What changes |
| --- | --- | --- |
| Baths and Betlemi | The existing garrison guards captives and alarms. Neighbours take the back stairs. | After liberation, keep the flag up and the cages open. Put the next patrol beyond the quarter. Nobody recaptures the baths while Tako is buying bread. |
| Liberty Square | Two soldiers check outbound vans. One steps out, the other stays beside the radio. Pedestrians skirt the queue on the square side. | Keep a clear path to the bus, bakery, shops and Metro. Givi already tells Tako that the patrol never looks down the escalator. |
| Rustaveli | An escort protects the dispatch truck. A foot pair walks between the duty desk and the turn in the road. A second route runs behind the long house. | After Vera, a clerk copies window numbers and a courier waits by the kerb. After Last Dispatch, the clerk holds a blank carbon sheet to the light. A destroyed truck stays destroyed. |
| Vera Park | A pair watches a cordon around the lawn. The public walk, nardi table and workshops stay open. The notice blames lawn repairs. | Once the shelter has been exposed, somebody has written “Since when does grass need a radio?” on the notice. |
| Mtatsminda | Two guards check the service entrance to the transmitter. The operator runs the wheel and the funicular carries ordinary passengers. | After One More Turn, two paper tickets sit under the glass at the booth, marked Sunday. The occupation continues. |

Start with those four pairs. Give each a fixed post, short walk and relief point. Allow quiet stretches between them. Keep their roster separate from each chapter's required defenders. Save casualties and abandoned posts across loading and travel. A civilian shift change can move a queue or shutter a counter without resurrecting a patrol. Count a dispatched response against the existing reserve.

## A challenge the player can understand

- Walking past empty-handed is ordinary. A visible gun warrants a challenge from a soldier or occupied convoy with a clear view. Turn the observer toward Tako, brake the escort and show the actual holster control. Give the player a short chance to comply. A bag, wall, darkness and distance should matter. A gun in inventory has no visible silhouette.
- Aiming at the crew, firing or deliberately ramming warrants immediate action. A confirmed report follows Tako's last observed position. A crew behind a wall can hear gunfire without knowing who fired. A wreck cannot call in a plate.
- Complying before identification ends the challenge. Once a search starts, putting the gun away does not erase it. Healing, using binoculars or climbing should never clear a report. A witness who has lost sight searches the last corner. A shopper catches the shutter and waits. A nardi player pockets the dice.
- Preserve the existing Notice, Search, Pursuit, Manhunt and Lockdown sequence. Local support might shorten a search. It should never let Tako aim a rifle at a sentry in plain sight without consequences.

## Closed roads

Place the barrier across the real outbound street where the playable area ends. Keep the next district visible along its true bearing. Mark the closure before the last legal turn on the paper map and again at eye level beside the road. Leave enough room to turn a minibus. A continuous fence and a locked gate explain why the road remains closed even if the guards flee. Never place a permanent closure across a mission route.

**Gate board**

გზა ჩაკეტილია · ПРОЕЗД ЗАКРЫТ

Road closed · Authorised traffic only · 14 days

Glue the current date over several older slips. Two loose corners are enough. Save numbered forms for authored story beats. Show a hatched area on the map beyond the gate, with “Military cordon” in the key. Unavailable districts need no destination icon.

**Proposed subtitles**

- Sentry on first sight of a rifle — “You by the van. Put it away.”
- Driver, after compliance — “Let her through. We're holding up the bus.”
- Clerk, after the broadcast — “Which window?” “Third floor.” “There are six windows on the third floor.”
- Passenger, reading the closure — “Fourteen days. My son learnt to read on that sign.”

Use a landmark in a bark only if the landmark is present. Let a challenge interrupt idle chatter. Resume from a different exchange after the search.

## Continuity and checks

Use the completed trip IDs for the broadcast, dispatch and wheel changes. Last Dispatch begins one story hour after the Vera broadcast. Resting in free roam must not skip that scene. Follow the current scripts in src/story/vera.js, rustaveli.js and mast.js over earlier drafts in docs/LORE.md. The duplicate travelling by road is already in the dispatch note. Keep the unanswered line and the unsigned treaty out of street chatter.

Walk the same block unarmed, rifle out and aiming. Repeat behind a wall and at night. Approach a stopped convoy from the front and behind. Check an empty wreck, a severed camera and a previously reported plate. Then take the bus or Metro, reload, and return to the same post. Record the witness, warning, location reported and surviving personnel. A usable civilian route and a real cost for brandishing a weapon should both survive the test.
