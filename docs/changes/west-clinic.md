# West Clinic, Vera

2026-12-30, branch claude/clinic. Optional; nothing in the story asks for it. The hospital is invented, disused and has no patients.

## What the player gets
At the foot of the Rustaveli stairs a gallery now leads on to Vera: 1.26 km under the avenue, about three minutes at a sprint, five at a walk. It ends in the civil defence basement of an old hospital with its own stairs up to the street in Vera. There is no door on the way between the two streets.

- Open part: admission under the stairs, a hall, a store, three wards.
- Closed part: records and operating room. A Vera Park tier 1 pass opens the records door quietly. The player's own charge opens the operating room door. A bolt on the records side opens the short way to the stairs, for good.
- Without a pass or a charge he can look round and walk out by either street. Nobody can be shut in: whoever is inside can draw the bolt.
- Records desk, hold E 3 s: photographs the delivery ledger. 150 XP and up to two unknown sites on M, Vera and Rustaveli first, then caches, as at Relay No. 6. Trolley in the operating room: one field dressing, once.
- Three men (Relay No. 6 has four): a rifleman in the hall, one in the wards, an officer with the files. Existing kinds and settings. A call for help takes 3.5 s; the box at the west end of the hall cuts the line but draws the riflemen. A blown door draws two.
- Map: below ground the folded-out map shows the part he is in (old town end, long gallery, clinic). F on the map also finds the Vera stairs.

## Where
| | x, z | floor y |
| --- | --- | ---: |
| Street door, Vera, facing north | -1689, -1776 | 34.23 |
| Branch at the Rustaveli stairs | -911, -786 | 16.5 |
| Bends | (-921, -862) (-1010, -1050) (-1088, -1200) (-1272, -1402) (-1453, -1603) (-1590, -1662) (-1637, -1725) | 17.5 to 26 |
| Clinic, 36 x 26 m, middle | -1683, -1741 | 26 |
| Pass door / charge door / bolt | (-1678.5, -1745) / (-1669.5, -1745) / (-1683, -1749.5) | 26 |
| Ledger / telephone box / trolley | (-1678.5, -1753) / (-1700.6, -1741) / (-1666.3, -1747.2) | 26 |

The door is a 6 m verge cell 21 m from the middle of the avenue, 52 m from the metro portal and over 70 m from the nearest army post. Earth over the ceilings is 3.9 m at the thinnest.

Code: `src/city/subsurface-clinic.js` (geometry, signs), `src/city/clinic.js` (men, records, state). `LINE` is the course of the gallery.

## Checked on the CPU
`tools/subsurface-clinic-test.mjs` and `tools/clinic-test.mjs`: pavement to pavement both ways with the player motor, standing at a walk and crouch height at sprint speed; headroom; each of the three doors alone; a charge from both faces and the ones that must not count; no closed-in floor; the rounds of the guards with the doors shut and open; no sight between basement and street; old and damaged saves; save and restore; map and labels.

## Not checked
The game was not run. No picture, light, sound, frame rate or real fight has been seen. Navigation must be baked again: until then the men below have no floor. The long gallery has only two kinds of dressing and may feel long.

## Seen in the game (2026-12-30)
- `tools/test-clinic-look.mjs` photographs street, gallery, rooms, doors and maps, then arrives by the gallery and fires a shot in the hall. All three guards are at their posts on arrival and take up the fight.
- Fixed: the pipe under the hall ceiling hid the plates over the two inner doors.
- Fixed, here and at Relay No. 6: a shot below put the whole street post above into combat. `subsurface.earth(a,b)` now stops shots, blasts, footsteps, shouts and found bodies between the deep galleries and people more than 5 m above. Along stairs and passages nothing changes. A telephone call from below still brings help.
- Navigation baked and verified on a second load (709,564 nodes).
- Not checked: a hand-played run; the 1.26 km gallery has little to see.
