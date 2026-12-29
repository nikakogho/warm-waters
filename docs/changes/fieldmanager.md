# CITY-001 field integration

Working on main. See board decisions in 50ce11c and system registration in 3908655. Root owns packaging and releases. The separate Claude vehicle branch owns car art and vehicle changes. Check `node tools/team.mjs status` and `node tools/team.mjs inbox` before assuming a ticket is integrated.

## Integration boundaries

- Fieldops owns the five full-scale fort garrisons and their casualty ledger. The relief truck uses the existing stock of eight, the same manifest and typed assignments. Transfer and restoration must preserve stock and avoid restoring dead garrison members.
- Fieldworks owns physical placement, clearance, controls and visual details. Fieldclimb owns traversal. The city layout migration checks the new solid footprints. A collider change requires a new survey bake.
- Capture awards go through progression. Territories reads receipts. Existing mission and relay receipts remain valid. Occupation receives a confirmed fort alarm. Check the difference between local detection, a confirmed alarm and an actual dispatch when testing stealth.
- Resistance runs the couriers on a six-district graph. A nearby pedestrian supplies a contact in the street. Field radio presents written reports and the map shows available incidents. The radio and map should never generate or refresh the events they report.
- The second rank of each existing tree grants a field action. Keep paid actions on the shared wallet. Test insufficient cash and a full inventory before testing rewards.

## Verification and limits

The independent focused CPU run passed 66 checks across the fort gameplay, physical sites, radio, couriers, operations map, climbing, skills, transfer, territories, posts, occupation and survey resume suites during integration. Run the current suites again after any changes.

| Trial | Scope |
| --- | --- |
| Navigation below | 85 successful path requests with 484,333 cached nodes. Includes both interior and exterior approaches. |
| Fort clearance | Static collider checks at controls and approaches. No enemy fire. |
| Vault and climb | Ten live movement trials with initial placement and frozen AI. All returned to grounded movement. |
| Map | Five live sites with staged events and district resources. Pin, zoom and report checks. |
| Skills | Staged inventory and witnesses, verified three noise pulses, reserve contents and three tagged enemies. |
| Five fort captures | Staged positions, stopped AI, scripted kills and ordinary interaction controls. Inspect the latest fieldops notes for results. |
| Resistance | Deterministic simulation and staged contact checks. A courier trip uses district timers, with no actor walking the entire distance. |

These tests cannot establish the difficulty of a normal assault or stealth completion. A useful follow-up is to approach from a neighbouring street, leave AI and damage enabled, compare an intact and disabled alarm, then escape or raise the flag. Repeat after a save and return with a different route.

## Subsequent route audit

After 68867fd use node tools/fort-routes.mjs. An explicit shuttle stop now serves each remote site. All 95 routes passed with the same cache, including the ten additional guard approaches. The separate staged arrival trial found distant actors could skip every elevation update, because they were already running at a slower cadence. Grounding now runs at each distant movement step. The returning soldiers reached within 0.07 m and 0.17 m of their posts. Only the first seat at each remote site had a live walking trial.
