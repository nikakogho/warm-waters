// node --test tools/weapon-grips-test.mjs
// Use the production viewmodel and arm solver. Only 2D lettering and flash
// painting need stubs. See inspect-grips.mjs for glove and sleeve clipping.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createViewModel} from '../src/weapons/viewmodel.js';
import {createArms} from '../src/actors/arms.js';
import {FINGERS} from '../src/actors/hand.js';

function build(player={}){
 const previous=globalThis.document;
 const paint={save(){},restore(){},translate(){},rotate(){},scale(){},clearRect(){},fillRect(){},fillText(){},
  createRadialGradient(){return {addColorStop(){}}}};
 globalThis.document={createElement:()=>({getContext:()=>paint})};
 try{return createViewModel({THREE,scene:{environment:new THREE.Texture()},camera:new THREE.PerspectiveCamera(),time:1,player})}
 finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
}
const vm=build(),bones=vm.root.getObjectByName('fpArms').children[0].skeleton.bones;
const V=(...args)=>new THREE.Vector3(...args);
const weapons=['ak','carbine','crossbow','launcher','pistol','revolver','shotgun','smg'];
const wrist=2,left=18,index=8;
function frame(m,state={}){
 // Let pose interpolation settle before comparing bones in weapon space.
 for(let i=0;i<30;i++)vm.update(1/30,{speed:0,draw:1,loaded:true,grounded:true,yaw:0,pitch:0,vy:0,...state});
 const inverse=m.root.parent.matrix.clone().invert();
 const points=bones.map(b=>V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inverse));
 points.push(V(0,-FINGERS[0].l[2],0).applyMatrix4(bones[index].matrixWorld).applyMatrix4(inverse));
 assert.ok(points.every(p=>Number.isFinite(p.lengthSq())),'non-finite arm transform');
 return points
}
function checkAnchor(m,t){
 assert.ok(t.p.length===3&&t.r.length===3&&[...t.p,...t.r].every(Number.isFinite));
 assert.ok(t.radius>.005&&t.radius<.06);
 // The support hand cups the other hand on a pistol, not a separate fore-end.
 if(t.pose==='cup'){
  assert.ok(V(...t.p).distanceTo(V(...m.grip.p))<.06);
  return
 }
 // Probe the real mesh from the side, including the pump and heat guard.
 const gun=m.root.parent;
 gun.updateMatrixWorld(true);
 const axis=V(1,0,0).transformDirection(gun.matrixWorld);
 const from=V(0,t.p[1],t.p[2]).applyMatrix4(gun.matrixWorld).addScaledVector(axis,.12);
 const hits=new THREE.Raycaster(from,axis.negate(),0,.24).intersectObject(m.root);
 assert.ok(hits.length,t.pose+' misses weapon');
 const width=.12-hits[0].distance;
 assert.ok(Math.abs(width-t.radius)<.012,t.pose+' has incompatible grip radius '+width);
 assert.ok(Math.abs(t.p[0])<width,t.pose+' centre outside weapon')
}
test('all held models have a grip check',()=>assert.deepEqual(Object.keys(vm.models).sort(),weapons));
for(const id of weapons)test(id+' grip follows aim, firing and reload',()=>{
 const m=vm.models[id];vm.reset();vm.select(id);
 const idle=frame(m);
 checkAnchor(m,m.grip);checkAnchor(m,m.support);
 // Check the support thumb itself, not just the grip anchor. Across the
 // last joint the bone should be one glove thickness from the near face.
 const thumb=idle[left+5],base=idle[left+4];
 const tip=V(0,-.022,0).applyMatrix4(bones[left+5].matrixWorld).applyMatrix4(m.root.parent.matrix.clone().invert());
 assert.ok(thumb.z<base.z&&tip.z<thumb.z,'thumb folds back on itself');
 if(id==='pistol'||id==='revolver'){
  assert.ok(tip.x<-.018&&tip.y>-.01,'off-hand thumb trapped inside grip');
  assert.ok(idle.at(-1).z>-.04,'index pokes beyond guard')
 }else{
  assert.ok(Math.abs(tip.y-base.y)<.018,'hooked thumb');
  const gun=m.root.parent,axis=V(1,0,0).transformDirection(gun.matrixWorld);
  for(const fraction of [.27,.55,.82]){
   const q=thumb.clone().lerp(tip,fraction);
   const from=V(-.15,q.y,q.z).applyMatrix4(gun.matrixWorld);
   const hit=new THREE.Raycaster(from,axis,0,.15).intersectObject(m.root)[0];
   assert.ok(hit,'no fore-end beside thumb');
   const gap=hit.distance-.15-q.x;
   assert.ok(gap>.002&&gap<.016,'thumb clearance in m '+gap)
  }
 }
 const aimed=frame(m,{aiming:true,speed:3,yaw:.2,pitch:-.1});
 for(let i=0;i<bones.length;i++)if(i%left>=wrist)
  assert.ok(idle[i].distanceTo(aimed[i])<.001,'bone '+i+' moved while aiming');
 const pull=frame(m,{fire:true});
 assert.ok(pull.at(-1).distanceTo(idle.at(-1))>.003,'trigger finger did not move');
 // Midpoints of the trigger curves in the model files, relative to the
 // receiver origin. Compare the whole distal phalanx to the trigger pad.
 const pad=V(0,id==='crossbow'?-.020:id==='carbine'?-.018:-.008,
  id==='crossbow'?-.010:(id==='pistol'||id==='revolver')?-.009:-.006);
 const nearest=new THREE.Line3(pull[index],pull.at(-1)).closestPointToPoint(pad,true,V());
 assert.ok(nearest.distanceTo(pad)<.019,'firing finger far from trigger '+nearest.toArray());
 const kind=['shotgun','carbine','revolver'].includes(id)?'round':id==='crossbow'?'tac':'empty';
 const reloading=frame(m,{action:{kind,t:.38,dur:1}});
 assert.ok(reloading[left+wrist].distanceTo(idle[left+wrist])>.025,'off hand did not release');
 const returned=frame(m);
 for(const i of [wrist,left+wrist,index,left+index])
  assert.ok(returned[i].distanceTo(idle[i])<.001,'bone '+i+' did not return')
});
test('shotgun support hand tracks the pump through the full stroke',()=>{
 const m=vm.models.shotgun;vm.reset();vm.select('shotgun');
 const idle=frame(m);
 for(const t of [.35,.5,.65,.8]){
  const pump=frame(m,{action:{kind:'cycle',t,dur:1}});
  if(t===.5)assert.ok(m.parts.bolt.position.z>.07);
  for(const i of [wrist,left+wrist,left+index]){
   const delta=pump[i].clone().sub(idle[i]);
   assert.ok(delta.distanceTo(i===wrist?V():m.parts.bolt.position)<.001,'pump drift at '+t)
  }
 }
});

