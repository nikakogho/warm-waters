// Camera, recoil and weapon cant cancel in part-local space. Use the real arm
// solver and skinned bones. No map, renderer, user profile or active game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createViewModel} from '../src/weapons/viewmodel.js';
import {ANIM} from '../src/weapons/defs.js';

function fixture(){
 const previous=globalThis.document;
 const paint={save(){},restore(){},translate(){},rotate(){},scale(){},clearRect(){},fillRect(){},fillText(){},
  createRadialGradient(){return {addColorStop(){}}}};
 globalThis.document={createElement:()=>({getContext:()=>paint})};
 try{return createViewModel({THREE,scene:{environment:new THREE.Texture()},camera:new THREE.PerspectiveCamera(),time:1,player:{}})}
 finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
}
const vm=fixture(),skin=vm.root.getObjectByName('fpArms').children[0];
const leftWrist=20,rightWrist=2;
function start(id){vm.reset();vm.select(id);return vm.models[id]}
function pose(model,kind,t,wrist=leftWrist,part=null){
 vm.update(1/60,{speed:0,draw:1,loaded:true,empty:kind!=='tac',grounded:true,yaw:0,pitch:0,vy:0,action:{kind,t,dur:1}});
 const frame=model.root.parent.matrix.clone().invert().multiply(skin.skeleton.bones[wrist].matrixWorld);
 if(part){
  part.updateMatrix();
  frame.premultiply(part.matrix.clone().invert())
 }
 return {position:new THREE.Vector3().setFromMatrixPosition(frame),rotation:new THREE.Quaternion().setFromRotationMatrix(frame).normalize()}
}
function locked(id,kind,times,part,wrist){
 const m=start(id),points=times.map(t=>pose(m,kind,t,wrist,m.parts[part]));
 const drift=Math.max(...points.map(q=>q.position.distanceTo(points[0].position)));
 assert.ok(drift<.001,id+' '+kind+' drifts '+(drift*1000).toFixed(2)+' mm in '+part+' space');
 const rotation=Math.max(...points.map(q=>q.rotation.angleTo(points[0].rotation)));
 assert.ok(rotation<.01,id+' '+kind+' changes wrist angle by '+THREE.MathUtils.radToDeg(rotation).toFixed(2)+' degrees')
}

test('magazine stays in the same hand through the rotating insertion stroke',()=>{
 locked('pistol','empty',[.37,.44,.5],'mag');
 locked('pistol','tac',[.46,.56,.64],'mag');
 for(const id of ['ak','smg']){
  locked(id,'empty',[.12,.16,.21,.39,.44,.51],'mag');
  locked(id,'tac',[.16,.21,.28,.49,.56,.64],'mag')
 }
});

test('support follows the sliding pump and charging handles, right wrist follows the carbine pull',()=>{
 locked('shotgun','cycle',[.25,.33,.5,.63,.76],'bolt');
 locked('ak','empty',[.67,.715,.76],'bolt');
 locked('smg','empty',[.68,.725,.765],'bolt');
 locked('pistol','empty',[.70,.74,.79],'bolt');
 // The knob translates with the shaft after the lever has finished lifting.
 locked('carbine','cycle',[.31,.42,.52,.64,.69],'bolt',rightWrist)
});

test('showing a fresh round cannot teleport the hand reaching for it',()=>{
 for(const [id,kind] of [['launcher','empty'],['launcher','tac'],['crossbow','tac'],['revolver','round']]){
  const m=start(id),t=ANIM[id][kind].round[0][0];
  const before=pose(m,kind,t-.000001);
  assert.equal(m.parts.round.visible,false);
  const after=pose(m,kind,t+.000001);
  assert.equal(m.parts.round.visible,true);
  const jump=before.position.distanceTo(after.position);
  assert.ok(before.rotation.angleTo(after.rotation)<.01,id+' '+kind+' wrist snaps on pickup');
  assert.ok(jump<.001,id+' '+kind+' sudden wrist step '+(jump*1000).toFixed(2)+' mm')
 }
});

test('a repeated round and both ends of a reload meet continuously',()=>{
 for(const id of ['carbine','shotgun','revolver']){
  const m=start(id);
  for(const [from,to] of [['open','round'],['round','round'],['round','close']]){
   const end=pose(m,from,1),startPose=pose(m,to,0);
   assert.ok(end.position.distanceTo(startPose.position)<.001,id+' wrist jumps from '+from+' to '+to);
   assert.ok(end.rotation.angleTo(startPose.rotation)<.01,id+' wrist snaps from '+from+' to '+to)
  }
 }
});

test('round insertion retains the wrist in cartridge space',()=>{
 locked('carbine','round',[.46,.55,.65],'round');
 locked('shotgun','round',[.17,.41,.57],'round');
 locked('crossbow','tac',[.67,.75,.81],'round');
 locked('launcher','empty',[.39,.53,.69],'round');
 locked('revolver','round',[.19,.34,.6],'round')
});

test('the revolver hands the visible cartridge off to its cylinder without a wrist jump',()=>{
 const m=start('revolver');
 const seat=ANIM.revolver.round.round.at(-1)[0];
 const before=pose(m,'round',seat-.000001);
 assert.equal(m.parts.round.visible,true);
 const after=pose(m,'round',seat+.000001);
 assert.equal(m.parts.round.visible,false);
 assert.ok(before.position.distanceTo(after.position)<.001);
 assert.ok(before.rotation.angleTo(after.rotation)<.01)
});
