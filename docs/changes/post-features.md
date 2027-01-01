# One thing of its own at every street post

The owner said yes to the other eleven after the [three pilots](post-pilots.md). Code: `src/city/post-features.js` (rules), `post-features-art.js` (looks), three sounds in `recipes-ambience.js`. Nothing is solid, nobody is added, and guard counts, sight, hearing, damage and patrols are as before. Never more than one man at a time, three calls at most per load. A fight or a search ends every errand. A load sets all of it afresh; capture clears it and leaves something of the neighbours' in its place.

**Abkhazi (liberty-1), the pigeons.** The platoon keeps nine pigeons in a cage behind the container. Open it and they settle on the pavement in front; one man walks out after them for 14 s and the back is a man short. Freed: a painted loft. *Changed:* the proposed drop from a ledge needed new collision and a navigation bake.

**Upper Lermontov (liberty-2), the radio.** Their radio plays on the back wall. Carry it off, put it down where you want somebody, and one man comes, picks it up and carries it back. The prompt says beforehand where no soldier would come (they keep to the street and the ground round the post) or when it is too close. Freed: the radio on a striped cloth. *Changed:* pulling its lead was the Kostava fuse again.

**Square (liberty-3), the carrier.** A sign asks people not to throw stones at the carrier by the kerb. A stone or a shot on it sets off horn and lamps, and one man goes to switch them off. Freed: a flower stall.

**Griboedov (rustaveli-1), the stage lamp.** It lights the back lane. Turn it round and, in the dark, the yard and the lookout see nothing of the back gap through the glare until one man turns it back after some 20 s. By day only the errand is left. Freed: it lights the flag.

**Lower avenue (rustaveli-2), the pot.** The board gives the hours: 1-3, 7-9, 13-15, 19-21. Then one man carries the pot to the checkpoint's table every 75 s and waits there 14 s. Nothing to press, only to read and time. Freed: the neighbours' soup table.

**Upper avenue (rustaveli-3), the call box.** Ring the post from across the road; one man answers and stands 18 s with his face to the telephone. Dead once the post's wire is cut. Freed: a free telephone.

**Parliament (rustaveli-4), the list of cars.** Mark a car on the list by the wall and 15 s later one man walks some 25 m along the row to that car and reads its papers. The longest absence of all. Freed: papers laid out for their owners.

**Kiacheli (vera-1), the barrel.** Knock out the wedge and it rolls along the slope behind the kiosk; one man goes to look at it for 11 s. Once per load. Freed: a backgammon table.

**Park end (vera-2), the leaves.** Light the heap: smoke hides the back gap for 30 s, but after 17 s one man comes to stamp it out. Once per load. Freed: a rose arch. *Changed:* tall planting would have been the blankets of Betlemi again.

**Station (mast-1), the clock.** Put the clock eight hours forward and one man who is sitting believes his watch is over and dozes off for two and a half minutes. He wakes like any sleeper. Once per load; needs somebody sitting. Freed: flowers and the right time. *Changed:* the platform bell was one more noise that draws a man.

**Besiki (mast-2), the field post.** Put up the flag on the post box and one man walks over and reads his letter for 18 s with his back to the post. Freed: postcards on a string. *Changed:* the man who looks away for an unarmed civilian was refused by the owner.

## Evidence

- `tools/post-features-test.mjs`, 20 tests on the real survey: room to stand, one man and no second, three calls at most, reset, capture.
- `tools/test-post-features.mjs all` in the game after the merge of claude/lead: each of the eleven by day and by night, 22 cases. In ten posts one man went, reached the place and came back; at the Station one man slept. The alert stayed calm.
- The same run set ten tricks going (the pot goes by itself), put the posts' saved state back in and reset: everything ready again, five men at each post. This was not a quit and a restart of the game.
- Pictures before, at work and freed: `shots/post-features/contact-sheet.jpg` (local, not in git).
- In one earlier run by day a man at the Station was not yet at his place 12 s after the nap. It did not come back in three later runs by day, and who it was is not known.
- In one run by day the nap lasted 65 s instead of about 137. Why was not looked into.

## Open

- Nobody has played them, and the test puts the player beside each thing: whether he can get there unseen is not shown. Times and distances are first guesses.
- A stone on the carrier is a stone: by the game's own rule everybody within earshot turns his head, and sleepers may wake. Only one man leaves his place.
- Being seen counts as anywhere else. Under the shout-first rule, touching one of these in front of a soldier who is shouting, or in uniform within his sight on army ground, is meant to end the patience as with any sabotage (`trespass.js`); read in the code, not tried at these posts.
- The glare and the smoke are boards over the back gap for the soldiers' eyes; bullets pass. What the player sees of the smoke is drawn separately and only roughly the same shape.
- The radio can only be put down where soldiers can walk; behind most of the lot they cannot.
