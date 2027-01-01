import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildSubsurface} from '../src/city/subsurface.js';
import {galleryPrints} from '../src/city/line-prints.js';
import {lineMosaic} from '../src/city/line-mosaic.js';

const C=new Colliders(),ph=new Physics();
const sub=buildSubsurface(new Batch(),C,{ground:()=>20.4,navWhere:()=>false});
const mouth=sub.mouths.find(q=>q.id==='collector-north').pos;
ph.build(C.build());

test('route posters face real approaches, are backed at all corners and leave exits clear',()=>{
 const poses=galleryPrints(mouth);
 assert.equal(poses.length,8);
 for(const [x,y,z,r,w] of poses){
  const forward=new Vector3(Math.sin(r),0,Math.cos(r)),back=forward.clone().negate();
  const centre=new Vector3(x,y,z);
  if(z<mouth.z+6&&z>mouth.z){
   // A painted rail follows the stair pitch over the wall.
   const rise=1.37+.155/2-.55*(z-mouth.z-w/2);
   assert.ok(y-mouth.y-w*.3125>rise&&y-mouth.y+w*.3125<2.34)
  }
  for(const a of [-.5,.5])for(const b of [-.3125,.3125]){
   const p=centre.clone().add(new Vector3(a*w*Math.cos(r),b*w,-a*w*Math.sin(r)));
   const hit=ph.raycast(p,back,.08);
   assert.ok(hit&&hit.distance>.009,'unsupported '+p.toArray());
   assert.ok(ph.lineOfSight(centre.clone().addScaledVector(forward,2),p),'hidden '+p.toArray())
  }
 }
 for(const [x,h] of [[-723,13.5],[-741,13.6],[-784,10.5]]){
  const p=ph.groundAt(x,-498,h+.2).point;
  assert.ok(!ph.depenetrate(p.clone().setY(p.y+.02),.39,1.85).wall)
 }
});

test('only a validated Hold Still impression changes gallery prints, and directions persist',()=>{
 const g={scene:new Scene(),city:{underLine:{active:true}},world:{uptown:{subsurface:sub}},player:{pos:mouth.clone()}};
 const ctx=new Proxy({fillText(t){text.push(t)}},{get:(o,k)=>o[k]??(()=>{})});
 const prev=globalThis.document,text=[];
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const job=lineMosaic(g,sub.line,{}, {crossing:()=>'safe'},{});
 const find=()=>g.scene.getObjectByName('Gallery route prints');
 try{
  let releases=0;
  const show=(raw,match)=>{
   text.length=0;job.restore(raw);job.update(.1);
   const panel=find();
   assert.ok(panel&&text.includes(match),text.join(' / '));
   assert.ok(text.includes('←  STREET   ·   FREEDOM SQ')&&text.includes('RELAY 6  →'));
   panel.material.map.addEventListener('dispose',()=>releases++);
   job.update(.1);assert.equal(find(),panel)
  };
  show({outcome:'name'},'SERVICE GALLERIES');
  const data={started:true,pieces:3,fitted:true,rubbed:true};
  show({...data,outcome:'name'},'თავისუფლების მოედანი');
  show({...data,outcome:'signatures'},'მაია   ·   ლალი   ·   გივი');
  assert.equal(releases,2);
  g.player.pos.set(500,0,0);job.update(.1);
  assert.ok(!find());assert.equal(releases,3);
  g.player.pos.copy(mouth);job.update(.1);assert.ok(find());
  g.city.underLine.active=false;job.update(.1);assert.equal(g.scene.children.length,0)
 }finally{
  job.dispose();
  if(prev)globalThis.document=prev;else delete globalThis.document
 }
});
