# Military cordon

The six junctions in src/city/cordon.js terminate in closed gates. Two face the northern street beyond Vera at z = -550. Four face the eastern district at x = -136. In gameplay coordinates the public junctions remain open. Shooting guards cannot unlock the gates. The signs give the brigade's 14-day permit order in Georgian, Russian and English. An iron padlock and multiple layers of pasted paper are visible from the road.

These are physical road closures along a compressed grid. Other paths around the outside of this fence still exist. The city boundary itself remains unchanged. The road behind the gates is a painted visual extension. The two northern houses immediately beyond the gates moved behind the world limit so the avenue continues into the distance.

Run node --test tools/cordon-test.mjs tools/test-uptown.mjs. Six tests passed, including both directions of sign normals, a collision ray every 15 cm across all six closures, clearance at each last turn and 7,677 samples of the existing street grid. Node tools/cordon-preview.mjs renders the isolated geometry in a local software browser with flat vertex colours, excluding street assets, textured surfaces and shadows. Approaching sign text was legible from both angles. This check did not play through the full campaign.
