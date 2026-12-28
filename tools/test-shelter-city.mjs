// Stage campaign receipts and room approaches. Walk through the gate and use normal E interactions.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'shelter-city',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const result=await p.evaluate(async()=>{
 const g=window.__game;
 if(g.errors.length)return {errors:g.errors};
 const P=g.player,I=g.input,ch=g.city.chapters;
 const {underground:at}=await import('/src/city/shelter-geometry.js');
 const {landing}=await import('/src/city/doorsteps.js');
 const render=g.render;g.step(.35);g.render=()=>{};
 for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
 if(!g.weapons.holstered)I.tap('holster');g.step(.6);
 ch.restore({done:['winter','cups']});
 const gate=landing(g.world.uptown,'vera'),[x,z]=gate.at(0,2.5);
 P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),gate.yaw);P.pitch=.01;g.step(.55);
 I.set('forward',true);g.step(1.5,1/60);I.clear();g.step(.55);
 const a=ch.shelter; if(!a?.inside)return {failed:'gate',s:ch.snapshot(),errors:g.errors,at:P.pos.toArray()};
 const guards=g.ai.enemies.filter(e=>e.shelterGuard);
 const actors=guards.filter(e=>e.pos.y<0).length;
 const positions=guards.map(e=>[e.id,e.pos.y]);
 const update=g.ai.update;g.ai.update=()=>{};g.ui.note=()=>{};
 // Let the real broadcast decode, then use its silent simulation clock.
 let duration=0;
 g.bus.on('broadcast:start',e=>duration=e.duration);
 await g.audio.mixer?.ac?.suspend();
 const shots=[];function shot(){render(.03);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1])};shot();
 const power=[];
 const sw=g.world.uptown.shelter.data.hot.switch;
 P.teleport(sw.clone().add(new g.THREE.Vector3(1.3,-1.3,0)),Math.PI/2);P.pitch=-.2;g.step(.6);
 for(let k=0;k<2;k++){
  I.set('interact',true);g.step(.9);I.clear();g.step(.35);
  power.push([P.promptText,a.snapshot().off,guards.filter(e=>e.torch).length])
 }
 const rows=[];for(const [x,z,a,b] of [[-5.4,19.9,-5.4,18.8],[-52.7,53.5,-52.1,54.4],[-19.7,61.3,-19.3,60.5],[-19.2,57.3,-18,57.3]]){
 P.teleport(at(a,b,.05),Math.atan2(a-x,b-z));P.pitch=-.12;g.step(.6);shot();const msg=P.promptText;I.set('interact',true);g.step(1.7);I.clear();g.step(.3);rows.push([msg,P.pos.toArray(),ch.shelter.snapshot().bits,a,b])}
 for(let n=0;n<100&&!duration;n++)await new Promise(resolve=>setTimeout(resolve,100));
 if(duration){
  a.update(duration+.1);
  a.update(6.1)
 }
 const saved=ch.snapshot();ch.restore(saved);
 const bits=ch.shelter.snapshot().bits;
 P.teleport(at(2.2,19.2,.06),Math.PI/2);g.step(.3);I.set('interact',true);g.step(1.1);I.clear();g.step(.35);
 const out=P.pos.toArray(),done=ch.snapshot().done;
 // Restore the earlier operation and stand in full view of the duty guard.
 ch.restore(saved);g.ai.update=update;
 P.teleport(at(-11.5,17,.06),0);g.step(2.4);
 const duty=g.ai.enemies.find(e=>e.id==='shelter-duty');
 const contact={state:duty?.state,seen:duty?.sees,awareness:duty?.awareness};
 return {actors,positions,power,duration,bits,shots,rows,out,done,contact,errors:g.errors}
 });
 const {shots,...info}=result;
 console.log(JSON.stringify(info));
 shots?.forEach((s,i)=>writeFileSync('shots/milestones/vera-city-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(result.errors,[]);
 assert.equal(result.actors,11);
 assert.ok(result.duration>0);
 assert.equal(result.bits,15);
 assert.deepEqual(result.power.map(p=>p.slice(1)),[[true,11],[false,0]]);
 assert.deepEqual(result.rows.map(r=>r[2]),[1,3,7,7]);
 assert.ok(result.done.includes('vera'));
 assert.ok(result.out[1]>=0);
 // At this range the drawn weapon can also produce a surrender, which clears awareness.
 assert.ok(result.contact.awareness>0||['combat','surrender'].includes(result.contact.state))
}finally{await close()}
