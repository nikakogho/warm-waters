// Vera Park's bunker: its two alarms are lit, can be cut with the key and shot; a guard who rings one brings help in below ground.
// node tools/gpu.mjs tools/test-bunker-alarms.mjs
import {open} from './lib/open.mjs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?legacy=1&mission=vera&auto=1&hold=1',tag:'bunker-alarms',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const r=await p.evaluate(()=>{const g=__game,P=g.player,W=g.world,ai=g.ai,V=g.THREE.Vector3,info={},step=s=>{for(let t=0;t<s;t+=1/60)g.step(1/60,1/60)};
 const begin=()=>{g.startMission('rebel',{skipIntro:true,mission:'vera'});P.godMode=true;step(.3)},by=id=>W.markers.alarms.find(a=>a.id===id);
 const led=pos=>{let v=null;g.scene.traverse(o=>{if(o.name==='alarm'&&o.position.distanceTo(pos)<.1)o.traverse(q=>{if(q.name==='alarm-led')v=q.visible})});return v};
 begin();W.update(.016,.016);info.cover=W.markers.cover.length;info.lit=['alarmDuty','alarmControl'].map(id=>led(by(id).pos));
 // cut with the key
 const update=ai.update;ai.update=()=>{};
 for(const id of ['alarmDuty','alarmControl']){const a=by(id);let done=null;
  for(const [x,z] of [[0,.9],[0,-.9],[.9,0],[-.9,0],[.7,.7],[-.7,-.7],[.7,-.7],[-.7,.7]]){
   P.teleport(new V(a.pos.x+x,a.pos.y+.05,a.pos.z+z));step(.2);if(!g.physics.lineOfSight(P.eye(),a.pos.clone().setY(a.pos.y+1.35)))continue;
   const e=P.eye();P.yaw=Math.atan2(-(a.pos.x-e.x),-(a.pos.z-e.z));P.pitch=-.2;step(.2);g.input.set('interact',true);step(2.2);g.input.clear();step(.1);if(ai.alarmDisabled(id)){done=[x,z,led(a.pos)];break}}
  info[id]=done}
 ai.update=update;
 // rung from below
 begin();const A=ai.debug,a=by('alarmControl'),ids=new Set(ai.enemies.map(e=>e.id)),events=[];
 g.bus.on('alarm:triggered',e=>events.push(e.id));
 P.teleport(new V(-19,.05,53));const guard=ai.enemies.filter(e=>e.alive&&e.pos.y<5).sort((q,w)=>q.pos.distanceTo(a.pos)-w.pos.distanceTo(a.pos))[0];
 info.guard=[guard.id,+guard.pos.distanceTo(a.pos).toFixed(1),!!ai.debug.liveAlarm(guard),ai.debug.liveAlarm(guard)?.al.id];
 info.raise=Object.keys(A).filter(k=>/raise|alarm/i.test(k));
 for(let t=0;t<90&&ai.enemies.every(e=>ids.has(e.id));t+=.5)step(.5);
 info.rang=events;info.arrived=ai.enemies.filter(e=>!ids.has(e.id)).map(e=>e.pos.toArray().map(v=>+v.toFixed(1)));info.pending=A.pending.length;
 return {info,e:g.errors}});
console.log(JSON.stringify(r));const {info}=r;
assert.equal(r.e.length,0);assert.deepEqual(info.lit,[true,true]);for(const k of ['alarmDuty','alarmControl'])assert.equal(info[k]?.[2],false,k);
assert.equal(info.guard[2],true);assert.ok(info.rang.length,'nobody rang');assert.ok(info.arrived.length,'nobody came')}
catch(e){console.log('FAILED',String(e.message||e).slice(0,1200));process.exitCode=1}finally{await close()}
