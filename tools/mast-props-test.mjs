import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {mastSite} from '../src/city/mast-site.js';
import mission from '../src/missions/mast.js';
import map from '../src/world/maps/mast.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildMastProps} from '../src/city/mast-props.js';

test('park props are absent in the default survey',()=>{
 assert.equal(buildMastProps(null,null,null,null,null,{}),undefined)
});

test('park cover clears patrols, gear, landing strip and relay access on the summit surface',()=>{
 const mast=mastSite(),{ground,at}=mast;
 const {x:X,z:Z}=at(0,0);
 const solids=[],scans=[],B=new Batch(),C=new Colliders(),scene=new Scene();
 const G={scan:{put:(...q)=>scans.push(q)},coverPts:[]};
 function track(x,z,w,d,yaw){
  assert.ok(mast.inside(x,z));
  const c=Math.cos(yaw),s=Math.sin(yaw);
  solids.push({x:x-X,z:z-Z,distance(a,b){
   const u=a+X-x,v=b+Z-z;
   return Math.hypot(Math.max(0,Math.abs(u*c-v*s)-w/2),Math.max(0,Math.abs(v*c+u*s)-d/2))
  }})
 }
 C.box=function(m,x,y,z,w,h,d,yaw=0){
  track(x,z,w,d,yaw);
  Colliders.prototype.box.call(this,m,x,y,z,w,h,d,yaw)
 };
 C.cyl=function(m,x,y,z,r,...args){
  track(x,z,2*r,2*r,0);
  Colliders.prototype.cyl.call(this,m,x,y,z,r,...args)
 };
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
 try{buildMastProps(G,B,C,{},scene,{mast})}
 finally{delete globalThis.document}
 const [exitX,exitZ]=mission.exit;
 const phone=solids.find(s=>Math.abs(s.x-exitX+1.3)<.001&&s.z===exitZ);
 assert.ok(phone&&phone.distance(exitX,exitZ)>1,'operator call station beside the exit');
 const clips=new Set();
 function clear(name,x,z,r=.6){
  for(const s of solids)if(s.distance(x,z)<r)clips.add(name+' blocked by '+s.x+','+s.z)
 }
 for(const e of mission.enemies){
  let [x,z]=e.at;
  clear(e.id,x,z);
  for(const [a,b] of e.patrol??[]){
   const n=Math.ceil(Math.hypot(x-a,z-b)*4);
   for(let j=1;j<=n;j++)clear(e.id,x+(a-x)*j/n,z+(b-z)*j/n);
   x=a;z=b
  }
 }
 for(const p of [mission.spawn.at,mission.exit,...mission.ammo,...mission.medkits,
  ...map.alarms.map(a=>a.at),...mission.barrels.map(q=>q.at),map.ziplines[0].to,[3,9.75]])
  clear('goal '+p,p[0],p[1],1);
 // Wider than the landing trigger, including the walking route out.
 for(let x=-220;x<=-135;x++)for(let z=-3;z<=30;z++)clear('landing',x,z,1);
 clear('cable runout',-227,18,4);
 for(const [x,z] of [[-243,16],[-266,18],[-282,20],[-300,23],[-313,26]])clear('exit walk',x,z,2);
 assert.ok(scans.filter(([id])=>id==='painted_wooden_bench').length>=5);
 for(const [,x,y,z] of scans)assert.ok(mast.inside(x,z)&&Number.isFinite(y));
 for(const [x,z,nx,nz,y] of G.coverPts){
  assert.equal(y,ground(x,z));
  assert.ok(Math.abs(Math.hypot(nx,nz)-1)<1e-6);
  clear('cover',x-X,z-Z,.38)
 }
 const bytes=[...B.b.values()].reduce((total,b)=>total+b.v*31,0);
 const collision=Object.values(C.s).reduce((total,q)=>total+q.length/9,0);
 console.log({bytes,collision,signs:scene.children.length,scans:scans.length,cover:G.coverPts.length});
 assert.deepEqual([...clips],[]);
 // Original fair + station: 629,424 vertex bytes / 966 collider triangles
 // (700k / 1150 allowance). With both gardens, stay under 1 MiB total.
 assert.ok(G.coverPts.length>=30&&bytes<1024*1024&&collision<1600&&scans.length<300);
 assert.equal(scene.children.length,6);
 for(const plate of scene.children)assert.ok(Math.abs(plate.position.y-ground(plate.position.x,plate.position.z)-3.02)<.03)
});
