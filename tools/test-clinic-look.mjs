// Pictures of the West Clinic, its gallery and stairs, and its maps. Staged by teleport, soldiers frozen, except the last part.
// node --no-warnings tools/gpu.mjs tools/test-clinic-look.mjs     pictures: shots/clinic/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'clinic-look',args:['--ww-hidden','--mute-audio']});let failed=false;
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.evaluate(()=>{const g=__game;g.player.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65,1/60);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');g.step(.5,1/30);window.__ai=g.ai.update;g.ai.update=()=>{}});
 fs.mkdirSync('shots/clinic',{recursive:true});
 const nav=await p.evaluate(()=>{const g=__game,s=g.world.uptown.subsurface,V=(x,y,z)=>new g.THREE.Vector3(x,y,z),c=s.clinic,m=s.mouths.find(m=>m.id==='clinic-vera'),r=s.mouths.find(m=>m.id==='relay-rustaveli');
  const len=L=>L?Math.round(L.reduce((d,k,i)=>d+(i?Math.hypot(k.x-L[i-1].x,k.z-L[i-1].z):0),0)):null,out=q=>V(q.pos.x,g.world.groundAt(q.pos.x,q.pos.z-2),q.pos.z-2);
  return {nodes:g.nav.nodes.length,street:len(g.nav.path(out(m),V(c.x,c.y,c.z))),gallery:len(g.nav.path(out(r),V(c.x,c.y,c.z))),records:len(g.nav.path(V(c.x,c.y,c.z),V(c.x+4.5,c.y,c.z-10)))}});console.log('nav',JSON.stringify(nav));
 for(const [name,x,y,z,tx,tz,map] of [['street',-1689,null,-1784,-1689,-1776],['side',-1698,null,-1782,-1690,-1774],['rustaveli-foot',-909,16.55,-790,-920,-787],['bend',-1088,21.1,-1200,-1100,-1213,1],['far',-1470,24,-1610,-1590,-1662],['hall',-1667,26.05,-1739,-1690,-1740,1],['west',-1698,26.05,-1741,-1680,-1741],['wards',-1683,26.05,-1733,-1670,-1732],['ward2',-1690,26.05,-1735,-1698,-1731],['pass',-1678.5,26.05,-1740,-1678.5,-1746],['charge',-1669.5,26.05,-1741,-1669.5,-1746],['records',-1678.5,26.05,-1749.5,-1678.5,-1754],['theatre',-1672,26.05,-1749,-1666,-1753]]){
  const r=await p.evaluate(([x,y,z,tx,tz])=>{const g=__game,P=g.player,s=g.world.uptown.subsurface;y??=g.world.groundAt(x,z)+.05;
   for(const l of s.legs){const k=(x-l.x)*l.dx+(z-l.z)*l.dz;if(k>=0&&k<=l.n&&Math.abs((x-l.x)*l.dz-(z-l.z)*l.dx)<8&&s.covers(l.x+l.dx*k,l.y+(l.end-l.y)*k/l.n+.3,l.z+l.dz*k)&&!s.clinic.inside(x,z)&&y!==null&&y<g.world.groundAt(x,z)-2){x=l.x+l.dx*k;z=l.z+l.dz*k;y=l.y+(l.end-l.y)*k/l.n+.05;break}}
   P.teleport(new g.THREE.Vector3(x,y,z));P.yaw=Math.atan2(-(tx-x),-(tz-z));P.pitch=-.03;g.step(1.2,1/30);g.story.hush();return {at:P.pos.toArray().map(v=>+v.toFixed(1)),below:s.covers(P.pos.x,P.pos.y,P.pos.z),calls:g.renderer.info.render.calls,plate:document.querySelector('.zone-readout')?.innerText.replace(/\n/g,' | ')}},[x,y,z,tx,tz]);
  await p.screenshot({path:`shots/clinic/${name}.png`});console.log(name,JSON.stringify(r));
  if(map){await p.evaluate(()=>{__game.input.tap('map');__game.step(.4,1/30)});await p.screenshot({path:`shots/clinic/${name}-map.png`});await p.evaluate(()=>{__game.input.tap('map');__game.step(.3,1/30)})}
 }
 // as a player comes: along the gallery, then a shot in the hall. Who is there, and who on the street above minds it?
 if(!process.argv.includes('--pictures')){
  const come=await p.evaluate(()=>{const g=__game,P=g.player,s=g.world.uptown.subsurface,c=s.clinic,V=(x,y,z)=>new g.THREE.Vector3(x,y,z);g.ai.update=__ai;P.godMode=true;const real=g.render;g.render=()=>{};
   const men=()=>g.ai.enemies.filter(e=>e.clinicGuard).map(e=>[e.id,e.type,e.state,+(e.pos.y-c.y).toFixed(2),Math.round(e.pos.distanceTo(P.pos))]),above=()=>g.ai.enemies.filter(e=>e.outpostGuard&&Math.hypot(e.pos.x-c.x,e.pos.z-c.z)<90).map(e=>[e.id,e.state]);
   const out=[];const last=s.legs.filter(l=>[[l.x,l.z],[l.x+l.dx*l.n,l.z+l.dz*l.n]].some(([x,z])=>Math.hypot(x-c.x-18,z-c.z)<6))[0];
   P.teleport(V(-1300,s.legs[0].y,-1500));g.step(3,1/30);
   for(const k of [0,.5,.85]){const flip=Math.hypot(last.x-c.x,last.z-c.z)<Math.hypot(last.x+last.dx*last.n-c.x,last.z+last.dz*last.n-c.z),t=last.n*(flip?1-k:k);P.teleport(V(last.x+last.dx*t,last.y+(last.end-last.y)*t/last.n+.05,last.z+last.dz*t));g.step(2,1/30);out.push([P.pos.toArray().map(Math.round),men()])}
   const seed=men(),before=above();const at=V(c.x+4,c.y+1.5,c.z);g.bus.emit('shot',{by:'player',pos:at,dir:V(0,0,-1),loudness:50,suppressed:false});g.step(4,1/30);
   out.push(['after a shot',men(),'above',before,above()]);g.render=real;return out});
  for(const q of come)console.log(JSON.stringify(q))
 }
 // the men at work for half a minute, seen from the west end
 const men=await p.evaluate(()=>{const g=__game,s=g.world.uptown.subsurface.clinic;g.ai.update=__ai;g.player.teleport(new g.THREE.Vector3(s.x-16,s.y+.05,s.z+10));const real=g.render;g.render=()=>{};const a=[],get=()=>g.ai.enemies.filter(e=>e.clinicGuard);g.step(1,1/30);const from=get().map(e=>e.pos.clone());let far=from.map(()=>0);for(let i=0;i<60;i++){g.step(.5,1/30);get().forEach((e,k)=>{if(from[k])far[k]=Math.max(far[k],e.pos.distanceTo(from[k]))})}g.render=real;return get().map((e,k)=>[e.type,e.state,+(e.pos.y-s.y).toFixed(2),+(far[k]||0).toFixed(1)])});console.log('men',JSON.stringify(men));
 assert.deepEqual(await p.evaluate(()=>__game.errors),[])
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
