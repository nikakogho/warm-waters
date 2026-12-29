# What changes on the walk home?

Design review on main. Two rounds with an independent critic narrowed the next work to an opening choice and a visible consequence. A successful test is a player who can point to a place, tell you what happened there and explain a different way they might have played it.

## Round one · three competing ideas

| Pitch | Objection | Decision |
| --- | --- | --- |
| Turn a valve to hide the rush from the baths to a holding pen. | The story restores the main in the outro. The existing wisps look too thin to block sight. | Vent trapped pressure once during the occupation. Knock first, build a dense white bank, then let it thin. Keep gunfire, footsteps, previous knowledge and close danger. |
| Let a rescued family close a curtain on a pursuit. | The three striped courts already work as escapes. More sight blocking repeats the valve. An unearned escape would weaken pursuit. | Keep the gate open to everyone. Change who is there when the player comes back. |
| Fetch a projector to bring back outdoor film nights. | Another delivery competes with the notice boards. A crowd that ignores danger would undermine the street. | Cut the errand and crowd. Put the return to ordinary life at a known landmark. |

## Round two · test the ground and the script

**A route through the steam.** The east hide looks close to Otar from above. In the actual navigation graph its path bends south to the stream crossing around z 49.5. A one-use valve there would expire before the player reached the cages. I checked the stored Baths, Compact and Full-scale graphs. All three give the same fork from the western grass at (−23.5, 46.5). The southern alarm can be approached directly at (−16.5, 45.5), while Luka’s lock is around the corner via (−16.5, 39.5). The Full-scale installation vents at (−17.5, 43.5).

The critic pointed out that the player can walk through the cloud and expose their back at the alarm. Keep this. Compare the same patrol phases with the valve untouched and opened. Test one deliberate overextension where a guard catches the player at the edge. The sight check belongs on vision, never on general interaction or bullet rays.

**One loaf set aside.** The campaign skips the standalone banquet. Zaira is a baker. The Stairs script says she saves one loaf. After the player frees her and secures Vera, she should have a place in the city beyond her rescue receipt. Look above the Kiacheli passage, beside the three-striped green rug. The empty gallery gains a jug, mismatched cups, shoti and a separate loaf in a basket. Zaira greets Tako when she can see her in peace and ducks during nearby violence. The path stays open even if Zaira was left behind.

The first proposal put a family below the rug. That would put people and furniture in a chase route. The upper gallery instead uses one named resident during waking hours, with the same rules as street extras. She cannot be recruited or wounded. There is no new payout or save field.

## Next experiment

Follow one passenger car through a checkpoint from a safe rooftop without opening M. Can a player tell who is held up, how to draw the examiner away and whether the same courier got through? If the outcome is hard to see, try a brief acknowledgment from the departing driver before adding another convoy type. Check that a wreck, stolen car or interrupted handoff never gives the same acknowledgment. Reserve that gesture for the actual departure. Keep all armour, pursuit and reward rules intact.

## Reproduction

- The main implementation of the balcony is b86adda. Registration is 1195520. See src/city/court-supper.js and src/city/foot-courts.js.
- Run `node --no-warnings --test tools/court-supper-test.mjs` for both receipt orders, restoration, duplicate prevention, sight, alarm, time and geometry.
- Run `node tools/gpu.mjs tools/test-court-supper.mjs` for the staged approach and shots/milestones/court-supper.jpg. It places the player and awards story receipts directly. The full campaign still needs an ordinary unassisted playthrough.
- In the first capture the loaf blocked Zaira’s face. In 6afc510 she stands at the other end of the gallery. The second run showed her greeting, clear passage and clean unloading. The supper mesh costs one call, 2,360 triangles and 100,752 bytes of geometry. The whole addition at close range measured 11 calls and 92,750 triangles with the named character present. This is a single camera comparison. Check frame time before repeating across courts. The actor appears within 29 m, leaves beyond 34 m and the table hides beyond 42 m.
- All 11 tests across court-supper, foot-courts and escape-routes passed together.
