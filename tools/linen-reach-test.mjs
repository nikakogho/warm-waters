import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Kit} from '../src/actors/kit.js';
import {loadPeople,withBody,shoulders} from '../src/actors/people.js';
import {linenPickup} from '../src/city/linen-pickup.js';
import {groceries} from '../src/city/groceries.js';
import {Group,Vector3,Matrix4,Quaternion,TextureLoader,Texture,Triangle} from 'three';
import {Rig} from '../src/actors/rig.js';
import {B,NB,LINEN_GRIP} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';

function actor(variant,type='civilian'){
 const spec=resolved(type,{variant}).spec;
 const r=new Rig(spec,new Float32Array(NB*16),type==='civilian');
 r.phase=r.t=r.style=r.seed=0;r.snap=true;r.blink=8;
 return r
}
const wrist=r=>new Vector3().fromArray(r.X,B.handL*3);
const contact=r=>new Vector3(...LINEN_GRIP).applyQuaternion(new Quaternion().fromArray(r.Q,B.handL*4)).add(wrist(r));
const nominal=p=>p.clone().add(new Vector3(-.003,-.071,-.006));
function advance(root,r,n=1){
 for(let j=0;j<n;j++){r.dt=1/24;r.update(r.dt,root,()=>0,false)}
}

test('linen pickup reaches before the bag attaches and then settles to carry',()=>{
 const root=new Group(),carry=new Vector3(-.31,.94,-.052);
 for(let i=0;i<6;i++){
  const r=actor(i);advance(root,r,12);
  const target=new Vector3(-.22,1.49,-.45);
  r.linenReach=carry.clone();
  for(let frame=1;frame<=16;frame++){
   r.linenReach.lerpVectors(carry,target,frame/16);
   advance(root,r)
  }
  for(let frame=0;frame<12;frame++){
   advance(root,r);
   assert.ok(contact(r).distanceTo(nominal(target))<.002,'contact at the sill');
   assert.ok(!r.shopping)
  }
  r.shopping=true;
  const raised=new Vector3(-.24,1.59,-.37);
  for(let frame=1;frame<=11;frame++){
   r.linenReach.lerpVectors(target,raised,frame/11);
   advance(root,r);
   assert.ok(contact(r).distanceTo(nominal(r.linenReach))<.002,'hand stays on strap')
  }
  for(let frame=1;frame<=21;frame++){
   r.linenReach.lerpVectors(raised,carry,frame/21);
   advance(root,r)
  }
  r.linenReach=null;
  let last=wrist(r);
  for(let frame=1;frame<=12;frame++){
   advance(root,r);const current=wrist(r);
   assert.ok(last.distanceTo(current)<.02,'no wrist snap on release');
   last=current
  }
  assert.equal(r.linenTarget,null);
  assert.ok(last.distanceTo(carry)<.05)
 }
});

test('pooling, panic and occupied hands cannot keep a stale pickup',()=>{
 const root=new Group();
 for(const type of ['civilian','rifleman']){
  for(const conflict of ['umbrella','parcelGrip','panic','pool']){
   const r=actor(0,type);r.linenReach=new Vector3(-.22,1.49,-.45);advance(root,r,6);
   if(type==='rifleman')assert.ok(!r.linenTarget);
   if(conflict==='panic')r.play('panic');
   else if(conflict==='pool'){r.resetStride();assert.equal(r.linenReach,null)}
   else r[conflict]=true;
   advance(root,r);
   assert.equal(r.linenTarget,null);
   assert.ok(!r.linenWeight)
  }
 }
});

// Probe actual posed vertices independently of the nominal attachment offset.
function surface(mesh,bones,strap){
 const {position,skinIndex,skinWeight}=mesh.attributes,hand=[],q=new Vector3(),m=new Matrix4();
 for(let i=0;i<position.count;i++){
  const b=skinIndex.getX(i);
  if(b<B.handL||b>B.thL)continue;
  const v=hand[i]=new Vector3();
  for(let j=4*i;j<4*i+4;j++)if(skinWeight.array[j]){
   m.fromArray(bones,16*skinIndex.array[j]);
   v.addScaledVector(q.fromBufferAttribute(position,i).applyMatrix4(m),skinWeight.array[j]/255)
  }
 }
 const ix=mesh.index.array,tri=new Triangle();
 let distance=Infinity;
 for(let i=0;i<ix.length;i+=3){
  const a=hand[ix[i]],b=hand[ix[i+1]],c=hand[ix[i+2]];
  if(a&&b&&c)distance=Math.min(distance,tri.set(a,b,c).closestPointToPoint(strap,q).distanceTo(strap))
 }
 return distance
}

test('the strap touches the actual skinned left hand at the hatch and during lift',async t=>{
 t.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
 t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture());
 await loadPeople(['gia','gela','otar','luka','maro','nanuli','man','zaira','eteri']);
 const g={world:{heightAt:()=>0},scene:new Group()};
 for(let i=0;i<6;i++){
  const r=actor(i),root=new Group(),scale=r.scale;
  root.position.set(18.08,-.014,-47.55);root.rotation.y=Math.PI;g.scene.add(root);
  const a={root,scale,rig:r},hatch=linenPickup(g,groceries());
  const k=new Kit({lod:0});r.spec.extras(k);
  const mesh=withBody(k.build(),r.spec.body,0);r.shX=shoulders(r.spec.body)??r.shX;
  hatch.show();const bag=g.scene.getObjectByName('Laundry tote');
  for(let frame=0;frame<=96;frame++){
   const wait=4-frame/24;
   hatch.reach(a,wait,42);advance(root,r);a.afterPose?.(a,3);
   if(wait<.5||wait>2.65)continue;
   const strap=root.worldToLocal(bag.getWorldPosition(new Vector3())).divideScalar(scale);
   assert.ok(contact(r).distanceTo(strap)<.003,'grip drift '+[i,wait]);
   const fore=wrist(r).sub(new Vector3().fromArray(r.X,B.foreL*3));
   const palm=new Vector3(0,-1,0).applyQuaternion(new Quaternion().fromArray(r.Q,B.handL*4));
   assert.ok(fore.angleTo(palm)<1.42,'wrist fold '+[i,wait,fore.angleTo(palm)]);
   if(frame%4===0){
    const gap=surface(mesh,r.out,strap)*scale;
    assert.ok(gap<.008,'skin missed 8mm strap '+[i,wait,gap])
   }
  }
  hatch.hide(a);a.putAway?.();root.removeFromParent();mesh.dispose()
 }
});
