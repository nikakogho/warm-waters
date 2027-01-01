// Pictures of the Betlemi Pump House: both street doors, the trunk, the room wet and dry, its map. Staged by teleport, soldiers frozen.
// node --no-warnings tools/gpu.mjs tools/test-pump-look.mjs     pictures: shots/pump/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'pump-look',args:['--ww-hidden','--mute-audio']});let failed=false;
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.evaluate(()=>{const g=__game;g.player.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65,1/60);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');g.step(.5,1/30);g.ai.update=()=>{}});
 fs.mkdirSync('shots/pump',{recursive:true});
 console.log('nav',JSON.stringify(await p.evaluate(()=>{const g=__game,s=g.world.uptown.subsurface.pump,V=(x,y,z)=>new g.THREE.Vector3(x,y,z),up=(x,z)=>V(x,g.world.groundAt(x,z),z);
  const len=(a,b)=>{const L=g.nav.path(a,b);return L?Math.round(L.reduce((d,k,i)=>d+(i?Math.hypot(k.x-L[i-1].x,k.z-L[i-1].z):0),0)):null},hall=s.at(0,2.6);
  return {nodes:g.nav.nodes.length,upper:len(up(-561,-250),hall),lermontov:len(up(-747,-327),hall),lower:len(up(-489,-199),hall),office:len(hall,s.at(9,8))}})));
 // name, x, floor (null: street), z, looks at x z, pitch, water level, map too
 const R=(x,z)=>[-500+x,-213+z];
 const views=[['upper-door',-563,null,-243,-561,-252,-.02],['upper-side',-570,null,-248,-559,-254,-.05],['lower-road',-493,null,-209,-489,-198,0],['lower-door',-494.5,null,-199.2,-488,-198.6,-.02],['lower-side',-480,null,-203,-486,-196,-.08],
  ['lower-foot',-489,4.4,-185,-489,-198,.25],['shutter',-489,4.4,-184,-480,-184,0],['junction',-747,7,-341.4,-746,-350,0],['trunk',-735,6.6,-344.2,-660,-345,0],['fork',-609.7,3.5,-275.4,-602,-265,-.03,1,1],
  ['room-west',...R(-15,0).toSpliced(1,0,2.25),...R(0,1)],['wheel',...R(-12.4,3.75).toSpliced(1,0,2.25),...R(-15.5,3.6),-.1],['pipes',...R(-13.5,-9).toSpliced(1,0,2.25),...R(10,-8)],['hall-east',...R(4,2.4).toSpliced(1,0,2.25),...R(15.8,-2.5)],
  ['gauge-wet',...R(12.7,-3).toSpliced(1,0,2.25),...R(15.7,-3)],['gauge-dry',...R(12.7,-3).toSpliced(1,0,2.25),...R(15.7,-3),0,0],['culvert-wet',...R(-10.4,5.95).toSpliced(1,0,2.25),...R(5,5.95),-.22,1],['culvert-dry',...R(-10.4,5.95).toSpliced(1,0,2.25),...R(5,5.95),-.22,0],
  ['culvert-east',...R(8.6,6).toSpliced(1,0,2.25),...R(0,5.95),-.2,1],['office',...R(8,8).toSpliced(1,0,2.25),...R(13.5,10.4),-.12,1,1]];
 for(const [name,x,y,z,tx,tz,pitch=0,level=1,map] of views){
  const r=await p.evaluate(([x,y,z,tx,tz,pitch,level])=>{const g=__game,P=g.player,s=g.world.uptown.subsurface;y??=g.world.groundAt(x,z)+.05;s.pump.level(level);
   P.teleport(new g.THREE.Vector3(x,y,z));P.yaw=Math.atan2(-(tx-x),-(tz-z));P.pitch=pitch;g.step(1.2,1/30);g.story.hush();
   return {at:P.pos.toArray().map(v=>+v.toFixed(1)),below:s.covers(P.pos.x,P.pos.y,P.pos.z),calls:g.renderer.info.render.calls,plate:document.querySelector('.zone-readout')?.innerText.replace(/\n/g,' | ')}},[x,y,z,tx,tz,pitch,level]);
  await p.screenshot({path:`shots/pump/${name}.png`});console.log(name,JSON.stringify(r));
  if(map){await p.evaluate(()=>{__game.input.tap('map');__game.step(.4,1/30)});await p.screenshot({path:`shots/pump/${name}-map.png`});await p.evaluate(()=>{__game.input.tap('map');__game.step(.3,1/30)})}
 }
 // the crouching man's own view, and the tap after the main valve is open
 const more=await p.evaluate(async()=>{const g=__game,P=g.player,s=g.world.uptown.subsurface.pump;s.level(1);P.teleport(s.at(-9.6,5.95,.05));P.yaw=-Math.PI/2;P.pitch=-.05;g.step(.2,1/30);g.input.tap('crouch');g.step(.3,1/30);g.input.set('forward',true);g.step(3,1/30);g.input.clear();g.step(.2,1/30);return [P.pos.toArray(),P.crouched,P.surface]});
 console.log('in the culvert',JSON.stringify(more));await p.screenshot({path:'shots/pump/culvert-inside.png'});
 await p.evaluate(()=>{const g=__game,P=g.player,s=g.world.uptown.subsurface.pump;s.run(true);if(P.crouched)g.input.tap('crouch');P.teleport(new g.THREE.Vector3(-484.6,g.world.groundAt(-484.6,-199)+.05,-199));P.yaw=Math.atan2(.5,-3.2);P.pitch=-.35;g.step(1,1/30)});
 await p.screenshot({path:'shots/pump/tap.png'});
 assert.deepEqual(await p.evaluate(()=>__game.errors.map(String)),[])
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
