import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
const station='park',live=process.argv.includes('--live');

const {p,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1&survey=1',tag:'ambush',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:85000});
 const result=await p.evaluate(({station,live})=>{
  const g=window.__game,c=g.city,t=c.life.transport,events=[],V=g.THREE.Vector3;
  if(g.errors.length)throw Error(JSON.stringify(g.errors));
  g.step(.2);g.step(.1);if(!g.weapons.holstered)g.input.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);
  const draw=g.render;g.render=()=>{};
  const party=()=>g.ai.enemies.filter(e=>e.id.startsWith('post-'+station));
  for(const e of party())g.ai.kill(e,{by:'player',weapon:'ak',stealth:true});
  g.player.teleport(new V(-115,g.world.groundAt(-115,20)+.1,20),0);
  c.occupation.restore(null);
  for(let i=0;i<42;i++)c.posts.update(1);
  const square=({x,z})=>x>-1050&&z>=-755&&z< -390;
  const a=c.resistance,b=t.truck,r=b.road,pin=c.posts.delivery(),P=g.player;
  const i=r.pts.findIndex((v,i)=>square(v)&&square(r.pts[(i+Math.round(220/r.step))%r.pts.length])&&v.v>=9&&((t.stop-i*r.step+r.length)%r.length)>300);
  if(i<0||!pin)return {i,pin,stop:t.stop,errors:g.errors};
  const saved=c.life.snapshot();
  for(const j of [0,1])Object.assign(saved.traffic[j],{s:i*r.step+(j===0?22:0),speed:10,stop:0});
  c.progression.award('baths:rescue:c1',{});
  c.life.restore(saved);a.restore();
  g.bus.on('city:resistance',e=>events.push([e.kind,e.text]));
  g.bus.emit('city:truckWitness',{district:'liberty',serial:pin.id});
  g.bus.emit('city:papersHeard',{district:'liberty'});
  a.update(1);
  const plan=a.snapshot().trap;
  if(!plan)return {i,pin,events,stop:t.stop,eta:t.eta,pos:b.mesh.position,state:a.snapshot(),errors:g.errors};
  const pos=r.pts[plan.index],dir=r.pts[plan.index+1].clone().sub(pos).normalize();
  const x=pos.x+dir.z*5+dir.x*4,z=pos.z-dir.x*5+dir.z*4;
  P.teleport(new V(x,g.world.groundAt(x,z)+.1,z),Math.atan2(x-pos.x,z-pos.z));
  P.pitch=-.21;
  if(!live)g.ai.update=()=>{};
  const tick=()=>{if(live)g.step(1/30,1/60);else{c.life.update(1/30);a.update(1/30)}};
  g.step(.15);
  // Start the filmed approach after the gunner has passed the folded case.
  // A slow escort still looking at it can legitimately abort the ambush.
  const approach=c.life.snapshot(),cell=a.snapshot();
  Object.assign(approach.traffic[0],{s:plan.index*r.step+10,speed:6,stop:0});
  Object.assign(approach.traffic[1],{s:plan.index*r.step-13,speed:8,stop:0});
  c.life.restore(approach);a.restore(cell);
  let shot;
  for(let k=0;k<1200&&a.snapshot().trap;k++){
   tick();
   if(!shot&&a.snapshot().trap?.open>=.53){
    draw(.03);shot=g.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1]
   }
  }
  const shots=[],replies=[];
  g.bus.on('resistance:shot',e=>shots.push(e.pos.toArray()));
  g.bus.on('resistance:reply',e=>replies.push(e.pos.toArray()));
  const kit=g.scene.getObjectByName('Resistance · road trap');
  const folded=kit?.visible&&!kit.children[1].visible&&!a.spikes&&a.locations.some(q=>q.label==='Luka’s case');
  const first={events,folded,shot,plan,hp:b.health,max:b.max,stop:b.stop,s:b.s,arc:plan.index*r.step,loaded:t.manifest.length,wanted:c.occupation.wanted,errors:g.errors}
  let answered=false;
  for(let k=0;k<145;k++){tick();answered||=c.life.answeringFire}
  return {...first,live,hpAfter:P.health,nearby:g.ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(pos)<60).length,answered,place:pos.toArray(),escort:c.life.traffic[0].mesh.position.toArray(),shots,replies,wantedAfter:c.occupation.wanted,apc:c.life.traffic[0].health}
 },{station,live});
 if(result.shot)writeFileSync('shots/milestones/ambush.jpg',Buffer.from(result.shot,'base64'));
 delete result.shot;
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);
 assert.equal(result.loaded,2);assert.equal(result.folded,true);
 assert.equal(result.hp,result.max-48);
 assert.ok(result.stop>=14.95&&result.stop<=15);
 assert.ok(!result.wanted&&!result.wantedAfter);
 assert.ok(result.answered);
 assert.equal(result.replies.length,1);
 assert.ok(result.shots.length>0&&result.shots.length<=4);
 assert.deepEqual(result.events.map(e=>e[0]),['ambush','snag'])
}finally{await close()}
