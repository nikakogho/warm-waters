// A soldier taken from behind stays on his feet with his hands at his throat until the knife is in, then the ordinary ragdoll takes over.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {create} from '../src/actors/index.js';
import {bindScans} from '../src/actors/cloth.js';

test('held upright first, down afterwards; a drop or a shot is not held',async t=>{
 t.mock.method(globalThis,'fetch',async path=>new Response(await fs.promises.readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture());
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 bindScans(null,8);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.01,200),up=new T.Vector3(0,1,0);
 camera.position.set(0,1.6,3);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
 const physics={raycast:(o,d,max)=>d.y<0&&o.y>=0&&-o.y/d.y<=max?{point:o.clone().addScaledVector(d,-o.y/d.y),normal:up,distance:-o.y/d.y}:null,lineOfSight:()=>true};
 const actors=await create({scene,camera,gym:true,physics});
 const fall=info=>{
  const a=actors.spawn('rifleman',{variant:0});for(let i=0;i<30;i++)actors.update(1/60);
  a.die({dir:new T.Vector3(0,0,-1),part:'takedown',takedown:true,...info});const rag=a.rag,rows=[];
  for(let i=0;i<240;i++){actors.update(1/60);const h=a.head(),l=a.hand(true),r=a.hand(false);rows.push({t:(i+1)/60,head:h.y,hands:Math.max(h.distanceTo(l),h.distanceTo(r)),gun:!!a.rig.freeGun})}
  assert.equal(a.rag,rag,'carrying and looting keep the body they were given');
  assert.ok([...rag.p].every(Number.isFinite));a.dispose();return rows};
 const at=(rows,s)=>rows[Math.round(s*60)-1],held=fall({hold:.4}),plain=fall({}),drop=fall({drop:true});
 t.diagnostic(JSON.stringify([.2,.38,.6,1,4].map(s=>[s,at(held,s),at(plain,s).head,at(drop,s).head])));
 assert.ok(at(held,.38).head>1.35&&at(held,.38).hands<.45&&!at(held,.38).gun);
 assert.ok(at(plain,.38).head<at(held,.38).head-.15&&at(drop,.38).head<at(held,.38).head-.15);
 for(const rows of [held,plain,drop])assert.ok(at(rows,4).head<.5&&at(rows,4).gun);
});
