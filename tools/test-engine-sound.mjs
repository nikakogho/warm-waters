// Real audio in the real city: every kind of vehicle is driven and has its own engine, gears and springs; voices are released again.
// node tools/gpu.mjs tools/test-engine-sound.mjs
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'engine-sound',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.keyboard.press('F8');
 const r=await p.evaluate(`(async()=>{const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={runs:[]};
  g.audio.unlock?.();for(let i=0;i<100&&g.audio.mixer?.ac?.state!=='running';i++)await new Promise(q=>setTimeout(q,100));o.audio=g.audio.mixer?.ac?.state;
  const q=g.render;g.render=()=>{};const step=t=>g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);P.godMode=true;step(.1);for(const e of g.ai.enemies)e.actor.root.visible=false;g.ai.enemies.length=0;
  const l=g.world.uptown.lanes[1].points,[a,b]=[l[1],l[2]],gy=(x,z)=>g.world.groundAt(x,z),horns=[],honks=[];g.bus.on('vehicle:horn',e=>horns.push(e));
  for(const paint of ['sand','sedan','taxi','bus','truck','bike']){if(S.driver.car)S.driver.leave({force:true});const k=S.adopt({id:'run-'+paint,paint,pos:V(a[0],gy(...a)+.1,a[1]),yaw:Math.atan2(a[0]-b[0],a[1]-b[1])});P.teleport(k.body.world(V(-2,0,.6),V()));step(.3);const on=S.driver.enter(k);step(.4);
   const idle=k.voice?.rpm|0;let gear=0,rpm=0,ms=0,bob=0;I.set('forward',true);for(let i=0;i<150;i++){const t=performance.now();g.step(1/60,1/60);ms=Math.max(ms,performance.now()-t);gear=Math.max(gear,k.voice?.gear||0);rpm=Math.max(rpm,k.voice?.rpm||0)}I.set('forward',false);const n=horns.length;I.set('heal',true);step(.4);I.set('heal',false);step(.3);I.set('heal',true);step(.1);const med=P.medkits;I.set('heal',false);step(.4);
   honks.push([horns.length-n,horns.at(-1)?.id===k.id,horns.at(-1)?.pos.distanceTo(k.body.pos)<12]);
   o.runs.push([paint,on,k.voice?.box.name,idle,gear,rpm|0,Math.round(k.body.fwd*3.6),+ms.toFixed(1)]);S.driver.leave({force:true});P.teleport(V(a[0]+3,gy(a[0]+3,a[1])+.1,a[1]+3));k.body.place(V(a[0]+500,-60,a[1]),0);k.body.dead=true;step(.2)}
  {const n=horns.length;I.set('heal',true);step(.2);I.set('heal',false);step(.2);o.onFoot=horns.length-n}o.honks=honks;g.render=q;o.errors=g.errors;o.audioErr=String(g.audio.err||'');return o})()`);
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.equal(r.audioErr,'');assert.equal(r.audio,'running');
 for(const [paint,on,kind,idle,gear,rpm] of r.runs){assert.ok(on,paint);assert.equal(kind,{bus:'diesel',truck:'diesel',bike:'single'}[paint]||'petrol',paint);assert.ok(gear>=2,paint+' gear '+gear);assert.ok(idle>300&&rpm>idle*1.5,paint)}
for(const h of r.honks)assert.deepEqual(h,[2,true,true]);assert.equal(r.honks.length,6);assert.equal(r.onFoot,0)
}finally{await close()}
