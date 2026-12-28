# Continuous campaign story handoff

Branch codex-citystory. The city director signals city:complete with the mission id, then calls ctx.city.complete(). Flag raising and the last Stairs reach transition leave the player in control. The director exposes story.roaming. The old director's objectives and voice cues stop, but civilian harm still fails and the player can rescue prisoners and pick up papers. Results at completion are final.

City checkpoints use a separate namespace. Story is created before the world, so the city=1 launch parameter must be present at startup. A quiet snapshot preserves roaming and flag state. On a chapter switch, call story.checkpoint.restoreGear(previousSnapshot) after reset to carry health, consumables, mines, guns, ammunition and attachments. This does not move the player or restore the previous chapter's AI. Global site and vehicle persistence belong to city integration.

node --test tools/city-story-test.mjs passed three tests. These are directed story events with mock actors and weapons. The city manager covers the separate Electron checks. The background TV tower is hidden on the city map for the climbable version.
