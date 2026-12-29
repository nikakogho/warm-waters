# Last Dispatch · Wrong Desk

Take the carbon first. Look behind the long house in the standalone chapter, or across from dispatch in the city, for a blue telephone marked 4. In the city, if Natia is still off the books, you also know the reference before taking the carbon. The optional lead disappears after taking the duplicate or spending the call.

Hold E for 1.35 seconds. A free, unsuspecting watchman walks to countersign, looks up the road for 14 seconds and returns. Other guards keep their posts. Being spotted can break the diversion. A refused call keeps the reference. Only an accepted call spends it. City play requests a save. Story checkpoints carry the spent bit when saved. Restoring cancels the temporary duty.

The phone uses one merged body and one indicator, built within 48 m and hidden beyond. No new textures, audio files, soldiers or city systems.

## Native checks

Run each through the GPU queue, one at a time.

```
node tools/gpu.mjs tools/test-wrong-desk.mjs
node tools/gpu.mjs tools/test-wrong-desk.mjs --city
node tools/gpu.mjs tools/test-wrong-desk.mjs --natia
```

The probe stages the clues and player approach, holds interact, tracks the existing watchman and retries after a script or chapter snapshot round trip. It leaves sight and combat enabled. See `shots/milestones/desk-{chapter,city}-phone.jpg`. Both city variants share one capture path.

- Standalone watchman moved 31.7 m and reached within 0.15 m of the post.
- City and Natia watchmen moved 39.4 m and reached within 0.47 m. The former target 6 m farther up the pavement had left the guard stranded about 4 m short. Keep the nearer position unless navigation is rechecked.
- All three spent the call once and released the duty. This covers arrival and return orders. Walking the entire infiltration undetected and following the watchman all the way home remain manual checks.

