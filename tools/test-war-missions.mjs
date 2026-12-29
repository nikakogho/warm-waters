// A main mission begun while the district's army still stands meets up to twice the men, all of them on real ground and off each other's toes;
// with everything dealt with it is the authored number. node tools/gpu.mjs tools/test-war-missions.mjs
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
fs.mkdirSync('shots/war',{recursive:true});
const wait=p=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
{const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'warm',args:['--ww-hidden','--mute-audio']});
 try{await wait(p);const r=await p.evaluate(async()=>{const g=__game,P=g.player,C=g.city.chapters,W=g.city.war,V=(...a)=>new g.THREE.Vector3(...a),o={};
  const real=g.render,step=(t,d=1/30)=>{g.render=()=>{};g.step(t,d);g.render=real};
  for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);step(.65);g.story.hush();P.godMode=true;step(1);
  const old={cups:/^kitchen-/,vera:/^shelter-/,rustaveli:/^dispatch-/,mast:/^mast-/},order=['winter','cups','vera','rustaveli','mast'],D={cups:'stairs',vera:'vera',rustaveli:'rustaveli',mast:'mast'};
  const men=k=>g.ai.enemies.filter(e=>old[k].test(e.id)&&e.alive);
  const judge=k=>{const l=men(k);return {n:l.length,more:l.filter(e=>e.id.endsWith('-b')).length,close:l.flatMap((a,i)=>l.slice(i+1).filter(b=>a.pos.distanceTo(b.pos)<.7).map(b=>a.id+' '+b.id)),off:l.filter(e=>!g.ai.debug.paths.snap(e.pos,V(),2)).map(e=>e.id)}};
  for(const rushed of [true,false])for(const k of order.slice(1)){
   for(const e of [...g.ai.enemies])if(Object.values(old).some(q=>q.test(e.id))){g.ai.debug.paths.cancel(e);g.ai.enemies.splice(g.ai.enemies.indexOf(e),1);g.ai.debug.alive--;e.actor.dispose?.()}
   if(!rushed)for(const t of W.list(D[k]))g.city.progression.award((t.kind==='base'?'fort:':'war:')+t.id,{});
   W.unlock(k);C.restore({done:order.slice(0,order.indexOf(k))});g.city.occupation.restore(null);step(.5);
   const m=C[{cups:'kitchen',vera:'shelter',rustaveli:'avenue',mast:'mast'}[k]],q=o[k+(rushed?' rushed':' clean')]={force:W.force(k)};
   if(k==='cups'){C.restore({done:['winter'],kitchen:{running:true,escape:true}});P.teleport(g.world.uptown.kitchen.stand.clone());step(1.2)}
   else if(k==='vera'){m.start();q.inside=m.inside;q.running=m.running;step(2.5)}
   else if(k==='rustaveli'){C.restore({done:order.slice(0,3),avenue:{running:true,bits:0,roster:{}}});for(const s of m.sites.slice(0,3)){P.teleport(V(s.pos.x,s.pos.y+.05,s.pos.z).add(V(40,0,0)));P.pos.y=g.world.groundAt(P.pos.x,P.pos.z)+.05;step(1.2);q.sites=[...q.sites||[],men(k).length]}}
   else{const t=g.world.uptown.mast.at(-60,30);P.teleport(t);step(2);const f=g.world.uptown.mast.at(-230,14);q.tower=judge(k);P.teleport(f);step(2)}
   Object.assign(q,judge(k));
   if(rushed){const seen=men(k).filter(e=>e.id.endsWith('-b')).slice(0,1)[0];if(seen){const e=seen.pos;let best=null;for(let a=0;a<6.3&&!best;a+=.5){const s=g.ai.debug.paths.snap(V(e.x+Math.cos(a)*6,e.y,e.z+Math.sin(a)*6),V(),2);if(s&&g.physics.lineOfSight(s.clone().setY(s.y+1.6),e.clone().setY(e.y+1.4)))best=s}
     if(best){P.teleport(best);P.yaw=Math.atan2(-(e.x-best.x),-(e.z-best.z));P.pitch=-.05;for(let i=0;i<4;i++)g.step(1/60,1/60);q.image=g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1]}}}
   if(C.shelter?.inside)P.teleport(V(g.world.uptown.chapters.vera[0],g.world.groundAt(...g.world.uptown.chapters.vera)+.05,g.world.uptown.chapters.vera[1]));C.restore({done:[]});step(.3)
  }
  o.errors=g.errors;return o});
  for(const [k,q] of Object.entries(r))if(q.image){fs.writeFileSync('shots/war/'+k.replace(' ','-')+'.jpg',Buffer.from(q.image,'base64'));delete q.image}
  console.log(JSON.stringify(r,null,1));assert.deepEqual(r.errors,[]);
  for(const [k,n] of [['cups',4],['vera',11],['rustaveli',9],['mast',15]]){const a=r[k+' rushed'],b=r[k+' clean'];assert.equal(a.force,2);assert.equal(b.force,1);assert.equal(b.more,0,k);assert.ok(a.more>=Math.min(3,n*.6),k+' '+a.more);assert.deepEqual([...a.off,...b.off],[],k)}
 }finally{await close()}}
{const {p,close}=await open({page:'?mission=winter&auto=1&hold=1',tag:'warw',args:['--ww-hidden','--mute-audio']});
 try{await wait(p);const r=await p.evaluate(async()=>{const g=__game,{reinforce}=await import('./src/city/war-force.js'),n=g.world.markers.enemySpawns.length,more=reinforce(g,2),again=reinforce(g,2);
  g.startMission('rebel',{skipIntro:true});for(let i=0;i<60;i++)g.step(1/30);const l=g.ai.enemies;
  return {n,more,again,live:l.length,twice:l.filter(e=>e.id.endsWith('-b')).map(e=>{const a=l.find(q=>q.id===e.id.slice(0,-2));return [e.id,+e.pos.distanceTo(a.pos).toFixed(1),+(e.pos.y-g.world.groundAt(e.pos.x,e.pos.z)).toFixed(2)]}),alert:g.ai.alert,errors:g.errors}});
  console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.equal(r.live,r.n+r.more);assert.ok(r.more>=r.n-2);assert.equal(r.again,0);assert.equal(r.alert,'calm')
 }finally{await close()}}
