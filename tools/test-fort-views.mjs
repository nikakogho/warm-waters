import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'fort-art',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,view=g.renderer.domElement;
  const canvas=document.createElement('canvas'),w=924,h=Math.round(w*view.height/view.width);
  canvas.width=w*2;canvas.height=h*3;const ctx=canvas.getContext('2d');
  g.step(.2);const render=g.render;g.render=()=>{};
  const sites=g.world.uptown.forts;
  for(const [i,t] of [...sites,sites[2]].entries()){
   if(i===5){t.liberate(true);t.mute(true);t.sabotage(true)}
   const v=t.at(i===5?5:-2,i===5?3:17,.05);
   P.teleport(v,t.yaw+(i===5?.63:-.1));P.pitch=i===5?-.31:-.087;
   g.step(.43);render(1/30);render(1/30);
   ctx.drawImage(view,(i%2)*w,Math.floor(i/2)*h,w,h)
  }
  return {errors:g.errors,image:canvas.toDataURL('image/jpeg',.92).split(',')[1]}
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/forts.jpg',Buffer.from(result.image,'base64'));
 console.log(result.errors);assert.deepEqual(result.errors,[])
}finally{await close()}
