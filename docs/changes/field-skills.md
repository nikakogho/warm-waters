# Three field actions

Main branch, d0e87eb and 5548260. The existing campaign skill ledger gives a usable field action at the second rank of each branch. Old saves qualify automatically. Each costs three skill points from scratch, so the earliest decision arrives at level four. Read the I fieldbook to see prerequisites and remaining stock or cooldown.

- Ghost • Learn Breakfall. Press 6 to place a tin at your feet for ₾20. Move away and press 6 again within 90 m. Three pulses travel through normal hearing over 3.2 seconds. A sentry may investigate or a squad may turn to look. A distracted guard can also see a friend fall. Alerted enemies continue the fight. Using it beyond range abandons the tin. Recharge takes 45 seconds.
- Fighter • Learn Shoulder stock. Pay ₾75 at the workshop for a spare magazine for the selected weapon and one dressing. Local prices applies. Press 7 to move whatever fits into reserves and the medical bag. The remainder stays in the pouch. No launcher rounds and no instant reload.
- Partisan • Learn Courier. Press 8 to pay ₾50 for up to three tags from calm neighbours, a street group or a captured post. Each report needs a clear sight line of at most 70 m. Night, panic or empty streets can remove observers. No charge without a sighting. A successful request takes 90 seconds to recharge.

The mesh allocates once on first planting. The observer loop runs only on a valid key press and stops after 24 sight tests or three sightings. No new textures, recordings, autonomous actors or background polling. The pouch, charge timers and unused decoy placement persist with campaign saves. Changing city layout retires a misplaced physical decoy.

## Checks

Run node --test tools/skills-test.mjs tools/growth-test.mjs tools/shop*-test.mjs for the ledger, observer cases, costs, restored inventories, timers, blocked inputs and pulse budget. Run node tools/gpu.mjs tools/test-fieldbook.mjs to inspect the compact fieldbook at 720p, learn and save. The companion tools/test-skills.mjs stages XP and inventory, exercises the workshop transaction, number keys, bus events and a staged local sighting. These are mechanical checks. They do not assess overall difficulty or patrol reliability.

All 19 scoped CPU tests passed. Compact Electron probes showed the 720p view fit, the learned skill saved, the decoy emitted three pulses, the pouch delivered eight pistol rounds and one dressing, and three tags cost ₾50 with no runtime errors. Screenshot in shots/milestones/skills.jpg.
