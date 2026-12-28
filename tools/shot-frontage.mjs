import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'frontageQA',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {image,errors,frontage,stats}=await p.evaluate(()=>{
  const g=window.__game;
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=680,h=Math.round(w*view.height/view.width);
  canvas.width=w*3;canvas.height=h*3;
  const c=canvas.getContext('2d'),stats=[];
  const views=[
    [-1857.9,-2193.52,-1858.85,-2182.75],[-1807.22,-2037.65,-1810.95,-2027.5],[-1774.68,-1992.89,-1778.45,-1982.75],
    [-1193.4,-1306.44,-1196.05,-1295.95],[-1272.54,-866.41,-1281.95,-871.75],[-1097.01,-615.01,-1092,-624.6],
    [-726.85,-420.72,-718.15,-427.15],[-621.86,-301.84,-628.5,-293.3],[-434.63,-210.78,-429.5,-220.3]
  ];
  g.step(.6);if(!g.weapons.holstered)g.input.tap('holster');g.step(.4);
  views.forEach(([x,z,a,b],i)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a,z-b));
   g.player.pitch=.19;g.step(.6,1/60);g.renderer.info.autoReset=false;g.renderer.info.reset();g.render(1/60);g.renderer.info.autoReset=true;
   stats.push({...g.renderer.info.memory,...g.renderer.info.render,...g.world.stream.stats});
   c.drawImage(view,i%3*w,Math.floor(i/3)*h,w,h);
  });
  return {image:canvas.toDataURL('image/jpeg',.95).split(',')[1],errors:g.errors,frontage:g.world.uptown.frontage,stats}
 });
 console.log({errors,frontage,stats});
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/survey-architecture.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(errors,[]);
}finally{await close()}
