import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial,Scene,Vector3} from 'three';
import {installSiteRelief} from '../src/city/site-relief-art.js';

test('recovery art follows actual completion and releases its geometry on departure',()=>{
 const t={id:'baths',district:'baths',x:0,y:4,z:0,yaw:.7,at:()=>({y:4})};
 const board={...t,w:2,h:1};
 const base={...t,state:{done:true}},prison={...t,state:{done:true}},forts=new Set();
 const u={survey:true,bases:[base],prisons:[prison],forts:[t]};
 const post={site:{...t,board}},depot={...t,prints:{board:[board]}},gate={...t,hut:t};
 const city={warOutposts:{posts:[post]},warDepots:{sites:[depot]},army:{gates:[gate]},forts};
 const scene=new Scene(),pos=new Vector3(),opaque=new MeshBasicMaterial();
 const g={world:{uptown:u,materials:{opaque}},city,scene,player:{pos}};
 assert.equal(installSiteRelief({...g,replayId:'baths'}).update,undefined);
 const art=installSiteRelief(g),visible=()=>scene.children.filter(m=>m.visible);
 art.update(.3);
 assert.equal(scene.children.length,0);
 prison.state.complete=true;
 art.update(.3);
 assert.match(visible()[0].name,/prison-baths/);
 base.state.captured=post.taken=depot.off=gate.free=true;
 forts.add(t.id);
 art.update(.3);
 assert.equal(visible().length,6);
 let disposed=0;
 for(const m of visible()){
  assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  assert.ok(m.geometry.index.count<400*3);
  m.geometry.addEventListener('dispose',()=>disposed++)
 }
 base.state.captured=false;
 art.restore();
 art.update(0);
 assert.equal(visible().length,5);
 pos.x=500;
 art.update(.3);
 assert.equal(scene.children.length,0);
 assert.equal(disposed,6)
});
