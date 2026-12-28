# District control and patrol relief

Runtime commits 1fe5910 and 49ec320. The city ledger already stores one-time reward keys for operations and Roll Call stations. Territory control reads those receipts directly. It survives reloads and layout travel without another save format. Mission replays do not issue city receipts.

| District | Contested | Liberated |
| --- | --- | --- |
| Abanotubani | At least one captive freed | Finish Warm Water |
| Sololaki | Generator disabled | Finish The Stairs |
| Freedom Square | One of the two requirements | Finish The Second Winter and collect the relay kit |
| Rustaveli | One of the two requirements | Finish Last Dispatch and patch the avenue relay |
| Vera Park | One of the two requirements | Finish Lamp Nine and patch the park relay |
| Mtatsminda | One of the two requirements | Finish One More Turn and transmit Roll Call |

Default state is occupied. Unknown districts report restricted. The six campaign keys come from progression.DISTRICTS. Use g.city.territories.status(id) for a map label and g.city.territories.liberated(id) in the simulation. The survey edge for Sololaki to Freedom Square is z = -390 to keep the square patrol's short walk inside its home district.

Drivers of marked vehicles no longer receive vehicle inspections at a liberated checkpoint. The officer releases an existing inspection without reporting the plate. Distant street guards stand down only when calm, untagged, over 110 m away and out of sight. Nearby or tagged guards may remain until the next deployment. Withdrawing cancels navigation and disposes the actor without creating a death, loot or reward. Mission soldiers and their alarms remain independent.

Reports are still filed. For reports located in a liberated district, regular dispatch waits for full lockdown and is limited to one wave. A transport already there can still unload its own troops. Military convoys, weapons in view and active searches remain dangerous. Crossing an imaginary border never clears wanted status.

## Checks

    node --test tools/territories-test.mjs tools/posts-test.mjs tools/inspection-test.mjs tools/occupation-test.mjs
    node tools/gpu.mjs tools/test-territories.mjs

All 29 CPU tests passed. A staged survey campaign used synthetic operation and relay receipts with normal AI, control, save and restore paths. Vera moved from occupied to contested to liberated. Two guards withdrew out of sight, leaving eight posts with zero casualty events. The restored campaign retained eight and Vera's liberated state. This probe uses staged quest progress and does not assess mission difficulty.
