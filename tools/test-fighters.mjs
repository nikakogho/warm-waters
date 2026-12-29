// Stage one street approach in free roam. Real guard AI, actor poses,
// lines of sight and damage. Observer camera only for the squad portraits.
import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'fighters',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 const {shots,...result}=await p.evaluate(()=>{
  const g=window.__game,P=g.player,c=g.city,I=g.input,draw=g.render,F=c.fighters;
  const step=s=>g.step(s,1/60),events=[],attempts=[],shots=[];
  g.settings.guide=false;step(.3);g.render=()=>{};
  function portrait(a,b,x,z,scale,height=1.05){
   const cam=g.camera,old=cam.clone(false),vm=g.weapons.viewRoot;
   const visible=vm.visible;vm.visible=false;
   cam.fov=48;cam.updateProjectionMatrix();
   cam.position.copy(a).add(new g.THREE.Vector3(x,1.7,z));
   cam.lookAt(a.clone().lerp(b,scale).add(new g.THREE.Vector3(0,height,0)));
   cam.updateMatrixWorld();g.actors.update(.016);g.cine.post.cut=true;draw(.03);
   shots.push(g.renderer.domElement.toDataURL('image/jpeg',.91).split(',')[1]);
   cam.copy(old,false);cam.updateMatrixWorld();vm.visible=visible;g.cine.post.cut=true
  }
  try{
   if(!g.weapons.holstered)I.tap('holster');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   step(1.6);
   for(const key of ['resistance:shot','resistance:reply','resistance:withdraw'])
    g.bus.on(key,ev=>{if(ev.fighter)events.push([key.slice(11),ev.fighter,ev.foe||ev.shooter])});
   for(const {x,z,dx,dz,post} of c.posts.approaches){
    const a=x+dx*56+dz*11,b=z+dz*56-dx*11;
    P.teleport(new g.THREE.Vector3(a,g.world.groundAt(a,b)+.12,b),Math.atan2(-dx,-dz));
    step(.55);F.restore({wait:0,serial:1});step(.12);
    const squad=[...F.squad],f=squad[0];
    attempts.push({post,alert:g.ai.alert,id:f?.e.id});
    if(!f)continue;
    const d=f.source.clone().sub(P.eye());
    P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    const targets=[...new Set(squad.map(q=>q.e))],health=()=>targets.reduce((n,e)=>n+e.health,0);
    const before=health(),score=[g.stats.kills,c.progression.xp,c.progression.cash],hp=P.health;
    step(1.51);
    const rear=f.actor.root.position,lead=squad[1].actor.root.position;
    const spread=rear.distanceTo(lead);
    portrait(rear,lead,dx*3.4-dz*2.4,dz*3.4+dx*2.4,.32);
    portrait(lead,rear,-dx*3.8-dz*3.9,-dz*3.8+dx*3.9,.25);
    const outfits=squad.map(({actor,e})=>{
     const at=actor.root.position,dir=e.pos.clone().sub(at).setY(0).normalize();
     portrait(at,e.pos,dir.x*1.05-dir.z*.85,dir.z*1.05+dir.x*.85,0,1.36);
     const m=actor.mesh.geometry;
     return {key:actor.key,draws:m.groups.length,tris:m.index.count/3,muzzle:actor.muzzle().distanceTo(at)}
    });
    step(9);
    const saved=F.snapshot(),dead=squad.filter(q=>q.actor.dead).length,after=health();
    const moved=squad.some(q=>!q.fallen&&q.actor.root.position.distanceTo(q.path[0])>1);
    F.restore(saved);step(1);
    return {events,attempts,outfits,before,after,score,end:[g.stats.kills,c.progression.xp,c.progression.cash],
     safe:!c.occupation.wanted&&P.health===hp,dead,moved,spread,size:squad.length,
     disposed:squad.every(q=>q.actor.gone)&&!F.current,saved,shots,errors:g.errors}
   }
   return {attempts,events,shots,errors:g.errors}
  }finally{g.render=draw}
 });
 console.log(JSON.stringify(result));
 shots.forEach((s,i)=>writeFileSync('shots/milestones/fighter-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(result.errors,[]);
 assert.ok(result.outfits.every(q=>q.draws>=2&&q.draws<=4&&q.muzzle>1&&q.muzzle<2.3));
 assert.ok(result.size>=2&&result.size<=3&&result.spread>5);
 assert.ok(new Set(result.events.filter(([k])=>k==='shot').map(e=>e[1])).size>=2);
 assert.ok(result.before>result.after&&result.events.some(([k])=>k==='reply'));
 assert.deepEqual(result.score,result.end);
 assert.ok((result.moved||result.dead===result.size)&&result.safe&&result.disposed&&result.saved.wait>150)
}finally{await close()}
