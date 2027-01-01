import * as T from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prisonSites} from '../src/city/prison-sites.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {yardHistory} from '../src/city/prison-yard-history.js';
import {yard,buildPrisonYards} from '../src/city/prison-yard.js';
import {prepShutters,installShutters} from '../src/city/prison-shutters.js';
import {Physics} from '../src/core/physics.js';

test('six prisons have open escape paths, screened service lanes, working tower platforms and bounded static geometry',()=>{
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 u.ground=roadHeight;
 const sites=u.prisons=prisonSites(u),B=new Batch(),C=new Colliders();
 const scene=new T.Scene(),mat=new T.MeshBasicMaterial();
 buildPrisonYards(B,C,u,scene,{opaque:mat,cutout:mat});
 assert.equal(sites.length,6);
 const ph=new Physics();ph.build(C.build());
 const distinct=new Set(),courts=new Set(),screens=new Set();
 for(const t of sites){
  prepShutters(ph,t);
  const b=new Batch(),c=new Colliders();
  b.at(t.x,0,t.z,t.yaw,()=>yard(b,c,t));
  // The first wall panel identifies the former workplace via layer/tint.
  const skin=b.b.values().next().value;
  distinct.add([skin.f[0],...skin.c.subarray(8,11)].join(':'));
  // Measured before adding the district surfaces: 2488, of which
  // 1220 were persistent. New ground markings must stream together.
  const history=new Batch();
  yardHistory(history,t);
  assert.ok(history.tris()<1000&&b.tris()<3488);
  const lane=history.b.values().next().value;
  courts.add([lane.f[0],...lane.c.subarray(0,3)].join(':'));
  for(const [key,chunk] of history.b){
   assert.equal(key.split('|')[1],'1');
   for(let j=0;j<chunk.v;j+=4){
    const p=chunk.p.subarray(3*j,3*j+12);
    const xs=p.filter((_,i)=>i%3===0),zs=p.filter((_,i)=>i%3===2);
    assert.ok(Math.max(...xs)<=-28||Math.min(...xs)>=-26||
      Math.max(...zs)<=-15||Math.min(...zs)>=-13,t.id+' covered shaft');
    assert.ok(Math.max(...xs)<-29||Math.min(...xs)>-23||
      Math.max(...zs)<-11||Math.min(...zs)>-2||p[1]<.1,t.id+' floating brace')
   }
   for(let j=0;j<chunk.v;j++){
    const [x,y,z]=chunk.p.subarray(3*j,3*j+3);
    assert.ok(Math.abs(x)<=30&&Math.abs(z)<=30.5&&y>.005&&y<3.25);
    if(y<.08)assert.ok(chunk.n[j*3+1]>=0)
   }
  }
  assert.ok(Object.values(c.s).reduce((n,a)=>n+a.length/9,0)<=600);
  const persistent=[...b.b].filter(([k])=>k.split('|')[1]==='0').reduce((n,[,v])=>n+v.v/2-v.q,0);
  assert.ok(persistent<=1220);
  for(const q of b.b.values())for(let i=0;i<q.v;i++){
   const [x,y,z]=q.p.subarray(i*3,i*3+3);
   assert.ok(t.inside(x,z)&&y>t.y-.2&&y<t.y+8.2)
  }
  const route=(...pts)=>{
   for(let i=1;i<pts.length;i++){
    const p=t.at(...pts[i-1]),q=t.at(...pts[i]),n=Math.ceil(p.distanceTo(q)/.2);
    for(let k=0;k<=n;k++){
     const a=p.clone().lerp(q,k/n);
     const hit=ph.depenetrate(a.clone().setY(a.y+.02),.36,1.85);
     assert.ok(!hit.wall&&!hit.ceil,t.id+' blocked at '+t.local(a.x,a.z))
    }
   }
  };
  route([0,32],[0,-12]);
  route([-23,32],[-23,27],[-22,24],[-22,-12],[-12,-12]);
  route([-9,22.2],[-15,22.8],[-22,24],[-22,4],[-20.1,4]);
  route([-22,6],[21,6],[21,-24],[-21,-24]);
  route([0,11.2],[8,11.2]);
  for(const [x,z] of [[26,25],[-26,-25]]){
   const p=t.at(x,z),hit=ph.groundAt(p.x,p.z,t.y+6);
   assert.ok(Math.abs(hit.point.y-t.y-5)<.002);
   assert.ok(ph.lineOfSight(t.at(x,z,6.57),t.at(x>0?4:12,z>0?20:-24,1.5)))
  }
  assert.equal(ph.lineOfSight(t.at(-22,15,1.6),t.at(-15,15,1.6)),false);
  assert.equal(ph.lineOfSight(t.at(0,32,1.6),t.at(0,1,1.6)),true);
  assert.equal(ph.lineOfSight(t.at(13,32,1.6),t.at(13,27,1.6)),false);
  // Sample crouch cover across the search yard, independent of paint.
  // No artificial wall should hide a standing player in that lane.
  const samples=[];
  for(const x of [-15,-10,-5,6,10,12])for(const z of [13,14,15,16,17,18]){
   const edge=t.at(x,z-1.5,1.6);
   assert.ok(ph.lineOfSight(edge,t.at(x,z+1.5,1.65)));
   samples.push(+ph.lineOfSight(edge,t.at(x,z+1.5,1.05)))
  }
  screens.add(samples.join(''));
  t.showYardKeys(true);
  assert.equal(scene.children.filter(m=>m.visible).length,1);
  t.showYardKeys(false)
 }
 assert.equal(distinct.size,6);
 assert.equal(courts.size,6);
 assert.equal(screens.size,6);
 for(const t of sites){
  const pos=t.at(0,35),cars=[];
  const g={world:{materials:{opaque:mat}},scene:new T.Scene(),physics:ph,player:{pos},vehicles:{cars}};
  const update=installShutters(g,t);
  function state(active,blocked){
   assert.equal(update(active),blocked);
   for(const x of [0,-23]){
    assert.equal(ph.lineOfSight(t.at(x,31,1.5),t.at(x,29,1.5)),!blocked);
    const {wall}=ph.depenetrate(t.at(x,30.22,.02),.36,1.8);
    assert.equal(!!wall,blocked)
   }
   assert.equal(g.scene.children.filter(m=>m.visible).length,blocked?1:0)
  }
  state(false,true);
  pos.copy(t.at(-23,30.5));state(false,true); // still outside
  state(true,false);
  pos.copy(t.at(3,5));state(false,false); // chapter start or landed
  pos.copy(t.at(-23,30.35));state(false,false);
  pos.copy(t.at(-23,32));state(false,true);
  pos.copy(t.at(2,-4));state(false,false); // recovered an inside save
  cars.push({body:{pos:t.at(0,33)}});
  pos.copy(t.at(0,36));state(false,false);
  cars[0].body.pos.copy(t.at(0,20));state(false,true);
  state(true,false)
 }
});
