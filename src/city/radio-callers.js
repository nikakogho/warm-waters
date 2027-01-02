// Visual & audio telegraphing for active reinforcement radio callers across forts, prisons & bases.
// When any sentry or officer begins a 3.5 s reinforcement call:
//   - A pulsing amber radio beacon + expanding signal ring floats above their head.
//   - Their actor gets an amber silhouette highlight + raised alert/radio pose so you can
//     immediately spot and snipe/disarm/blast the caller before reinforcements dispatch.
//   - Stopping the caller before the channel closes confirms the interruption cleanly.
import * as THREE from 'three';

const MAX_BEACONS=3,AMBER=0xffb830,PULSE_HZ=6,SQUELCH_EVERY=1.1;

function makeBeacon(){
 const grp=new THREE.Group();
 grp.name='radio-caller-beacon';
 const core=new THREE.Mesh(
  new THREE.OctahedronGeometry(.14,0),
  new THREE.MeshBasicMaterial({color:0xffcf4a,toneMapped:false})
 );
 const ring=new THREE.Mesh(
  new THREE.RingGeometry(.18,.26,18),
  new THREE.MeshBasicMaterial({color:0xff9820,side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false,toneMapped:false})
 );
 ring.rotation.x=-Math.PI/2;
 grp.add(core,ring);
 grp.visible=false;
 return {grp,core,ring}
}

export function installRadioCallers(g){
 const {bus,scene,ai}=g;
 const callers=new Map(); // enemyId -> {enemy,age,left,squelchT,label,wasTagged}
 const pool=[];
 if(scene){
  for(let i=0;i<MAX_BEACONS;i++){
   const b=makeBeacon();
   scene.add(b.grp);
   pool.push(b)
  }
 }

 const findEnemy=id=>ai?.enemies?.find?.(e=>e.id===id)||null;

 function clearVisual(entry){
  const e=entry?.enemy;
  if(e?.actor?.highlight&&!e.tagged)e.actor.highlight(false);
  else if(e?.actor?.highlight&&e.tagged)e.actor.highlight(true)
 }

 function start({enemyId,enemy,label='',duration=3.5}={}){
  const e=enemy||findEnemy(enemyId);
  if(!e||!e.alive)return false;
  const prev=callers.get(e.id);
  if(prev)clearVisual(prev);
  callers.set(e.id,{enemy:e,age:0,left:duration,squelchT:0,label,wasTagged:!!e.tagged});
  e.actor?.highlight?.(AMBER);
  e.actor?.play?.('alert');
  g.audio?.playAt?.('radio_off',e.eye||e.pos,{volume:.85,pitch:1.15});
  return true
 }

 function stop(enemyId,reason='end'){
  const entry=callers.get(enemyId);
  if(!entry)return false;
  callers.delete(enemyId);
  clearVisual(entry);
  if(reason==='interrupted'){
   g.audio?.playAt?.('radio_off',entry.enemy?.pos||g.player?.pos,{volume:.75,pitch:.75});
   g.ui?.toast?.('Radio call interrupted · Reinforcements prevented','good')
  }
  return true
 }

 bus?.on?.('city:radioStart',ev=>start(ev));
 bus?.on?.('city:radioCancel',ev=>stop(ev?.enemyId,ev?.reason||'muted'));
 bus?.on?.('city:radioEnd',ev=>stop(ev?.enemyId,'end'));
 bus?.on?.('reset',()=>{
  for(const entry of callers.values())clearVisual(entry);
  callers.clear();
  for(const b of pool)b.grp.visible=false
 });

 function update(dt){
  if(!(dt>0))return;
  let idx=0;
  for(const [id,entry] of callers){
   const e=entry.enemy;
   entry.age+=dt;
   entry.left-=dt;
   if(!e?.alive||e.yielded||e.held||e.disarmed||entry.left<=-.4){
    callers.delete(id);
    clearVisual(entry);
    continue
   }
   entry.squelchT-=dt;
   if(entry.squelchT<=0){
    entry.squelchT=SQUELCH_EVERY;
    g.audio?.playAt?.('vox_mumble',e.eye||e.pos,{volume:.72,pitch:1.05})
   }
   if(idx<pool.length){
    const b=pool[idx++],pos=e.eye||e.pos;
    b.grp.visible=true;
    b.grp.position.set(pos.x,pos.y+.52+Math.sin(entry.age*PULSE_HZ)*.06,pos.z);
    b.core.rotation.y=entry.age*4.2;
    const wave=(entry.age*1.8)%1;
    b.ring.scale.setScalar(.8+wave*2.2);
    b.ring.material.opacity=(1-wave)*.88
   }
  }
  for(let i=idx;i<pool.length;i++)pool[i].grp.visible=false
 }

 return {
  get active(){return [...callers.keys()]},
  start,
  stop,
  update
 }
}
