// The Stairs in the city: by day nobody speaks of stars, and the alarm that rang is still red, with its place kept, after a reload.
// node tools/gpu.mjs tools/test-stairs-faults.mjs      Picture: shots/district-play/bell-after-reload.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'stairs-faults',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:120000});
const bells=()=>p.evaluate(()=>{const g=__game;if(g.state!=='playing')g.setState('playing');g.step(.5);return {bells:[...document.querySelectorAll('.alarm')].map(e=>e.className),rang:g.ai.alarmRang,raised:g.ai.alarmRaised,at:g.ai.debug.raisedAt?.toArray().map(Math.round)??null,mission:g.mission.id,errors:g.errors}});
try{
 await ready();
 const said=await p.evaluate(()=>{const g=__game,W=g.city.weather,own=Object.getOwnPropertyDescriptor(W,'daylight'),out={};const hear=day=>{g.startMission('rebel',{skipIntro:true});g.player.godMode=true;g.step(.3);Object.defineProperty(W,'daylight',{configurable:true,get:()=>day});const L=[],off=g.bus.on('dialogue',d=>L.push(d.text));g.bus.emit('power:cut',{});g.step(4);off?.();return L};
  try{out.day=hear(1);out.night=hear(0)}finally{Object.defineProperty(W,'daylight',own)}out.restored=Number.isFinite(W.daylight)&&Object.getOwnPropertyDescriptor(W,'daylight').get===own.get;return out});
 console.log(JSON.stringify(said));assert.ok(said.restored);assert.ok(said.day.some(t=>/transformer/.test(t))&&!said.day.some(t=>/Stars/.test(t)));assert.ok(said.night.some(t=>/Stars/.test(t)));
 const box=await p.evaluate(()=>{const g=__game;g.startMission('rebel',{skipIntro:true});g.player.godMode=true;g.step(.5);const a=g.world.markers.alarms[1];g.ai.debug.raise(a,g.ai.enemies[0]);g.step(.2);return a.id});
 const before=await bells();console.log('before',JSON.stringify(before));assert.equal(before.rang,box);
 const saved=await p.evaluate(()=>{const s=__game.story.checkpoint.save('test');__game.city.reloading=true;return s&&{rang:s.rang,raised:s.raised}});console.log('saved',JSON.stringify(saved));assert.deepEqual(saved,{rang:box,raised:true});
 await p.reload();await ready();
 const after=await p.evaluate(()=>{const g=__game,s=g.story.checkpoint.read('stairs');return g.ai.alarmRang?'loaded by itself':'resume '+g.story.checkpoint.resume(s)});console.log(after);
 const b=await bells();console.log('after',JSON.stringify(b));assert.equal(b.rang,box);assert.deepEqual(b.at,before.at);assert.deepEqual(b.bells,before.bells);assert.equal(b.bells.filter(c=>/ring/.test(c)).length,1);assert.deepEqual(b.errors,[]);
 const j=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(88).toString('base64'));fs.mkdirSync('shots/district-play',{recursive:true});fs.writeFileSync('shots/district-play/bell-after-reload.jpg',Buffer.from(j,'base64'));
 const none=await p.evaluate(()=>{const g=__game;g.startMission('rebel',{skipIntro:true});g.step(.5);return [g.ai.alarmRang,document.querySelectorAll('.alarm.ring').length]});assert.deepEqual(none,[null,0]);
 console.log('STAIRS FAULTS OK')
}finally{await close()}
