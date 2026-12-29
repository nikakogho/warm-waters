# Street couriers

On main, source commits ec88ea6 and bff62ff. Integrates through city systems, street walkers, field radio, forts, posts, occupation and the operations map. The two cells are abstract travelling dispatch bags. An existing pedestrian can serve as a local contact while a bag is stationary. You cannot follow an individual courier between districts.

## Playing

After The Stairs, holster your weapon and face a passerby on the full-scale streets. When the local cell is present and needs information, hold E to pass along patrol sightings. A frightened local will decline. The network accepts another contact after 90 seconds. Questioning soldiers, repairing relays and observing changes of watch also supply information. Capturing the detention yard frees clerks who keep sharing schedules.

Watch for short Lela reports and live incidents on M. A cell with a battery and a schedule can stop a loaded truck for 25 seconds with false orders or jam a hostile installation's radio for 45 seconds. A jam blocks guard calls and delays city pursuit dispatch. Soldiers already present still fight. A level-four search can confiscate local stores and break a jam. Each action spends one lead and one kit and exhausts the district for three minutes. A loaded truck can only be delayed once per assignment.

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
