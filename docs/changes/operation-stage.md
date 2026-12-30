# Resident campaign and staged operations

Runtime 32f09eb and 9913007. Applies to departures routed through city/chapters.js. New in-street story paths can bypass this bridge.

## What changes

The city stays in the same renderer and retains its exact scene, player, AI, inventory, navigation and vehicles. A single same-origin child frame prepares the next chapter. This keeps existing chapter globals (map, lighting, checkpoint prefix, mission scripts) isolated. Bodies, bullets and pursuers cannot cross the transition. Chapters still have independent geometry, authored times, equipment and objectives. Cold arrivals can still show loading art and first draws can stall for shaders. The longer-term approach to physically continuous chapters is to author each affected approach and mission inside the city itself.

- Since 2026-12-30 nothing is prepared on the way: the child loads when he goes in, behind the loading picture (15 to 17 s below). Preparing it within 85 m ran on the page's only thread and stopped the game for up to 8 s for everybody who passed a gate, see [first-arrival.md](first-arrival.md). The child cannot enter simulation until city.save accepts a departure and tripLaunch validates the stored receipt. It shares decoded source images and the audio sample bank. The prepared figures below are history.
- During a trip the parent stops ticking and rendering and suspends its AudioContext. Input focus passes to the chapter. The child has its own audio graph, WebGL context and journal session. The parent drops the GPU copies of the three large surface arrays and shrinks its postprocess buffers until the child is released. This keeps texture data in memory for return.
- The regular checkpoint and return receipt system remains authoritative. The parent adopts chapter completion and outward facing without resetting city objects. On return the child closes its audio context and releases WebGL, the city restores normal rendering and the existing chapter system pays once. An interrupted operation can still resume from Continue campaign in a standalone document. A failed preparation or 120 second timeout falls back to the original direct launch. To force that legacy mode for diagnosis add &coldTrips=1 to a city URL.
- For held tests the top-level window.__game is always the city. Await operation(page,id) from tools/lib/operation.mjs to get the active chapter frame. Use returned(page) after returning via the results or pause UI. These tests require the resident path.

## Checks

    node --test tools/operation-test.mjs tools/doorsteps-test.mjs tools/chapters-test.mjs
    node tools/gpu.mjs tools/test-continuity.mjs --memory
    node tools/gpu.mjs tools/test-continuity.mjs --memory --warm
    node tools/gpu.mjs tools/test-continuity.mjs --memory --vera

A staged Full-scale streets walk tested Two Cups with and without waiting for preparation. Both preserved the parent world, scene, player, navigation, road traffic and exact position. The child opened its real intro. The test forced completion, clicked the results and return buttons, checked the exit direction and confirmed one 210 lari reward and the saved chapter receipt. These runs use hold=1, mute system output and do not exercise the entire fight or real pointer capture.

At 1586 × 864, before the inactive-buffer trim, cold entry took 15.22 s. Prepared entry took 0.37 s after 15.09 s of preparation. Entry includes fixed-step walking and automation polling. In the prepared run, process-tree working set was 4168 / 5151 / 4592 MiB and dedicated GPU memory 3269 / 5868 / 3397 MiB at the city, operation and return snapshots. These are individual snapshots, not peak budgets. Do not extrapolate these to 4K or subtract the two test times as a foreground frame rate improvement.

After the buffer trim, Vera passed the same entry, save, payout and return checks. Cold arrival took 16.97 s. The resident city's drawing buffer and composer resized from 2379 × 1296 to 96 × 96 while in the chapter and restored to 2379 × 1296 on return. Working set 4018 / 5054 / 4524 MiB, dedicated GPU memory 3269 / 5355 / 3334 MiB. The two missions have different geometry. Neither result isolates the benefit of the trim.

Reviewed shots/milestones/return-vera.jpg for the restored world. This showed the fieldbook payout overlapping the minimap district badge, so the payment strip was moved above it after this capture. Staged early story advancement left a subtitle from the opening visible. The crossing test uses the actual door and result controls with synthetic story prerequisites and completion. No new navigation bake is required for the bridge itself.
