import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {create} from '../src/actors/index.js';
import {bindScans} from '../src/actors/cloth.js';
import {militarySeat,militaryBench} from '../src/actors/vehicle-seats.js';
import {B} from '../src/actors/bones.js';
const V=(...a)=>new T.Vector3(...a);

test('seated infantry follow the cab and present a single posed hit surface',async t=>{
 t.mock.method(globalThis,'fetch',async path=>new Response(await fs.promises.readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture());
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 bindScans(null,8);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.01,200),g={scene,camera,gym:true};
 const actors=g.actors=await create(g);
 const source=actors.seatedBody;
 const rigs=[];
 actors.seatedBody=(...args)=>{const b=source(...args);rigs.push(b);return b};
 for(const role of ['driver','passenger','gunner','bench']){
  const i=role==='driver'?0:1,mesh=new T.Mesh(),a={mesh,i:role==='gunner'?0:1,id:'test'};
  const far=new T.BoxGeometry(.5,.7,.36);
  const m=role==='bench'?militaryBench(g,a,i):militarySeat(g,a,i,role,far,mesh,[0,0,0]);
  if(role==='bench'){mesh.add(m);m.load('bench-rifleman',far)}
  m.tick(.1);mesh.updateMatrixWorld(true);
  const body=rigs.at(-1),skin=body.mesh,point=b=>V().fromArray(body.rig.X,3*b).applyMatrix4(skin.matrixWorld);
  const s=role==='bench'?1:-1;
  const hand=point(B.handL),hips=point(B.hips),knee=point(B.shinR),foot=point(B.footR);
  assert.ok((hips.z-knee.z)*s>.28&&Math.abs(knee.y-hips.y)<.12&&knee.y-foot.y>.30);
  assert.ok((hips.z-hand.z)*s>(role==='driver'?.32:.10));
  assert.equal(body.rig.weaponVis,role==='bench');
  assert.ok(skin.geometry.index.count/3<19000);
  const inside=()=>{
   const point=V();
   for(let j=0;j<skin.geometry.attributes.position.count;j++){
    if(!skin.boundingBox.containsPoint(skin.getVertexPosition(j,point)))assert.fail(role+' escapes ray bounds '+point.toArray())
   }
  };
  inside();
  assert.equal(actors.list.size,0);assert.equal(skin.parent,m);
  assert.ok(skin.geometry.groups.length>1);
  const y=role==='bench'?2.48:.63;
  function shot(){return new T.Raycaster(V(2,y,0),V(-1,0,0)).intersectObject(mesh,true).find(h=>h.object!==mesh)}
  assert.equal(shot()?.object===skin,true,role+' eye height');
  m.visible=false;assert.equal(shot(),undefined);
  m.visible=true;m.userData.inactive=true;assert.equal(shot(),undefined);m.userData.inactive=false;
  const head=point(B.head);
  mesh.position.z=20;for(let j=0;j<8;j++)m.tick(.1,true);
  assert.ok(skin.geometry.index.count/3<4000);
  assert.ok(point(B.head).y<head.y-.015);
  inside();assert.ok(body.rig.vehicleSeat.cover>.9);
  mesh.position.z=100;m.tick(.1);assert.equal(m.children[0].geometry,far);
  mesh.position.z=0;m.tick(.1);assert.equal(m.children[0],skin);
  m.board();m.tick(.1);assert.ok(point(B.head).y<head.y-.07);assert.ok(body.rig.vehicleSeat.entry>0);
  inside();m.reset();m.tick(.1);assert.equal(body.rig.vehicleSeat.entry,0);
  const soldier={rig:{}};m.exit(soldier);assert.ok(soldier.rig.dismount>0);
  if(role==='bench'){m.load('bench-heavy',far);m.tick(.1);assert.equal(rigs.at(-1).key,'heavy0')}
 }
});
