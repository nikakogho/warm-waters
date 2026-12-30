# A street worth coming back to

Review at 324c9c5. Source inspection and a CPU survey measurement. The play scenarios below remain to be tried. Keep Rebel unchanged and the direct walk to Freedom Square viable.

## 1. Let a bad telephone call change the route

Otar's red rug has a tactical purpose. Its courtyard crosses line 3 from 145 to 235 m, around Lermontov picket at 193 m. Upper Lermontov is at 270 m. The far exit can put Tako within 35 m along the road of another garrison. Let her see that risk before committing.

- Compare two runs from the same rescue save. Approach Betlemi, cut the telephone and withdraw. Then let the call complete, watch which soldiers leave Lermontov and try slipping past them through the garden. Crossing the street directly is the control. If the donor changes, record it.
- Use ordinary movement, real detection and no recovery teleport. Capture each mouth from crouch height. Record who saw Tako, where sight broke, time to calm and whether she could turn back. A normal save and return should preserve the transfer. The prior 7/3 trial used invulnerability and a staged retreat. The packaged rug walk was calm.
- If players cannot read the turn, adjust the rug or sightline to the next stripe in `foot-courts.js`. Keep the existing clue in `escape-routes.js` and calls in `war-outposts.js`. If a player can already read and exploit the choice, leave it alone. No guaranteed escape or mandated detour.

## 2. Make an ambush land where the map promised

A player who identifies the replacement truck can follow the load or get ahead and wait. Today `posts.delivery()` uses the first rider's assignment as the Drop point. Measured across ten survey street positions with `makeSurvey`, `supplyRoad` and `dropArc`, the planned tailgate is 6.10–6.14 m from that post. When the first rider gets out, the next assignment can move the marker 23 m to the opposite pavement while the truck sits still.

- Expose the planned rear point from the live stop in `troop-carrier.js`. Use the wrapped cab sample minus three as in `tools/fort-routes.mjs`. Feed only the Drop coordinates from that point. Keep station name, delivery serial, guard homes and earned identification in `dispatch-intel.js`. The generic radio must reveal no hidden destinations.
- Check a paired delivery before and after save, a second lap after an obstruction and the interval between riders. The Drop stays on one kerb. Verify on foot against actual dismounts. Compare normal unloading with a wreck after the first man exits. Only the passenger still aboard counts as lost. Follow the surviving guard into `double-watch.js` if eligible. Clear obsolete intel and never carry it to a new load.

## 3. Give the records a human consequence

The Sololaki neighbour asks about Gigo Maisuradze. Lela already says the seized books include dates and drivers. When both `war:stairs-informant` and `fort:prison` are held, let her replace a generic report with one detail, for example “Gigo signed for his coat the morning they moved him. I'll tell his brother.” This is proposed fiction. If the yard came first, use the existing conversation in `war-informants.js` to acknowledge the signature instead. Keep the transfer date relative and his present fate open.

Check both orders, one receipt alone, interrupted talk and reload. No extra payment, invented rescue, new actor, duplicate subtitle or link to the troop truck.

**Cut for now** — another picket, a mandatory chase, a new loading screen, extra radio instructions and any reward for simply opening the map. The test is whether a player can tell someone why they chose that street.
