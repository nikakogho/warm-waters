# Covering two posts

A relief truck destroyed with a soldier still aboard leaves a hole at the destination. The destruction notice names that destination. One local soldier can walk between their own post and the vacant position. The player sees a second notice on approaching a live double watch. A wiped checkpoint stays unmanned.

The saved field `posts.vacancy` holds one assignment ID, resolved against the current layout. Old saves start without an order. Active orders wait through combat, inspections and mission chapters. The guard must have a navigable path and finish disembarking, a muster or a repair before joining the watch. A yard can choose a new guard after streaming back in. Losing the truck grants no additional stock, rewards or pressure. Empty transports, escorts and scripted Last Dispatch assignments keep their existing handling.

## Checks

`node --no-warnings --test tools/posts-test.mjs tools/transfer-test.mjs tools/forts-test.mjs tools/field-radio-test.mjs` passed 46 tests. The Parliament fixture stops the delivery after the first soldier steps out. It confirms that soldier moves toward the second post using the normal AI movement code, preserves the lost seat across reload and generates one local notice. Separate cases cover total loss and a delayed yard response.

A CPU probe against survey nav bake `nav-00ff60029410ad854c4ec29de08f86d5c20983a5f10f42610a105886f28d2de2` checked both directions of all five checkpoint crossings with the same 1,000-node budget and AI path planner. All ten routes connected. This pass did not run a native playthrough.
