import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'sidecars',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game;
  if(g.errors.length)return {errors:g.errors};
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=600,h=Math.round(w*view.height/view.width);
  canvas.width=w*2;canvas.height=h*3;
  const ctx=canvas.getContext('2d'),stats=[];
  g.step(.55);if(!g.weapons.holstered)g.input.tap('holster');g.step(.45);
  const draw=g.render;g.render=()=>{};
  const life=g.city.life,cars=life.traffic.filter(a=>a.lane),player=g.player;
  for(const [i,car] of cars.entries()){
   const {pts,step}=car.road;
   const which=pts.findIndex((q,j)=>j>30&&j<pts.length/2-30&&pts.slice(j-25,j+25).every(s=>s.v>7.5));
   if(which<0)throw Error(car.id);
   car.s=which*step;car.speed=5;
   const at=pts[which+20];
   player.teleport(at.clone().setY(at.y+.08),Math.atan2(at.x-pts[which].x,at.z-pts[which].z));
   player.pitch=-.11;
   g.step(.86,1/60);draw(.016);
   ctx.drawImage(view,i%2*w,Math.floor(i/2)*h,w,h);
   g.step(3,1/60);
   const stop=player.pos.distanceTo(car.mesh.position),v=car.speed;
   player.teleport(new g.THREE.Vector3(-115,g.world.groundAt(-115,20)+.1,20),0);
   g.step(2,1/60);
   stats.push({id:car.id,stop,v,resume:car.speed});
  }
  const before=life.snapshot();life.restore(before);const after=life.snapshot();
  g.render=draw;
  return {image:canvas.toDataURL('image/jpeg',.93).split(',')[1],errors:g.errors,stats,
   persisted:cars.every(a=>before.traffic.find(q=>q.id===a.id)?.s===after.traffic.find(q=>q.id===a.id)?.s)}
 });
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/sidecars.jpg',Buffer.from(image,'base64'));
 assert.ok(r.persisted);assert.equal(r.stats.length,6);
 for(const q of r.stats)assert.ok(q.stop>2.6&&q.stop<4&&q.v<.2&&q.resume>4,q.id);
}finally{await close()}
