# Drop takedown from a standing edge (owner's note 4)

Until now F worked from above only while already falling. Standing on an edge and facing a soldier 2.1 to 5.6 m below, at most 2.4 m out, now shows "Drop takedown"; F steps off, takes one more step on a deep rim, and the ordinary drop does the rest. A railing, wall or roof between them, or a soldier fighting with the player in sight, means no prompt. The drop may land on any free side of the soldier.

Live: `tools/check.mjs --only tactics` looks for up to 14 real edges on the Baths map. Offered at 13, all 13 kill and land unhurt; the 14th gives no prompt. Never offered with the back turned. Soldiers stand still in this test.

Older suites rerun: ladderGrip, winter and melee pass. `homes` expected five addresses and the map has ten; the number is corrected. `ghost` (a bot that must finish the Baths unseen) and `vera` (reads doors the map no longer has at that place) fail, and fail the same way on main 393a7e4. Both still need repair.
