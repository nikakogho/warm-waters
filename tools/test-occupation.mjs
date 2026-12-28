// Directed free roam trial. Stages the earlier mission, attacker and escape.
// Real AK input, alert and search AI. Keep the player alive for measurement.
import {open} from './lib/open.mjs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1',tag:'heat',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const attack=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,W=g.weapons,draw=g.render;
  const {controls}=await import('/src/player/tests/ghost.js'),{look,wait}=controls(g,1/60);
  const a=g.city.life.traffic[0],desk=g.city.occupation;
  try{
   // Render the weapon warmup before headless simulation.
   g.step(1/120,1/60);g.step(1/120,1/60);
   g.render=()=>{};P.godMode=true;wait(.25);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   P.teleport(new g.THREE.Vector3(-301,10.1,-390));W.select('ak');wait(.95);
   let shots=0,hits=0;
   g.bus.on("shot",({by})=>{if(by==="player")shots++});
   g.bus.on("city:convoyHit",()=>hits++);
   for(let i=0;i<960&&!a.wreck;i++){
    if(i%16===0&&W.current.id!=="ak")W.select("ak");
    const q=a.mesh.position;
    look(q.x,q.z,Math.atan2(q.y+1.4-P.eye().y,Math.hypot(q.x-P.pos.x,q.z-P.pos.z)));
    if(!W.current.mag&&!W.reloading){I.set('fire',false);I.tap('reload')}else I.set('fire',true);
    g.step(1/120,1/60)
   }
   I.clear();wait(.7);
   const pair=g.ai.enemies.filter(e=>e.id.startsWith('watch-'));
   return {heat:desk.heat,wanted:desk.wanted,roaming:g.story.roaming,save:g.city.save(),travel:g.canTravel(),
     shots,hits,gun:W.current.id,apc:a.mesh.position.toArray(),state:g.state,wreck:a.wreck,positions:pair.map(e=>e.pos.toArray()),errors:g.errors}
  }finally{g.render=draw;I.clear();draw(0)}
 });
 console.log('Attack',attack);
 await p.screenshot({path:join(tmpdir(),'ww-occupation.jpg')});
 const quiet=await p.evaluate(()=>{
  const g=window.__game,P=g.player,draw=g.render;
  try{
   g.render=()=>{};P.teleport(new g.THREE.Vector3(-118.7,45.1,21.2));g.step(5);
   const positions=g.ai.enemies.filter(e=>e.id.startsWith('watch-')).map(e=>e.pos.toArray());
   g.step(70);
   return {positions,heat:g.city.occupation.heat,save:g.city.save(),alert:g.ai.alert,errors:g.errors}
  }finally{g.render=draw}
 });
 console.log('Quiet',quiet);
 assert.ok(attack.roaming&&attack.wreck&&attack.wanted&&attack.heat>=3);
 assert.ok(!attack.save&&!attack.travel&&attack.positions.length>=2);
 assert.equal(quiet.heat,0);assert.ok(quiet.save);assert.deepEqual(quiet.errors,[]);
 assert.ok(quiet.positions.some((q,i)=>Math.hypot(...q.map((v,j)=>v-attack.positions[i][j]))>1))
}finally{await close()}
