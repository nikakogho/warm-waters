// The gallery map in the running game: small and folded-out map at five places below and one above.
// node --no-warnings tools/gpu.mjs tools/test-tunnel-map.mjs     pictures: shots/tunnel-map/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'tunnel-map',args:['--ww-hidden','--mute-audio']});let failed=false;
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.evaluate(()=>{const g=__game;g.player.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65,1/60);g.story.hush();g.ai.update=()=>{}});
 fs.mkdirSync('shots/tunnel-map',{recursive:true});const out=[];
 for(const [name,x,y,z,yaw,below] of [['street',-747,null,-322,0,false],['south',-747,8,-380,0,true],['locks',-744,10.1,-414,-Math.PI/2,true],['split',-723,13.3,-498,Math.PI/2,true],['spur',-821,15.1,-705,0,true],['exchange',-855,15.1,-728,Math.PI/2,true]]){
  const r=await p.evaluate(([x,y,z,yaw])=>{const g=__game,P=g.player,s=g.world.uptown.subsurface;y??=g.world.groundAt(x,z)+.05;
   if(s.covers(x,y+.3,z)){const l=s.legs.find(l=>{const k=(x-l.x)*l.dx+(z-l.z)*l.dz;return k>=0&&k<=l.n&&Math.abs((x-l.x)*l.dz)+Math.abs((z-l.z)*l.dx)<2});if(l)y=l.y+(l.end-l.y)*((x-l.x)*l.dx+(z-l.z)*l.dz)/l.n+.05}
   P.teleport(new g.THREE.Vector3(x,y,z));P.yaw=yaw;P.pitch=0;g.step(1,1/30);g.story.hush();return {y:P.pos.y,below:s.covers(P.pos.x,P.pos.y,P.pos.z),readout:document.querySelector('.zone-readout')?.innerText}},[x,y,z,yaw]);
  assert.equal(r.below,below,name);await p.screenshot({path:`shots/tunnel-map/${name}.png`});
  const big=await p.evaluate(()=>{const g=__game;g.input.tap('map');g.step(.4,1/30);const e=document.querySelector('.bigmap');return {on:e.classList.contains('on'),title:e.querySelector('header b').textContent,below:e.classList.contains('below')}});
  await p.screenshot({path:`shots/tunnel-map/${name}-big.png`});await p.evaluate(()=>{__game.input.tap('map');__game.step(.3,1/30)});
  assert.ok(big.on);assert.equal(big.below,below,name+' big');out.push({name,...r,...big});console.log(JSON.stringify(out.at(-1)))
 }
 assert.deepEqual(await p.evaluate(()=>__game.errors),[])
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
