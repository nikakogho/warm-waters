import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'errands',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message.slice(-600)));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:75000});
 const {jpg,...info}=await p.evaluate(()=>{
  const g=window.__game,c=g.city,P=g.player;
  if(g.errors.length)throw Error(JSON.stringify(g.errors));
  const teleport=(x,z,yaw=0)=>P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.09,z),yaw);
  g.step(.4);const render=g.render;g.render=()=>{};g.ai.update=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.5);g.weapons.holstered=true;
  c.weather.restore({time:12.5});
  const walks=c.life.walkers,food=walks.filter(w=>w.shop?.food),debug=[];
  const counts={links:walks.filter(w=>w.legs).length,stops:walks.filter(w=>w.shop).length,
   meals:food.length,shops:g.world.uptown.frontage.shops?.length};
  for(const w of food){
   teleport(-115,20);g.step(.4);
   w.phase=w.shop.d-.9;w.chatIn=12;w.wait=0;
   if(w.legs){
    const leg=w.shop.d<=w.legs[0].end?w.legs[0]:w.legs[2];
    w.x=leg.x;w.z=leg.z;w.dx=leg.dx;w.dz=leg.dz
   }
   const x=w.x+w.dx*w.shop.d,z=w.z+w.dz*w.shop.d;
   const rx=w.shop.nx*2.6+w.dx*3.4,rz=w.shop.nz*2.6+w.dz*3.4;
   teleport(x+rx,z+rz,Math.atan2(rx,rz));P.pitch=-.11;
   c.occupation.restore(null);g.ai.alert='calm';g.step(1.4);
   const a=w.actors[0];debug.push([w.seed,w.pose,w.fear,w.browsing]);
   if(!a?.root.visible||!w.browsing)continue;
   g.step(3.6);
   if(!a.rig.shopping)continue;
   g.cine.post.cut=true;
   for(let i=0;i<4;i++)render(1/60);
   const jpg=g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];
   return {counts,seed:w.seed,jpg,trade:w.shop.trade,errors:g.errors}
  }
  return {debug,counts,errors:g.errors}
 });
 console.log(info);
 if(jpg){fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/errands.jpg',Buffer.from(jpg,'base64'))}
 assert.deepEqual(info.errors,[]);assert.ok(jpg)
}finally{await close()}
