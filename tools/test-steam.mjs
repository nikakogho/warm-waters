// Stage the approach and freeze combat to inspect the hardware and sightline.
// The pressure release uses actual interaction input, without direct onUse.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&survey=1&hold=1&auto=1',tag:'steam',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:360000});
 const {image,...r}=await p.evaluate(async()=>{
  const {look:perceive}=await import('/src/ai/perception.js');
  const g=window.__game,P=g.player,I=g.input,S=g.city.steam,V=g.THREE.Vector3;
  const c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=1280;c.height=704;
  const draw=g.render,step=t=>g.step(t,1/60);
  step(.4);g.render=()=>{};g.ai.update=()=>{};
  const {base,vent}=S;
  const look=(v,y)=>{const d=v.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y+y,Math.hypot(d.x,d.z));step(.1)};
  const shot=i=>{draw(.016);ctx.drawImage(g.renderer.domElement,i%2*640,(i>>1)*352,640,352)};
  const a=vent.clone().add(new V(-5,1.4,0)),b=vent.clone().add(new V(5,1.4,0));
  const at=base.clone().add(new V(0,.1,-1.3));at.y=g.world.groundAt(at.x,at.z)+.05;
  P.teleport(at,Math.PI);step(.4);look(base,.85);shot(0);
  const pose=P.pos.toArray(),prompt=P.promptText,physical=g.physics.lineOfSight(a,b);
  // Borrow the real survey ground, collision and sight screen. The guard,
  // body and discovery callback are private to this probe, so neither the
  // player nor the running mission receives a sighting, body or alarm event.
  function findLane(){
   for(const radius of [4,3,2.5])for(let i=0;i<32;i++){
    const point=(sign,height)=>{
     const x=vent.x+sign*radius*Math.cos(i*Math.PI/16),z=vent.z+sign*radius*Math.sin(i*Math.PI/16);
     return new V(x,g.world.groundAt(x,z)+height,z)
    };
    const eye=point(-1,1.6),body=point(1,0),target=point(1,.35);
    if(Math.abs(eye.y-1.6-vent.y)>.65||Math.abs(body.y-vent.y)>.65)continue;
    if(!g.physics.lineOfSight(eye,target)||S.blocks(eye,target))continue;
    return {eye,body,target}
   }
   throw Error('No unobstructed ground-level body ray across the survey steam vent')
  }
  const lane=findLane();
  function watch(withScreen=true){
   const {eye,body:pos,target}=lane,body={pos,found:false};
   const guard={type:'rifleman',state:'post',eye,yaw:Math.atan2(eye.x-pos.x,eye.z-pos.z),
    lastSeen:-100,bodyT:0,awareness:0,calmT:0};
   const clear=g.physics.lineOfSight(eye,target),blocked=S.blocks(eye,target);
   let foundAt=null,calls=0,tick=0;
   const A={ctx:{world:g.world,city:withScreen?g.city:undefined},P:{active:false},D:{},
    bodies:[body],los:(from,to)=>g.physics.lineOfSight(from,to),
    bodyFound(){calls++;foundAt=tick}};
   for(tick=1;tick<=20;tick++)perceive(A,guard,.1);
   return {clear,blocked,calls,foundAt,progress:guard.bodyT}
  }
  const before=watch();
  I.set('interact',true);step(.94);I.set('interact',false);look(vent,1);shot(1);
  step(1.7);shot(2);
  const active=S.blocks(a,b),same=g.physics.lineOfSight(a,b)===physical;
  const screened=watch(),physicsOnly=watch(false);
  step(8);shot(3);
  const after=watch();
  const sight={survey:!!g.world.uptown?.survey,eye:lane.eye.toArray(),body:lane.body.toArray(),before,screened,physicsOnly,after};
  return {pose,prompt,base,vent,sight,physical,same,active,spent:S.snapshot(),clear:!S.blocks(a,b),errors:g.errors,image:c.toDataURL('image/jpeg',.94).split(',')[1]}
 });
 console.log(r);mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/steam.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.ok(r.active&&r.clear&&r.spent&&r.same)
 const {survey,before,screened,physicsOnly,after}=r.sight;
 assert.ok(survey&&before.clear&&screened.clear&&after.clear,'Expected one clear physical ray throughout');
 assert.ok(!before.blocked&&screened.blocked&&!after.blocked,'Only active steam should obscure the body');
 assert.equal(before.calls,1);assert.ok(before.foundAt>0);
 assert.equal(screened.calls,0);assert.equal(screened.progress,0);
 assert.equal(physicsOnly.foundAt,before.foundAt,'Physics-only control should still discover the body through steam');
 assert.deepEqual(after,before,'Discovery timing should recover after the steam clears')
}finally{await close()}
