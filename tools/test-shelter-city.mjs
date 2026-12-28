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
 const actors=g.ai.enemies.filter(e=>e.shelterGuard).length;
 g.ai.update=()=>{};g.ui.note=()=>{};
 const shots=[];function shot(){render(.03);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1])};shot();
 const rows=[];for(const [x,z,a,b] of [[-5.4,19.9,-5.4,18.8],[-52.7,53.5,-52.1,54.4],[-19.7,61.3,-19.3,60.5],[-19.2,57.3,-18,57.3]]){
 P.teleport(at(a,b,.05),Math.atan2(a-x,b-z));P.pitch=-.12;g.step(.6);shot();const msg=P.promptText;I.set('interact',true);g.step(1.7);I.clear();g.step(.3);rows.push([msg,P.pos.toArray(),ch.shelter.snapshot().bits,a,b])}
 const saved=ch.snapshot();ch.restore({...saved,shelter:{...saved.shelter,bits:15}});
 P.teleport(at(2.2,19.2,.06),Math.PI/2);g.step(.3);I.set('interact',true);g.step(1.1);I.clear();g.step(.35);
 return {actors,shots,rows,out:P.pos.toArray(),done:ch.snapshot().done,errors:g.errors}
 });const {shots,...info}=result;console.log(JSON.stringify(info));shots?.forEach((s,i)=>writeFileSync('shots/milestones/vera-city-'+i+'.jpg',Buffer.from(s,'base64')));assert.deepEqual(result.errors,[]);assert.equal(result.actors,11);assert.deepEqual(result.rows.map(r=>r[2]),[1,3,7,7]);assert.ok(result.done.includes('vera'));assert.ok(result.out[1]>=0)
}finally{await close()}
