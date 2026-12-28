# Navigation memory

Grid edges now store neighbour IDs in search order in a Uint32Array. Standard horizontal, diagonal and vertical costs are computed from cell size and node positions. The player and soldier searches read these IDs directly. Dynamic doors still use explicit floating point costs and ordinary mutable pairs. Empty cells share a frozen array, detached only at link insertion. On a cache miss the build reuses the mask it just sampled for the cache key.

Use degree(node), neighbour(node,index) and edgeCost(node,index,other,nav.cell) in new hot loops. Reading node.nb remains supported for authoring and manual edits. It expands that node to a persistent adjacency list, so avoid sweeping every node with it. The on-disk representation remains byte-identical. Existing nav bakes require no regeneration for this change alone.

## Reproduce

- Run node --test tools/nav-edges-test.mjs. Tests cover a sloping two-storey grid with cell width 0.8 m, two kinds of route search, links through mask holes, more than eight neighbours and invalid edge IDs.
- Run node --expose-gc tools/nav-memory.mjs with the existing city file from 63054f8, or supply an equivalent baked .bin path for the same 617 by 740 grid. The script excludes the input buffer from the baseline, requests two collections before sampling, reserializes the graph and checks every byte. Heap and ArrayBuffer deltas are additive. RSS is a separate, allocator-dependent metric.
- This compares CPU-side Node allocations. It is not a hardware minimum, a measurement of the entire Electron app or a GPU benchmark. Timings vary under load.

| Retained after restoration | Before | After |
| --- | ---: | ---: |
| JS heap delta in MiB | 398.6 | 87.7 |
| ArrayBuffer delta in MiB | 0.0 | 10.8 |
| Combined delta in MiB | 398.6 | 98.5 |

The stored grid had 407,293 static nodes and 2,822,883 directed edges, before the game adds 42 door nodes. Graph bytes remained identical across all 16,277,636 bytes. AI selected connected component 1 in both runs. The 65-waypoint bakery path kept its original digest d2876ad39537f040e16bf1cf86bd7316bb333097f3c2e72dd635255b57df2ac1. A separate 5,000,000-cell synthetic restoration with no occupied cells used 38.2 MiB of heap instead of 190.8 MiB. That isolates the mask effect, not projected savings for a particular street corridor.
