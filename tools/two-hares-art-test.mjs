import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {hareArt} from '../src/city/two-hares-art.js';

const site={yaw:0,at:(x,z,y=0)=>new T.Vector3(x,y,z)};
const moons=[{x:-.64,y:1.54,r:.48},{x:.64,y:1.54,r:.48}];
const frame={night:true,lane:-18,mode:'pair',moons,steady:0,play:null,solo:false,pair:false,
 shadows:moons.map(m=>({...m,scale:2.1,beamX:-m.x,beamY:.748,lit:true}))};
test('Iveria executive sees both moon centres and cutout, then the whole apparatus clears the lane',()=>{
 const scene=new T.Scene(),art=hareArt({scene},site);
 art.update(frame);scene.updateMatrixWorld();
 const cloth=art.stage.getObjectByName('Moon cloth'),rig=art.stage.getObjectByName('Brass rod and cutout');
 const eye=site.at(-18.38,29.19,1.23),camera=new T.PerspectiveCamera(75,16/9,.05,100);
 camera.position.copy(eye);camera.updateMatrixWorld();
 for(const {x,y} of moons){
  const p=site.at(-18+x,18,y),ray=new T.Raycaster(eye,p.clone().sub(eye).normalize());
  assert.equal(ray.intersectObject(art.stage)[0].object,cloth);
  const ndc=p.project(camera);
  assert.ok(Math.abs(ndc.x)<.18&&ndc.y>0&&ndc.y<.22)
 }
 const card=site.at(-18.04,22.5,1.05);
 assert.equal(new T.Raycaster(eye,card.sub(eye).normalize()).intersectObject(art.stage)[0].object,rig);
 assert.equal(art.stage.children.length,3);
 for(const m of art.stage.children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
 const lever=art.stage.getObjectByName('Shutter'),start=lever.rotation.z;
 art.update({...frame,lane:-14,shutter:true,pair:true});
 assert.ok(art.stage.position.equals(site.at(-14,18)));assert.ok(start*lever.rotation.z<0);
 assert.deepEqual(art.pins.children.map(m=>m.visible),[true,false]);
 art.update({...frame,folded:true,pair:true,solo:true});
 assert.equal(art.stage.visible,false);assert.deepEqual(art.pins.children.map(m=>m.visible),[true,true]);
 assert.ok(art.pins.position.equals(site.at(-3.2,11.65,1.55)));
 art.dispose();assert.equal(scene.children.length,0)
});

test('static cloth reuses its texture, both endings animate, and all maps are released',()=>{
 const scene=new T.Scene(),texts=[],old=globalThis.document;
 // Record drawing calls without a browser or GPU.
 const ctx=new Proxy({
  canvas:{},fillText:s=>texts.push(s),
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})
 },{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const art=hareArt({scene},site),map=art.stage.getObjectByName('Moon cloth').material.map;
  art.update({...frame,shadows:[]});assert.equal(texts.at(-1),'HEADLIGHT THEATRE');
  art.update(frame);assert.equal(texts.at(-1),'ROLL · STOP · HOLD');
  const first=map.version;
  art.update(frame);assert.equal(map.version,first);
  art.update({...frame,steady:.4});assert.ok(texts.includes('HOLD STILL'));
  const before=texts.length;
  art.update({...frame,play:.42});assert.ok(map.version>first);
  assert.equal(texts.length,before);
  art.update({...frame,pair:true});assert.equal(texts.length,before);
  art.update({...frame,play:.98});assert.equal(texts.at(-1),'TOGETHER');
  art.update({...frame,mode:'solo',moons:[{x:0,y:1.54,r:.59}],play:.98});assert.equal(texts.at(-1),'STAR CATCHER');
  let disposed=0;
  scene.traverse(m=>m.material?.map?.addEventListener('dispose',()=>disposed++));
  art.dispose();assert.equal(disposed,3)
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});
