# Occupied street pursuit

Runtime 3a471da. Both layouts use the same campaign receipts and districtAt as the control map. Confirmed visual contact in an occupied district after The Stairs can reach pursuit on the next radio check, about 2.5 seconds later. Aiming under observation can still escalate immediately. Holstered, unreported movement does not build heat over time.

A local team can respond at level three or above. While the trail is fresh and sight was confirmed within three seconds, more teams can respond every 25 seconds. Move into cover or leave the district to cut off that response. Pursuers keep searching around the last report. The alert remains until it cools. Reacquisition in another occupied area can trigger pursuit there. Traffic, already deployed soldiers and a crew leaving a damaged truck remain threats. Contested areas retain the ordinary limited response, and liberated areas still permit one full lockdown response. The scripted garrisons do not get extra waves.

The AI prefers existing nearby soldiers. When a new pair is needed, both positions must be navigable, outside line of sight and at least 24 m from the player. An existing search or unsuitable positions can delay deployment. The original six watch IDs bound the actor count, even after hundreds of reports. A distant idle soldier must be over 110 m away and unseen to rotate out. A body needs 55 m clearance and cover. Prisoners, tagged live soldiers, carried bodies and engaged soldiers keep their slots. Releasing a slot removes any old carry and pickup interactions and disposes the old actor. Reinforcements remain excluded from ordinary kill rewards. The existing save field dispatch saturates at three and needs no migration.

## Reproduction

    node --test tools/occupation-test.mjs tools/territories-test.mjs tools/posts-test.mjs tools/inspection-test.mjs src/ai/test/tactics.mjs
    node tools/gpu.mjs tools/test-pursuit.mjs

37 focused checks passed. CPU tests drive four radio calls, the district boundary, lost contact, protection for scripted missions, previous dispatch caps, slot reuse and interaction cleanup. In development Electron, a staged post-Stairs sequence at Kote Abkhazi produced two searchers 33.79 and 33.80 m away, neither visible through the scene collision. The search cooled without fresh reports. The Electron probe injects sightings and advances the watch desk without a moving combat simulation. Test firefight difficulty and long chases separately in a normal playthrough.
