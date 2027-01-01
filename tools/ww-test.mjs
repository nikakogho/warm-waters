// Offline command checks. No browser, sockets or game profile required.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {compare} from './ww-qa.mjs';
import {inGame} from './ww-game.mjs';
import {Vector3} from 'three';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';

function fixture(){
 const held=new Set();
 const g={mission:{id:'fake'},state:'playing',story:{phase:'intro'},time:0,errors:[],
  input:{set(k,v){if(v)held.add(k);else held.delete(k)}},step(s,h=s){g.time+=h},
  difficulty:{detection:1},player:{pos:new Vector3(),yaw:0,teleport(p){this.pos.copy(p)},eye(){return this.pos.clone()}},
  THREE:{Vector3},world:{markers:{flag:{pos:new Vector3(1,2,3)},playerSpawn:{pos:new Vector3()}}},
  nav:{nearest:p=>p},ai:{enemies:[{id:'a',pos:new Vector3(1,0,0),lastSighting:{at:2}},{id:'b',pos:new Vector3(),lastSighting:{at:3}}]}};
 return {g,held,call:(cmd,...args)=>inGame(g,cmd,args)}
}
test('resolves targets and reports nearest enemy and latest sighting',async()=>{
 const {call}=fixture();
 assert.equal((await call('inspect','enemies'))[0].id,'b');
 assert.equal((await call('explain')).at,3);
 assert.equal((await call('explain','a')).at,2);
 assert.deepEqual((await call('goto','flag')).player.pos,[1,2.06,3]);
 await assert.rejects(call('goto','bogus'));
});
test('steps only once per tick, releases actions on failure',async()=>{
 const {call,g,held}=fixture();
 assert.ok(Math.abs((await call('step','1','forward')).time-1)<1e-8);
 g.step=()=>{throw Error('bad frame')};
 await assert.rejects(call('step','1','forward,sprint'),/bad frame/);
 assert.equal(held.size,0);
 await assert.rejects(call('step','-1'));
});
test('limits live edits to allowed numeric fields',async()=>{
 const {call}=fixture();
 assert.deepEqual(await call('set','player.yaw','1'),{path:'player.yaw',previous:0,next:1});
 for(const key of ['unknown','player.health','difficulty.__proto__','sun.a.b'])await assert.rejects(call('set',key,'5'));
 await assert.rejects(call('set','player.yaw','nan'));
});
test('identical images produce no crops, changed tile is localised',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-diff-'));
 t.after(()=>{for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir)});
 const image=()=>sharp({create:{width:80,height:60,channels:3,background:'#000'}});
 const a=await image().png().toBuffer();
 const b=await image().composite([{input:{create:{width:10,height:10,channels:3,background:'#fff'}},top:10,left:40}]).png().toBuffer();
 const out=path.join(dir,'check.png');
 assert.equal((await compare(a,a,out)).rgbMAE,0);assert.equal(fs.existsSync(out),false);
 const diff=await compare(a,b,out);assert.equal(diff.rgbMAE,255/48);
 assert.deepEqual(diff.changed,[{left:40,top:10,width:10,height:10,delta:255}]);
 assert.equal((await sharp(out).metadata()).width,38)
});

test('city diagnostics expose live vehicle and destination without saving',async()=>{
 const {g,call}=fixture();
 g.world.uptown={locations:{vera:[-300,-523]}};g.world.groundAt=()=>10;
 g.vehicles={cars:[{id:'scout',body:{pos:new Vector3(2,3,4)}}]};
 g.city={jobs:{snapshot:()=>({bits:7})},life:{alerted:true},home:{snapshot:()=>({phase:0})},target:()=>({x:12,z:-14})};
 g.story.checkpoint={quiet:()=>true};
 g.canTravel=()=>!g.city.life.alerted;
 g.streetIndex=()=>[{kind:'Service',label:'Garage',x:5,z:8}];
 const empty={snapshot:()=>({})};
 Object.assign(g.city,{progression:{...empty,cash:100},occupation:{...empty,heat:2},weather:empty,activities:empty,chapters:empty});
 const city=await call('inspect','city');
 assert.equal(city.canSave,false);
 assert.equal(city.wallet.cash,100);
 assert.equal(city.occupation.heat,2);
 assert.equal(city.places[0].label,'Garage');
 assert.deepEqual(await call('inspect','city.vera'),[-300,10,-523]);
 assert.deepEqual(await call('inspect','city.goal'),[12,10,-14]);
 assert.deepEqual(await call('inspect','car.scout'),[2,3,4]);
 const veh=await call('inspect','vehicles');
 assert.equal(veh[0].id,'scout');
});
test('time, hold, view, roam and interactables work cleanly offline',async()=>{
 const {g,call,held}=fixture();
 let hour=6,tapped=[];
 g.city={weather:{get hour(){return hour},daylight:1,advance(d){hour=(hour+d)%24}}};
 g.story.roaming=false;g.story.advance=()=>{g.story.roaming=true};
 g.mission.id='stairs';g.weapons={holstered:false};
 g.input.tap=k=>{tapped.push(k);if(k==='holster')g.weapons.holstered=true};
 g.player._={interact:{extra:[{id:'a',kind:'test',text:'Use',pos:new Vector3(1,0,0),enabled:()=>true}]}};
 const rm=await call('roam','11');
 assert.equal(rm.roaming,true);assert.equal(rm.holstered,true);assert.equal(rm.hour,11);
 assert.deepEqual(tapped,['holster']);
 assert.equal((await call('time','22')).hour,22);
 await assert.rejects(call('time','25'));
 const heldRes=await call('hold','interact','0.25');
 assert.equal(held.size,0);assert.equal(heldRes.mission,'stairs');
 const inter=await call('inspect','interactables');
 assert.equal(inter.count,1);assert.equal(inter.near[0].id,'a');
 await call('view','1,2,3','1,2,0');
 assert.deepEqual(g.player.pos.toArray(),[1,2,3]);
});