test('coat changes only sleeve fabric on both rigs and restores every colour',()=>{
 const hands=createArms();
 for(const [rig,mesh] of [[hands,hands.mesh],[vm,vm.root.getObjectByName('fpArms').children[0]]]){
  const {color,position,skinIndex,aSurf}=mesh.geometry.attributes;
  const original=color.array.slice(),version=color.version;
  rig.setCoat(false);
  assert.equal(color.version,version);
  rig.setCoat(true);
  const sides=new Set();
  for(let i=0;i<color.count;i++){
   if(color.getX(i)===original[i*3]&&color.getY(i)===original[i*3+1]&&color.getZ(i)===original[i*3+2])continue;
   const bone=skinIndex.getX(i);
   assert.ok(bone%left<wrist&&position.getY(i)>.02,'hand changed');
   assert.equal(aSurf.getY(i),0,'metal changed');
   assert.ok(color.getX(i)>color.getY(i)&&color.getY(i)>color.getZ(i),'expected muted khaki');
   sides.add(Math.floor(bone/left))
  }
  assert.equal(sides.size,2);
  rig.setCoat(true);
  assert.equal(color.version,version+1);
  rig.setCoat(false);
  assert.deepEqual(color.array,original);
  assert.equal(color.version,version+2)
 }
});

