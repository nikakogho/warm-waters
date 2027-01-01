// Two men of a real beat go up a public stairwell, look over the roof and come back, in the running game.
// node --no-warnings tools/gpu.mjs tools/test-roof-check.mjs [building seed]     pictures: shots/roof-check/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const seed=+(process.argv[2]||39374),stand={39374:[-1285,-1425,-1296,-1407],55805:[-866,-524,-853,-508],62617:[-1410,-1423,-1421,-1405]}[seed];
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'roof-check',args:['--ww-hidden','--mute-audio']});let failed=false;
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.evaluate(([x,z,tx,tz])=>{const g=__game,P=g.player,V=(a,b)=>new g.THREE.Vector3(a,g.world.groundAt(a,b)+.05,b);P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65,1/60);g.story.hush();g.city.weather.advance((12-g.city.weather.hour+24)%24);if(!g.weapons.holstered)g.input.tap('holster');g.step(.5,1/30);
  window.__draw=g.render;window.__run=t=>{g.render=()=>{};g.step(t,1/30);g.render=__draw};P.teleport(V(x,z));P.yaw=Math.atan2(-(tx-x),-(tz-z));__run(1)},stand);
 let sent=null;for(let i=0;i<60&&!sent;i++)sent=await p.evaluate(s=>{const g=__game;if(g.city.roofCheck.send(s,true))return true;for(let k=0;k<6;k++){g.player.yaw+=1.1;__run(.6)}return null},seed);
 console.log('sent',sent);assert.ok(sent,'no calm pair near the door');fs.mkdirSync('shots/roof-check',{recursive:true});
 let last='',n=0,done=false;const seen=[];
 for(let t=0;t<900&&!done;t+=2){
  const r=await p.evaluate(()=>{const g=__game,c=g.city.roofCheck;__run(2);const a=c.active;if(!a||!a.men.length)return null;const men=a.men.map(m=>m.e);return {stage:a.men.map(m=>m.leg).join('+'),men:men.map(e=>[e.id,e.state,...e.pos.toArray().map(v=>+v.toFixed(1))])}});
  if(!r){done=true;break}const key=r.stage+'';
  if(key!==last||t%40===0){last=key;seen.push(key);console.log(t,JSON.stringify(r));
   const name=`${String(n++).padStart(2,'0')}-${key}`;
   await p.evaluate(m=>{const g=__game,P=g.player;if(m){const e=P.eye();P.yaw=Math.atan2(-(m[2]-e.x),-(m[4]-e.z));P.pitch=Math.atan2(m[3]+1.2-e.y,Math.hypot(m[2]-e.x,m[4]-e.z))}for(let i=0;i<4;i++)g.step(1/30,1/30)},r.men[0]);await p.screenshot({path:`shots/roof-check/${name}.png`});
   if(r.men[0])await p.evaluate(m=>{const g=__game,c=g.camera,real=g.render,s=g.renderer;window.__close=null;g.world.update?.(.016,.016);c.position.set(m[2]+3.2,m[3]+1.9,m[4]+3.2);c.lookAt(m[2],m[3]+1,m[4]);c.updateMatrixWorld(true);__draw(1/60);const k=document.createElement('canvas');k.width=960;k.height=540;k.getContext('2d').drawImage(s.domElement,0,0,960,540);window.__close=k.toDataURL('image/jpeg',.88).split(',')[1]},r.men[0]).then(()=>p.evaluate(()=>window.__close)).then(b=>fs.writeFileSync(`shots/roof-check/${name}-close.jpg`,Buffer.from(b,'base64')))}
 }
 console.log('stages',seen.join(' '),'finished',done);assert.ok(done,'never came back');assert.deepEqual(await p.evaluate(()=>__game.errors),[])
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
