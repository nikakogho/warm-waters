// Stage the approach and freeze combat to inspect the hardware and sightline.
// The pressure release uses actual interaction input, without direct onUse.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&survey=1&hold=1&auto=1',tag:'steam',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(()=>{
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
  I.set('interact',true);step(.94);I.set('interact',false);look(vent,1);shot(1);
  step(1.7);shot(2);
  const active=S.blocks(a,b),same=g.physics.lineOfSight(a,b)===physical;
  step(8);shot(3);
  return {pose,prompt,base,vent,physical,same,active,spent:S.snapshot(),clear:!S.blocks(a,b),errors:g.errors,image:c.toDataURL('image/jpeg',.94).split(',')[1]}
 });
 console.log(r);mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/steam.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.ok(r.active&&r.clear&&r.spent&&r.same)
}finally{await close()}
