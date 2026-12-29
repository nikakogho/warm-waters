import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1&auto=1',tag:'supper',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game,c=g.city,p=g.player,book=c.progression;
  const yard=g.world.uptown.courtyards.find(t=>t.id==='kiacheli');
  const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=810;
  const ctx=canvas.getContext('2d');
  const who=()=>g.scene.getObjectByName('Kiacheli · Zaira');
  const table=()=>g.scene.getObjectByName('Kiacheli · One loaf set aside');
  const at=(d,x,dt=.45)=>{
   const pos=yard.at(d,x);pos.y=g.world.groundAt(pos.x,pos.z)+.07;
   p.teleport(pos,yard.yaw);
   const eye=p.eye(),goal=yard.at(17.1,x===-2?-2:0).setY(yard.gates[0].y+4.25);
   p.yaw=Math.atan2(eye.x-goal.x,eye.z-goal.z);
   p.pitch=Math.atan2(goal.y-eye.y,Math.hypot(eye.x-goal.x,eye.z-goal.z));
   g.step(dt)
  };
  const snap=i=>{g.render(1/60);ctx.drawImage(g.renderer.domElement,(i%2)*720,Math.floor(i/2)*405,720,405)};
  g.step(.3);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.4);c.weather.restore({time:17});
  if(!g.weapons.holstered)g.input.tap('holster');g.step(.55);
  at(10,0);snap(0);
  book.award('relay:2',{xp:1});book.award('mission:vera',{xp:1});g.step(.2);
  const waiting=!who()&&!table();
  book.award('baths:rescue:c2',{xp:1});g.step(.7);snap(1);
  const z=who(),active=!!z&&!!table()?.visible;
  at(13.2,-2);snap(2);
  let additional;
  if(active){
   const warm=()=>{for(let i=0;i<6;i++)g.render(0)};
   warm();
   const scene=g.cine.post.scenePass,calls=scene.calls,tris=scene.tris;
   table().visible=z.visible=false;warm();
   additional={calls:calls-scene.calls,triangles:tris-scene.tris};
   table().visible=z.visible=true
  }
  c.weather.restore({time:19.25});at(11,-1);snap(3);
  const cost=table()?.geometry.index.count/3;
  p.teleport(new g.THREE.Vector3(-118.7,45,21),0);g.step(.25);
  return {waiting,active,additional,unloaded:!who()&&!table()?.visible,errors:g.errors,cost,image:canvas.toDataURL('image/jpeg',.93).split(',')[1]}
 });
 console.log(r);mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/court-supper.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.ok(r.waiting&&r.active&&r.unloaded&&r.cost<2800)
}finally{await close()}