test('pistol web clears the hammer and slide sweep even when the support hand leaves',()=>{
 const player={},rig=build(player),m=rig.models.pistol,skin=rig.root.getObjectByName('fpArms').children[0];
 const {position,skinIndex}=skin.geometry.attributes,point=V();
 const hammer=new THREE.Box3(V(-.0045,.016,.052),V(.0045,.036,.071));
 const sweep=new THREE.Box3(V(-.012,.019,-.076),V(.012,.043,.075));
 rig.select('pistol');
 for(const one of [false,true]){
  player.oneHand=one;
  for(const fire of [false,true]){
   for(let i=0;i<30;i++)rig.update(1/30,{fire,speed:0,draw:1,loaded:true,grounded:true,yaw:0,pitch:0,vy:0});
   const inverse=m.root.parent.matrix.clone().invert();
   for(let i=0;i<position.count;i++){
    const joint=skinIndex.getX(i);
    if(joint<2||joint>5)continue;
    skin.applyBoneTransform(i,point.fromBufferAttribute(position,i)).applyMatrix4(inverse);
    assert.ok(hammer.distanceToPoint(point)>.002&&sweep.distanceToPoint(point)>.002,'glove clips a moving part')
   }
   point.set(0,-.022,0).applyMatrix4(skin.skeleton.bones[5].matrixWorld).applyMatrix4(inverse);
   assert.ok(point.x<-.019&&point.y<.005&&point.z<.03,'thumb should reach around to the left grip panel')
  }
 }
});
test('pistol extension reaches the retracted slide and the suppressor is centred on the bore',()=>{
 const m=vm.models.pistol,body=m.root.getObjectByName('body'),gun=m.root.parent;
 vm.select('pistol');frame(m,{empty:true});gun.updateMatrixWorld(true);
 const axis=V(0,-1,0).transformDirection(gun.matrixWorld);
 for(const [z,radius] of [[-.057,.0075],[-.091,.0075],[-.21,.0155]]){
  const from=V(0,m.muzzle[1]+.1,z).applyMatrix4(gun.matrixWorld);
  const hit=new THREE.Raycaster(from,axis,0,.1).intersectObject(body)[0];
  assert.ok(hit&&Math.abs(.1-hit.distance-radius)<.0004,'missing or off-centre tube at '+z)
 }
});

// Distal pad centres at contact, in the moving object's own frame.
test('thumb and index oppose one another on the object being inserted',()=>{
 const holds=[
  ['pistol','tac',.52,'mag',-.088,.053,.018],
  ['carbine','round',.51,'round',.004,-.007,.014],
  ['crossbow','tac',.72,'round',.004,-.007,.014],
  ['revolver','round',.38,'round',-.004,-.003,.014],
  ['shotgun','round',.38,'round',-.006,-.007,.018]
 ];
 for(const [id,kind,t,part,y,z,radius] of holds){
  const m=vm.models[id],piece=m.parts[part];vm.reset();vm.select(id);
  frame(m,{action:{kind,t,dur:1}});piece.updateMatrix();
  const local=piece.matrix.clone().invert().multiply(m.root.parent.matrix.clone().invert());
  for(const [bone,len,side] of [[5,.018,-1],[index,FINGERS[0].l[2]-.004,1]]){
   const pad=V(0,-len,0).applyMatrix4(bones[left+bone].matrixWorld).applyMatrix4(local);
   assert.ok(pad.distanceTo(V(side*radius,y,z))<.006,id+' pad missed '+part+' '+pad.toArray())
  }
 }
});
test('fingertips stay below the string or barrel and curl onto the far cheek',()=>{
 for(const [id,limit] of [['crossbow',.030],['carbine',.042]]){
  const m=vm.models[id];vm.reset();vm.select(id);frame(m);
  const local=m.root.parent.matrix.clone().invert();
  for(let i=0;i<4;i++){
   const pad=V(0,.003-FINGERS[i].l[2],0).applyMatrix4(bones[left+index+i*3].matrixWorld).applyMatrix4(local);
   assert.ok(pad.y<limit&&pad.x>.018&&pad.x<.032,id+' support '+i+' '+pad.toArray())
  }
 }
});

test('only the index enters the carbine and crossbow trigger guards',()=>{
 for(const id of ['carbine','crossbow']){
  const m=vm.models[id];vm.reset();vm.select(id);
  for(const fire of [false,true]){
   const joints=frame(m,{fire}),a=joints[10],b=joints[11];
   assert.ok(a.x>0&&b.x<0);
   const y=THREE.MathUtils.lerp(a.y,b.y,a.x/(a.x-b.x));
   assert.ok(y<-.050,id+' middle finger intrudes into guard '+y)
  }
 }
});
