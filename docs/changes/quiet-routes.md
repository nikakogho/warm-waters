# Quiet routes through the twelve compounds

These routes start at the street, facing the main gate. Left means your left as you face the compound. The number in the hatch column is the approximate distance **left of the main gate** along the flat approach. Watch the patrols rather than memorising a clock.

**0** stows your weapon. At the yellow ladder rails tap **E**, then hold **S** to descend or **W** to climb out. Tap **C** after descending and stay low through the ducts. Pass each staggered concrete panel on its open side. Hold **E** to operate a control.

## Bases

Follow the first pass holder across the gate, close to about a metre **behind** them and hold **E** while matching their pace. Look for “Steal clearance”, then let them walk away. Enter the hatch before scanning. The far ladder comes up in a workshop with a panel on the back wall.

| Base | Hatch | Move at the panel and crossing cue | Kills |
|---|---:|---|---:|
| Baths · Pulse Lab | 33 m | Shunt calls. The second officer pauses at the centre, so intercept five metres left of it. | 0 |
| Sololaki · Night Optics | 24 m | Vent steam. Look for the second reader beside the yellow floor stripe on the right. | 0 |
| Liberty · Recovery Works | 14 m | Open the outer gates. Pass straight through the open centre and catch the officer crossing the yard. | 0 |
| Rustaveli · Signal Range | 36 m | Send the patrol east. Stand seven or eight metres back as the second officer bends toward you. | 0 |
| Vera · Field Hospital | 29 m | Page the lab officer. Catch the first pass holder left of centre before they pause. | 0 |
| Mtatsminda · Walker Hangar | 18 m | Leave the loud overload alone. Stand well back until the lab officer crosses the striped door. | 0 |

Return through the tunnel. The temporary diversions can expire on the way back. These runs relied on clearances. Scan at the outer gate unless it already opened, repeat the theft and scan in the yard and at the lab, hold **E** for the prototype and retrace the centre lane out through the gate. Back off if an inspector starts checking your face.

## Prisons

Use the hatch before touching the yard keys. Near the final ladder, look left for a glowing strip and the orange cabinet prompt. Hold **E** there first. In the workshop, blue is at the far end and amber at the end nearer the street.

**Night visibility is poor.** With the torch off the cabinet can disappear completely except for its lamp. **L** helps you read the panels and find the ladder in enclosed spaces. Turn it off before looking through a doorway. Guards can notice the beam.

| Prison | Hatch | Cell 01 route | Kills |
|---|---:|---|---:|
| Baths · Boiler Works | 14 m | Open the return, then amber. Steam covers Soso at the small gate. | 0 |
| Sololaki · Shoe Factory | 10 m | Read Neli’s letter. Blue gets the pick from the heel, then amber cuts the key. The short exit used a crossbow on the wicket patrol. | 1 or 0 |
| Liberty · Permit Office | 20 m | Take the seal and file Irma under departures at amber. From the doorway near this bench, use the crossbow (**4**, aim and fire) as the officer crosses the opening, then stow it. | 1 |
| Rustaveli · Scenery Store | 12 m | Wind the motor. Use amber and enter while the hall guard investigates the yard. | 0 |
| Vera · Park Nursery | 16 m | Prime the feed, then use blue and amber within 45 seconds for Teona. | 0 |
| Mtatsminda · Service Sheds | 8 m | Take the battery. Choose blue for Guram’s lock. Amber spends it on the radio. | 0 |

When a patrol passes, wait several steps inside the workshop until it walks toward the street. Cross from the opening near the ladder to the opposite side door. Use **B** and keep the binoculars centred to tag the hall guard. Wait behind the door jamb until they walk away. At the Scenery Store the guard left in response to the cue. Enter and turn left for 01. Hold **E** to unlock, then face the prisoner and hold **E** to wait or follow. Crouch back through the same door. Hug the outer wall, slip behind the watch booth and turn into the small gate.

**Shoe Factory exception.** Taking Neli straight down the service lane after a single crossbow kill passed the save and reload check. Taking her behind the watch booth also got her out undetected with zero kills, but the campaign declined to save at the gate. The surviving guard’s home post is within the 10 m save exclusion. Continuing a few steps onto the street before saving is still unverified.

## What the trials establish

Automated runs in the full-scale development game staged a post-Stairs campaign and a street start. Bases began around 06:52 with 13 guards, prisons around 01:00 with seven. The scripts knew the layout, used game data to time movement and aim, and skipped most rendering. All twelve facilities had a run that used regular inputs, active AI and collision, finished at full health without a reported sighting, warning or alarm, then reloaded the save to verify the reward or rescue. Patrol timing varies and some routes took several attempts. The tests cover one named rescue per prison across several revisions. They do not measure how easily a player can spot the route in the dark.

Run `node tools/quiet-matrix.mjs` for local evidence. For one fresh trial use `node tools/gpu.mjs tools/quiet-matrix.mjs prison-baths`. Logs and images live under `shots/quiet-matrix`.
