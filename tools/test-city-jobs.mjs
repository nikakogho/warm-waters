// Directed Stairs -> Roll Call check. Assisted geometry and interaction coverage.
// Garrison frozen through extraction and player invulnerable; teleports between objectives. Convoy remains on.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1',tag:'cityJobs',args:['--mute-audio','--ww-hidden']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:125});
 const report=await p.evaluate(()=>{
  const g=window.__game,{world:w,player:P,input:I,ai,story:S,nav,physics:ph}=g;
  const m=w.markers,J=g.city.jobs,draw=g.render,tick=ai.update,V=(...a)=>new g.THREE.Vector3(...a);
  const check=(ok,s)=>{if(!ok)throw Error(JSON.stringify({s,phase:S.phase,roaming:S.roaming,
   target:J.target(),prompt:P.promptText,mode:P.mode,pos:P.pos.toArray(),errors:g.errors}))};
  const step=t=>g.step(t,1/30),events=[],pings=[],checks=[];
  g.bus.on('city:relay',e=>events.push(e));g.bus.on('city:transmission',e=>pings.push(e));
  function use(point,seconds,label){
   const candidates=[];
   for(let k=0;k<28;k++){
    const a=2*Math.PI*k/28,n=nav.nearest(V(point.x+Math.cos(a)*1.25,point.y,point.z+Math.sin(a)*1.25),1.4);
    if(!n||Math.abs(n.y-point.y)>1)continue;
    const d=Math.hypot(n.x-point.x,n.z-point.z);
    if(d<.6||d>1.98||!ph.lineOfSight(V(n.x,n.y+1.5,n.z),V(point.x,point.y+1,point.z)))continue;
    candidates.push({n,d});
   }
   const best=candidates.sort((a,b)=>Math.abs(a.d-1.25)-Math.abs(b.d-1.25))[0];
   check(best,'No clear standing surface at '+label);
   const {n}=best;
   P.teleport(V(n.x,n.y+.08,n.z));
   P.yaw=Math.atan2(n.x-point.x,n.z-point.z);P.pitch=-.3;step(.45);
   const clear=ph.lineOfSight(P.eye(),V(point.x,point.y+1,point.z));
   check(P.grounded&&clear,'Not grounded or line obstructed at '+label);
   checks.push({label,grounded:P.grounded,clear,x:point.x,z:point.z,y:+P.pos.y.toFixed(2),prompt:J.target()?.prompt||P.promptText});
   I.set('interact',true);step(seconds);I.set('interact',false);step(.45)
  }
  try{
   g.render=()=>{};P.godMode=true;ai.update=()=>{};
   if(g.state==='paused')g.setState('playing');
   step(.5);
   P.teleport(V(-383,48,-71));step(1.2);
   if(S.phase==='scout')for(const e of ai.enemies.slice(0,3))P.tag(e);
   step(.5);
   check(S.phase==='power','Expected generator objective');
   use(m.generator.pos,2.4,'generator');
   check(S.phase==='radios','Expected radio objective');
   for(const r of m.radios)use(r.pos,1.3,r.id);
   check(S.phase==='out','Expected extraction');
   P.teleport(m.extraction.pos.clone().add(V(0,.1,0)));step(1.2);
   check(S.roaming&&g.state==='playing','Roaming after evacuation');
   ai.update=tick; // Let guards investigate and return to post after the power cut.
   for(let i=0;i<4;i++){
    const {x,z,label}=J.target(),y=w.groundAt(x,z);
    const ground=ph.raycast(V(x,y+.65,z),V(0,-1,0),1.5);
    check(ground&&Math.abs(ground.point.y-y)<.4,'No collision floor under '+label);
    use(V(x,y,z),4.5,label);
    check(events.length===i+1,'Relay hold failed at '+label)
   }
   if(g.city.life.alerted){
    check(!g.city.save(),'Saved during the radio alert');
    step(36);
   }
   const cp=S.checkpoint;
   for(let n=0;!cp.quiet(true)&&n<45;n++)step(1);
   check(g.city.save(),'City save failed '+JSON.stringify({quiet:cp.quiet(true),valid:cp.valid(cp.snapshot('district transfer')),life:g.city.life.alerted,alert:ai.alert,ground:P.grounded,guards:ai.enemies.filter(e=>!['post','patrol','return'].includes(e.state)||e.awareness>.2).map(e=>[e.id,e.state,e.awareness])}));
   const saved=JSON.parse(localStorage.getItem('ww.city.v1'));
   // Stage one speeding offence after the quiet checkpoint. The reserve must
   // investigate the last reported position, and may only deploy once.
   const car=g.vehicles.cars.at(-1);
   car.body.place(V(-300,10.7,-339),0);
   check(g.vehicles.driver.enter(car),'Staged patrol trial could not enter car');
   car.body.vel.z=-12;step(.6);
   const patrol=ai.enemies.filter(e=>e.id.startsWith('avenue-'));
   check(g.city.life.alerted&&patrol.length===2,'Speed camera did not dispatch the pair');
   const before=patrol.map(e=>e.pos.clone());
   step(5);
   check(patrol.some((e,i)=>e.pos.distanceTo(before[i])>1),'Patrol failed to move');
   check(ai.enemies.filter(e=>e.id.startsWith('avenue-')).length===2,'Repeated dispatch');
   return {checks,events,pings,bits:J.snapshot().bits,save:saved.jobs.bits,roam:saved.checkpoint.story.roaming,errors:g.errors};
  }finally{g.render=draw;ai.update=tick}
 });
 console.table(report.checks);console.log(report.events,report.pings,report.bits,report.save,report.roam);
 assert.deepEqual(errors,[]);assert.deepEqual(report.errors,[]);
 assert.equal(report.bits,15);assert.equal(report.save,15);assert.equal(report.roam,true);
 assert.equal(report.pings.length,2);assert.ok(report.events[3].complete);
}finally{await close()}
