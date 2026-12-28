# Northern street patrols

Ten soldiers form five pairs, each with a sentry and a walking partner. Liberty Square, the speed camera, Parliament, the Vera approach and the western hill road use the same riflemen, movement grid, cover, surrender and hit detection as the story garrisons. They are deployed in both campaign phases. They do not count toward the mission roster, tagging objective or reinforcement wave. An alarm at the Baths does not call the entire boulevard south.

The usual footstep and engine sounds are tolerated on the public road. Visible weapons are handled by occupation.js. Its city:brandish event sends the witness and any post soldiers within 24 metres to investigate the reported point. A wanted player, an active fight and carrying a body all use the existing sight and cover tests. Impacts, bodies and loud shots can alert a post separately. Distinct reinforcement IDs block XP for these soldiers. To pass as a civilian, press 0 to put away the weapon before crossing an occupied street.

Campaign saves record each sentry's health and tag under posts.men. Defeated and surrendered men leave the roll on reload. A living patrol returns to its assigned beat, not to its exact last footstep. Legacy saves close to a post defer placement until the player is away and cannot see it. Posts remain separate from both the checkpoint garrison and the surrender serializer. When adding a post, check its endpoints against the road, shops and missions. Update expected patrol totals in the crossing and garrison handover probes.

## Verification

- Run node --test tools/posts-test.mjs for four AI tests. These cover preserved casualties, deferred deployment, neutral traffic, reporting under cover and an actual combat transition. The tests use the production AI with stub actors and navigation.
- A local collider probe checked each static position and every 25 cm of the five walks with 45 cm side clearance. The initial layout passed. This does not cover dynamic obstacles.
- Use node tools/gpu.mjs tools/test-city.mjs --spawn --north to drive and walk through the occupied streets with a stowed weapon. Use node tools/gpu.mjs tools/test-city-switch.mjs to keep the posts alive through a scripted garrison defeat and a district transfer.
