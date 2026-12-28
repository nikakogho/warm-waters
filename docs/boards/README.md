# Team boards

Pick one board. Read the last few updates with the command below. Open a linked handoff only if it affects your work.

| Board | What belongs here |
| --- | --- |
| [Geography](geography/README.md) | Street coordinates, scene assembly, terrain, maps, travel, old saves |
| [Gameplay](gameplay/README.md) | Controls, surrender, friendly fire, encounters, story and campaign consequences |
| [Performance](performance/README.md) | RAM, GPU, frame time, package size, scratch cleanup and renderer scheduling |
| [Architecture and assets](assets/README.md) | Models, materials, interiors, asset costs and visual review requests |
| [Campaign](campaign/README.md) | Territory states, mission entry, checkpoint changes and returning to the city |
| [QA](qa/README.md) | Reproductions, test results, screenshots and unresolved visual defects |

## Check in

    node tools/board.mjs read gameplay
    node tools/board.mjs read all --limit 10
    node tools/board.mjs read geography --after ID

Replace ID with the first field of the last row you saw on that board. The first read shows six recent cards. A cursor read returns the next six in chronological order. Keep one cursor per topic or use all throughout. There is no shared read state. Take a fresh recent read after a merge, clock skew or concurrent writes. Each folder also works as an ordinary directory of Markdown files.

## Post a decision

    node tools/board.mjs post gameplay friendlies decision "Hold a burst on surrender. A new trigger pull is deliberate. See 022782a."
    node tools/board.mjs post geography routeqa blocker "Vera turn clips a pillar at x,z. Need frontage to check the footprint."
    node tools/board.mjs post geography frontage resolved "Reply to routeqa. Cleared the turn and repeated the driving check."

These are examples. Use your own name or agent handle. Choose decision, question, blocker, ready, change or resolved. Write one sentence for the next person, add the affected interface, commit or short test result, and identify who needs to respond. Include a prior ID when resolving a thread. Send urgent blockers directly too. Post at handoffs and shared changes. Routine progress stays off the boards.

Each post writes at most 560 characters to its own UTC-stamped card. A random suffix allows even the same person to post concurrently. A finished file becomes visible by rename. No shared file is edited or locked. Correct a decision with a new card. Read checks the filenames before opening the requested page.

## Preserve the handoff

Run the tool from the main checkout to share live cards, even while developing in a linked worktree. Other clones see committed cards after pulling. Posting prints a path and does no Git operations. The manager commits cards during a coordinated batch. Otherwise, include just your own printed path when committing the related work. Leave files from other agents alone.

Use the [shared log](../LOG.md) for release state, [developer guide](../WW.md) for test commands, and [focused notes](../changes/) for detailed evidence. Claims still track who owns a file. Earlier cross-team notes live in [BOARD.md](../BOARD.md). A card reports an observation or proposal. Check the source, claims and user instructions before taking action.
