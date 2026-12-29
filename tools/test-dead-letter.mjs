// Stage the approach and an existing smoke-bolt cloud. Walk every metre from
// the post, use normal hold inputs, and leave the street AI running.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'letter',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/milestones',{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('pic',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(90).toString('base64')
  });
  writeFileSync('shots/milestones/letter-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(async()=>{
  const g=window.__game,p=g.player,c=g.city,j=c.deadLetter,i=g.input,log=[];
  const {along}=await import('/src/city/survey-sites.js');
  const draw=g.render;
  const point=(x,z)=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z);
  const road=(s,d)=>point(...along(g.world.uptown.roads[0],s,d));
  const wait=t=>g.step(t,1/30);
  const face=q=>{p.yaw=Math.atan2(p.pos.x-q.x,p.pos.z-q.z);p.pitch=-.17};
  async function shot(name){
   for(let k=0;k<5;k++)draw(1/30);
   await new Promise(r=>setTimeout(r,220));await window.pic(name);
   log.push({name,at:p.pos.toArray(),stage:j.snapshot(),hint:p.promptText,hp:p.health})
  }
  wait(.35);g.render=()=>{};
  for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  wait(6);
  if(!g.weapons.holstered)i.tap('holster');
  wait(.65);if(!g.weapons.holstered)throw Error('Holster before approaching Parliament');
  g.settings.guide=false;
  const desk=road(1083,13.4);
  p.teleport(road(1084,-10),0);wait(.5);
  face(desk);p.pitch=Math.atan2(desk.y+1.27-p.eye().y,Math.hypot(desk.x-p.pos.x,desk.z-p.pos.z));
  i.tap('binoculars');wait(.65);await shot('optics');
  const reading=document.querySelector('.convoy-readout')?.textContent;
  if(!reading?.startsWith('Search order'))throw Error('Missing intelligence: '+reading);
  i.tap('binoculars');wait(.4);
  p.teleport(road(1083,11.82),0);face(road(1083,13.4));wait(1.1);
  await shot('slip');
  c.steam.screen(p.pos);wait(.65);
  i.set('interact',true);wait(1.5);i.clear();wait(.4);
  if(!j.active)return {log,errors:g.errors};
  const door=j.target(),entry=point(door.x+.97,door.z-.49);
  const snapshot=j.snapshot();j.restore(snapshot);
  for(const q of [road(1060,9),road(1030,9),road(1010,6),road(987,-6),road(968,-12),entry]){
   i.set('forward',true);
   for(let k=0;k<170&&p.alive&&Math.hypot(p.pos.x-q.x,p.pos.z-q.z)>.46;k++){
    face(q);wait(.1)
   }
   i.clear();wait(.2);
   if(p.pos.distanceTo(q)>2)break
  }
  face(point(door.x-.89,door.z+.46));wait(.48);await shot('door');
  i.set('interact',true);wait(1.35);i.clear();wait(.3);await shot('knock');
  return {log,paid:c.progression.claimed('dead-letter'),errors:g.errors}
 });
 console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.equal(r.paid,true);assert.equal(r.log.at(-1).stage.reported,false)
}finally{await close()}
