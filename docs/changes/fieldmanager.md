# CITY-001 field integration

Working on main. See board decisions in 50ce11c and system registration in 3908655. Root owns packaging and releases. The separate Claude vehicle branch owns car art and vehicle changes. Check `node tools/team.mjs status` and `node tools/team.mjs inbox` before assuming a ticket is integrated.

## Integration boundaries

- Fieldops owns the five full-scale fort garrisons and their casualty ledger. The relief truck uses the existing stock of eight, the same manifest and typed assignments. Transfer and restoration must preserve stock and avoid restoring dead garrison members.
- Fieldworks owns physical placement, clearance, controls and visual details. Fieldclimb owns traversal. The city layout migration checks the new solid footprints. A collider change requires a new survey bake.
- Capture awards go through progression. Territories reads receipts. Existing mission and relay receipts remain valid. Occupation receives a confirmed fort alarm. Check the difference between local detection, a confirmed alarm and an actual dispatch when testing stealth.
- Resistance runs the couriers on a six-district graph. A nearby pedestrian supplies a contact in the street. Field radio presents written reports and the map shows available incidents. The radio and map should never generate or refresh the events they report.
- The second rank of each existing tree grants a field action. Keep paid actions on the shared wallet. Test insufficient cash and a full inventory before testing rewards.

## Verification and limits

The independent focused CPU run passed 66 checks across the fort gameplay, physical sites, radio, couriers, operations map, climbing, skills, transfer, territories, posts, occupation and survey resume suites during integration. Run the current suites again after any changes.

| Trial | Scope |
| --- | --- |
| Navigation below | 85 successful path requests with 484,333 cached nodes. Includes both interior and exterior approaches. |
| Fort clearance | Static collider checks at controls and approaches. No enemy fire. |
| Vault and climb | Ten live movement trials with initial placement and frozen AI. All returned to grounded movement. |
| Map | Five live sites with staged events and district resources. Pin, zoom and report checks. |
| Skills | Staged inventory and witnesses, verified three noise pulses, reserve contents and three tagged enemies. |
| Five fort captures | Staged positions, stopped AI, scripted kills and ordinary interaction controls. Inspect the latest fieldops notes for results. |
| Resistance | Deterministic simulation and staged contact checks. A courier trip uses district timers, with no actor walking the entire distance. |

These tests cannot establish the difficulty of a normal assault or stealth completion. A useful follow-up is to approach from a neighbouring street, leave AI and damage enabled, compare an intact and disabled alarm, then escape or raise the flag. Repeat after a save and return with a different route.

## Reproduce the cached navigation audit

Run this PowerShell block from the main checkout after baking the full-scale survey. It reads the indexed file, reconstructs the full-scale collision scene with the same flat seam as the static clearance tests and uses the game's AI pathfinder. The current city maximum X and Z bounds are 120 and 165. Recheck them if the city expands.

Each site contributes five patrol legs, five pavement-to-guard approaches and four entrances to the flag. The depot, signals station and fuel yard each add five approaches from an eligible truck stop. The prison and barracks sit beyond the current 65 m drop search. An experimental nearest-road start could reach those guards along paths of 152–176 m and 296–325 m respectively. That experiment did not change the truck routes. The largest snap adjustment was 1.48 m at the barracks side boundary. Path availability does not demonstrate that a soldier can finish a route through moving traffic.

```powershell
@'
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from './src/core/physics.js';
import {Batch,Colliders} from './src/world/batch.js';
import {Nav} from './src/core/nav.js';
import {restoreNav} from './src/core/nav-bake.js';
import {Paths} from './src/ai/paths.js';
import {supplyRoad} from './src/city/supply-road.js';
import {dropArc} from './src/city/troop-carrier.js';
import {districtAt} from './src/city/occupation.js';
globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('./src/city/survey.js');
const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
const mats={opaque:material,cutout:material,farWall:material};
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
ph.build(C.build());
const [x,z]=u.limits,n=new Nav(ph); n.b={min:{x,z}};n.nx=Math.floor(120-x);n.nz=Math.floor(165-z);n.cols=new Array(n.nx*n.nz);
const key=JSON.parse(await fs.readFile('./assets/baked/nav-index.json')).survey;
console.log(key,u.limits);
restoreNav(n,(await fs.readFile('./assets/baked/'+key+'.bin')).subarray(32));
const p=new Paths(n);console.log(n.nodes.length,p.main);
assert.equal(u.forts.length,5);
const road=supplyRoad({uptown:u,groundAt:u.ground});
for(const t of u.forts){
  let max=0,count=0,failed=[];
  function route(a,b,label){
    const aa=p.snap(a,undefined,2),bb=p.snap(b,undefined,2);
    if(!aa||!bb){failed.push([label,'snap',!!aa,!!bb]);return}
    max=Math.max(max,aa.distanceTo(a),bb.distanceTo(b));
    let path;p.request({},aa,bb,q=>path=q);p.update(3000);
    if(!path)failed.push([label,'route']);else count++;
  }
  let a=t.guards[1];
  for(const [i,b] of t.patrol.concat(t.patrol[0]).entries()){route(a,b,'patrol'+i);a=b}
  const d=t.drop||t.at(0,14),arc=dropArc(road,d);
  for(const [i,b] of t.guards.entries()){
    route(t.at(0,17),b,'street'+i);
    if(arc!=null)route(road.pts[(Math.round(arc/road.step)+road.pts.length-3)%road.pts.length],b,'truck'+i);
  }
  for(const [i,a] of [t.at(0,17),t.at(-22,1.6),t.at(-10.5,-10),t.at(22,1.6)].entries()){
    route(a,t.at(0,-.4),'flag'+i)
  }
  console.log(t.id,districtAt(t,true),arc,count,max,failed);
  assert.equal(t.district,districtAt(t,true));
  assert.deepEqual(failed,[]);
  assert.equal(count,arc==null?14:19);
}
'@ | node --input-type=module --no-warnings -
```
