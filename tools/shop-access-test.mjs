// Ground, approach and real E targeting against the integrated sidewalk, no GPU.
import * as T from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(path.resolve('src',name+'.js')));
globalThis.location={search:'?city=1'};
globalThis.document={createElement(){return {getContext(){return {fillRect(){},fillText(){},strokeRect(){}}}}}};
const {locations}=await load('city/shop-sites');
const {MAP}=await load('world/maps/index');
const {buildUptown}=await load('city/uptown');
const {Batch,Colliders}=await load('world/batch');
const {buildGeo}=await load('world/geo');
const {Physics}=await load('core/physics');
const {createInteract}=await load('player/interact');
const G=buildGeo(JSON.parse(fs.readFileSync('src/world/geo-data.json'))),C=new Colliders();
Object.assign(G,{decks:[],climbs:[],MAP,scan:{put(){}}});
(await MAP.parts()).prepare(G);
const U=buildUptown(G,new Batch(),C,{},new T.Scene());
const physics=new Physics();
physics.build(C.build());
const V=(...a)=>new T.Vector3(...a);
test('all counters have level approaches and respond to E through real line of sight',()=>{
 for(const {id,x,z,dir} of locations){
  const y=U.ground(x,z),pos=V(x,y,z+dir*1.65);
  const p={pos,yaw:dir>0?0:Math.PI,pitch:-.13,alive:true,mode:'walk',grounded:true};
  const g={THREE:T,world:{markers:{}},physics,bus:{on(){},emit(){}},ui:{prompt(){}},input:{down:()=>false,pressed:k=>k==='interact'}};
  const i=createInteract(g,p,{},{});i.reset();
  let used=false;
  p.addInteractable({kind:'shop',id,pos:V(x,y,z+.18*dir),radius:2.65,once:false,low:true,text:id,onUse(){used=true}});
  i.update(.15);assert.ok(used,id+' not targetable');
  assert.ok(physics.raycast(V(x,y+.7,z+dir*1.65),V(0,0,-dir),2),id+' counter missing');
  for(let d=1;d<=5;d+=.25){
   const floor=physics.raycast(V(x,y+1,z+dir*d),V(0,-1,0),2);
   assert.ok(floor&&Math.abs(floor.point.y-y)<.2,id+' invalid sidewalk at '+d)
  }
 }
});
test('garage rebuild bay has clear headroom and solid road',()=>{
 for(let x=-244;x<=-238;x+=.5)for(let z=-225;z<=-223;z+=.5){
  const y=U.ground(x,z),floor=physics.raycast(V(x,y+3,z),V(0,-1,0),3.2);
  assert.ok(floor&&Math.abs(floor.point.y-y)<.02,[x,z,floor?.point.y])
 }
});
