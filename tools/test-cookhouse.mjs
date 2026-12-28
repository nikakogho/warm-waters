import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'cookhouse',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 const r=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,k=g.world.uptown.kitchen,render=g.render;
  const sheet=document.createElement('canvas'),view=g.renderer.domElement,w=740,h=Math.round(w*view.height/view.width);
  sheet.width=w*2;sheet.height=h*2;
  const ctx=sheet.getContext('2d');
  g.step(.3);g.render=()=>{};
  const place=(a,b,y,dyaw=0,pitch=0)=>{
   P.teleport(k.at(a,b,y+.05),k.yaw+dyaw);
   P.pitch=pitch;g.step(.4)
  };
  const pic=i=>{render(1/30);ctx.drawImage(view,(i%2)*w,Math.floor(i/2)*h,w,h)};
  const walk=(meters)=>{
   I.set('forward',true);
   const start=P.pos.clone();
   for(let i=0;i<300&&Math.hypot(P.pos.x-start.x,P.pos.z-start.z)<meters;i++)g.step(1/60);
   I.clear();g.step(.35);
   return [P.pos.distanceTo(start),P.pos.y]
  };
  place(0,.1,.15);const entry=walk(4.25);
  place(1,-4.7,.14,0,.24);pic(0);const climb=walk(9);
  place(-1.1,-13.27,3.2,-.96,-.155);pic(1);
  place(5,-10.3,.14,0,-.1);pic(2);
  place(4,-16,.14,-Math.PI/2);const out=walk(6.6);pic(3);
  g.render=render;
  return {entry,climb,out,goal:k.door.y,errors:g.errors,image:sheet.toDataURL('image/jpeg',.93).split(',')[1]}
 });
 const {image,...stats}=r;console.log(stats);
 mkdirSync('shots/milestones',{recursive:true});writeFileSync('shots/milestones/cookhouse.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.ok(r.entry[0]>4&&r.out[0]>6&&r.climb[0]>8&&Math.abs(r.climb[1]-r.goal)<.1)
}finally{await close()}
