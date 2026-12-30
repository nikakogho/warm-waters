// node tools/gpu.mjs tools/test-red-rug.mjs [rug|street|peek]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'red-rug',args:['--ww-hidden','--mute-audio']});
try{
 const runs=process.argv[2]?[process.argv[2]]:['peek','rug','street'];
 for(const route of runs){
  assert.ok(['peek','rug','street'].includes(route),'unknown route');
  if(route!==runs[0])await p.reload();
  await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
  const r=await p.evaluate(async route=>{
   const g=window.__game,{player:P,input:I,city:C,ai,weapons:W}=g,u=g.world.uptown;
   const {look}= (await import('/src/player/tests/ghost.js')).controls(g);
   const {along}=await import('/src/city/survey-sites.js');
   const render=g.render;
   let photo;
   try{
    // Weapon logic only starts after two distinct rendered frames.
    for(let k=0;k<5;k++)g.step(1/60,1/60);
    g.render=()=>{};
    const step=()=>g.step(1/60,1/60),wait=t=>{for(let k=0;k<t*60;k++)step()};
    g.settings.guide=false;wait(.3);
    for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
    wait(6);g.story.hush();C.weather.restore({time:14});W.select('pistol');wait(1);
    if(P.binoculars){I.tap('binoculars');wait(.3)}
    if(!W.holstered)I.tap('holster');wait(.5);
    const street=d=>{
     const [x,z]=along(u.lines[3],d,1);
     return new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z)
    };
    const cut=u.courtyards.find(q=>q.id==='lermontovi'),id='stairs-outpost-2';
    // Warm the same streamed district before staging. Only controls after street(181).
    P.teleport(street(76));for(let k=0;k<8;k++){P.yaw+=1.3;wait(.45)}
    const at=street(181),start=g.time,events=[],marks=[];
    const time=()=>+(g.time-start).toFixed(2);
    const pos=()=>P.pos.toArray().map(q=>+q.toFixed(1));
    const guards=()=>C.warOutposts.garrison(id).map(m=>m.e).filter(e=>e?.alive);
    const mark=where=>marks.push({where,t:time(),p:pos(),hp:P.health,alert:ai.alert,heat:C.occupation.heat,
     gun:[W.holstered,W.current?.mag,P.binoculars],sight:ai.enemies.filter(e=>e.alive&&e.eye&&P.pos.distanceTo(e.pos)<110&&g.physics.lineOfSight(e.eye,P.eye())).map(e=>[e.id,Math.round(P.pos.distanceTo(e.pos)),e.state])});
    for(const k of ['ai:sighting','city:fortAlarm','shot'])g.bus.on(k,q=>{
     if(events.length<24)events.push([k,q.enemyId||q.by||q.id,time()])
    });
    P.teleport(at);wait(.6);mark('start');
    const before=P._.move.rescues.length;
    if(W.holstered)I.tap('holster');wait(.65);
    // Attempt a sky shot. Detection and enemy fire, never a trigger press, prove contact.
    P.pitch=1.3;I.set('fire',true);I.tap('fire');wait(.12);I.clear();
    for(let k=0;k<180&&!events.some(e=>e[0]==='ai:sighting');k++)step();
    mark('run');
    const cover=cut.at(34.8,2.9);
    const finish={
     peek:[...cut.points.slice(0,2),cut.at(28),cover,cut.at(34.8,.75),cover],
     rug:cut.points,
     street:[street(130),street(115),street(90)]
    };
    const path=[street(170),street(155),street(145),...finish[route]];
    I.set('sprint',true);I.set('forward',true);
    let reached=0;
    for(const q of path){
     const dist=()=>Math.hypot(P.pos.x-q.x,P.pos.z-q.z);
     let left=60*(2+dist()/2.5);
     const radius=route==='peek'&&reached>=6 ? .25 : .65;
     while(P.alive&&dist()>radius&&left-->0){look(q.x,q.z);step()}
     if(route==='peek'&&reached===5&&P.alive){
      for(let k=0;k<4;k++)render(1/60);
      const canvas=document.createElement('canvas');canvas.width=1056;canvas.height=594;
      canvas.getContext('2d').drawImage(g.renderer.domElement,0,0,1056,594);
      photo=canvas.toDataURL('image/jpeg',.9).split(',')[1]
     }
     if(route==='peek'&&reached>=6){
      I.clear();look(cut.points[3].x,cut.points[3].z);step();
      mark(['cover','peek','return'][reached-6]);
      wait(reached===7 ? .2 : 1);mark('held');
      I.set('forward',true)
     }else mark('point'+reached);
     if(dist()>.65||!P.alive)break;
     reached++
    }
    I.clear();wait(3);mark('pause');
    return {route,photo,reached,total:path.length,guards:guards().length,events,marks,rescues:P._.move.rescues.length-before,errors:g.errors}
   }finally{g.render=render}
  },route);
  if(r.photo){
   fs.mkdirSync('shots/milestones',{recursive:true});
   fs.writeFileSync('shots/milestones/red-rug.jpg',Buffer.from(r.photo,'base64'));
   delete r.photo
  }
  console.log(JSON.stringify(r));
  assert.deepEqual(r.errors,[]);
  assert.equal(r.rescues,0);
  assert.ok(r.events.some(([k,id])=>k==='shot'&&id==='player'),'missing pistol discharge');
  const turn=r.marks.find(m=>m.where==='point2');
  assert.ok(turn&&r.events.some(([k,id,t])=>k==='ai:sighting'&&id?.startsWith('fort-out-stairs-outpost-2-')&&t<=turn.t),'missing picket sighting before branch');
  assert.ok(r.events.some(([k,id,t])=>k==='shot'&&id==='enemy'&&t<=turn.t),'no pursuit fire before branch');
  // Combat deaths are a playtest outcome. A living player stalling on geometry is a failure.
  if(r.reached!==r.total)assert.equal(r.marks.at(-2).hp,0,'stuck on route');
 }
}finally{await close()}
