# Street couriers

On main, source commits ec88ea6 and bff62ff. Integrates through city systems, street walkers, field radio, forts, posts, occupation and the operations map. The two cells are abstract travelling dispatch bags. An existing pedestrian can serve as a local contact while a bag is stationary. You cannot follow an individual courier between districts.

## Playing

After The Stairs, holster your weapon and face a passerby on the full-scale streets. When the local cell is present and needs information, hold E to pass along patrol sightings. A frightened local will decline. The network accepts another contact after 90 seconds. Questioning soldiers, repairing relays and observing changes of watch also supply information. Capturing the detention yard frees clerks who keep sharing schedules.

Watch for short Lela reports and live incidents on M. A cell with a battery and a schedule can jam a hostile installation's radio for 45 seconds. Truck intervention in Full-scale streets requires a second lead. Compact city keeps its original single-lead false order. A jam blocks guard calls and delays city pursuit dispatch. Soldiers already present still fight. A level-four search can confiscate local stores and break a jam. Each action spends the required leads and one kit and exhausts the district for three minutes. A loaded truck can only be delayed once per assignment.

The cells make separate choices once per second. Shared stores, their neighbours' destinations and the price of travelling through a search shape those choices. Each travels one edge at a time and carries at most one kit and one spare lead. Captured or liberated districts restock slowly. No network action grants XP, money, a kill or a territory receipt.

## Counterfactual check

Run node --no-warnings --test tools/resistance-test.mjs. One test runs the same 86,400 simulated seconds three times. Fixed guard shifts occur every 1,200 seconds. The third run also imposes a level-five house search in Freedom Square every 180 seconds. Vera receives no additional event. Only the detention yard state and the searches change.

| Condition | Freedom Square jams | Rustaveli | Mtatsminda | Vera Park |
| --- | ---: | ---: | ---: | ---: |
| Detention yard occupied | 72 | 72 | 72 | 72 |
| Detention yard captured | 362 | 357 | 237 | 98 |
| Captured and Freedom searched | 161 | 329 | 227 | 146 |

Local searches suppress some help in Freedom Square and divert couriers to other districts, including Vera. This is an isolated model with synthetic inputs, so those frequencies do not predict a playthrough. Other tests cover mid-journey reload, passing an interrogation lead to another cell, contact refusal, intervention against a loaded truck, a disabled driver and marker expiration.

The simulation stores six small counters per district, two bags and relative timers. The examples serialized to under 1 KiB. No new rigs, pathfinding or artwork. The game scans pedestrian records only once a second while a contact is possible. The player interaction updates a single reused point. The map clears its incident pin on expiry through the resistance update.

## Staged street check

Run node tools/gpu.mjs tools/test-resistance.mjs. The probe teleports to occupied paths in Freedom Square, freezes AI decisions, holsters the weapon, clears the occupation search and sets calm alert. It waits at real pedestrian rigs and uses the normal hold-E interaction. One frightened pedestrian declined and the next calm one accepted. The cell gained two leads. Advancing just the network then emitted a 45-second depot jam and an incident at the supply yard with 42 seconds remaining. No runtime errors. This tests integration and is not a normal player's chance of meeting a contact.

## Full-scale transport and escort, 2026-12-29

Runtime f85055d. A single report never stops a loaded truck. A cell can stay on watch up to 20 seconds while the truck drives on. With two leads, including a local sighting of the same manifest, the cell can lay a folding strip on a clear straight stretch. An unsuitable site or two reports without a direct sighting can instead produce a 25-second false order. Neither is available inside 12 seconds of the projected drop. These interventions share a single purchase per manifest. A slow escort with a functioning gunner can spot the folded yellow case ahead through a clear sightline. A recovered parcel restocks a kit, independently of whether the player heard the inspection.

Run node --no-warnings tools/courier-routes.mjs to vary pedestrian and escort visibility while keeping the same road, drivers, dispatch and two vacancies per checkpoint. These are CPU controls with uniformly open or blocked visibility at noon and simplified post actors. They do not reproduce the world colliders. In the blocked cases all five trucks arrived without interception. With visibility open, the gunner spotted the case at Vera and Freedom Square. The Parliament and hill trucks hit the strip. The short camera run arrived without an interception. All ten deliveries still unloaded both seats. For a single pair append the station name, e.g. parliament.

Run node tools/gpu.mjs tools/test-street-watch.mjs for an in-engine sample. During development, 300 seconds at 20 Hz with the chapter prerequisites, holstered player position and two barracks casualties staged yielded a dispatch and Rustaveli sighting at 39 seconds. The Vera sighting at 126 seconds led to spikes, a hit at 146 seconds and dismounts at 188 and 190 seconds. The actors and traffic remained active. No intel, positions of vehicles or intervention outcomes were forced. This is a single observed sequence. It is not a guaranteed order of events.

## Binocular diversion requests

5a7d068 on main. In Full-scale free roam after The Stairs, keep a loaded relief truck centred in the binoculars within 150 m. After the map marker appears, the next two seconds of clear observation request help. The same truck can carry a different assignment later. Each assignment accepts one request. An empty truck, disabled driver, last 12 seconds before the drop or active enemy tag cannot take a request. A radio tip alone will only reveal the truck.

For 60 seconds one equipped courier at a time favours the district ahead, using the real truck speed and road samples to estimate a 20-second journey. A bag already travelling finishes that edge. Heat, missing leads, a long route or the escort can still defeat the plan. No timers, leads, kits or alarm checks are waived. Only the request and its remaining time are saved. Binocular dwell is discarded on interruption.

Run node --no-warnings --test tools/designate-test.mjs tools/dispatch-intel-test.mjs tools/ambush-test.mjs tools/resistance-test.mjs. Includes a paired route test, ordinary and interrupted views, restored assignment expiry and a disabled crew. Run node tools/gpu.mjs tools/test-designate.mjs for a staged Electron probe. It creates two vacancies, teleports to the loaded truck, freezes enemy decisions and follows the moving truck with automated binocular aim. Traffic and sightlines remain live. The marker appeared by one second and the order was active by three seconds. There were no runtime errors. This does not measure how difficult it is to maintain aim while under fire.
