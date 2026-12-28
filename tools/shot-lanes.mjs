import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'lanesQA',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {image,errors,frontage,stats}=await p.evaluate(()=>{
  const g=window.__game;
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=680,h=Math.round(w*view.height/view.width);
  canvas.width=w*3;canvas.height=h*4;
  const c=canvas.getContext('2d'),stats=[];
  const views=[];
  for(const {points} of g.world.uptown.lanes){
   const [start,next]=points;
   views.push([...start,...next]);
   let k=1;
   const length=i=>Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
   for(let j=2;j<points.length;j++)if(length(j)>length(k))k=j;
   const [x,z]=points[k-1],[u,v]=points[k],dx=(u-x)/length(k),dz=(v-z)/length(k);
   views.push([u-dx*6-dz*5.75,v-dz*6+dx*5.75,x,z]);
  }
  g.step(.6);g.step(.05);g.step(.05);if(!g.weapons.holstered)g.input.tap('holster');g.step(.4);g.city.weather.advance(17-g.city.weather.hour);
  views.forEach(([x,z,a,b],i)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a,z-b));
   g.player.pitch=.05;g.step(.6,1/60);g.render(1/60);
   stats.push({...g.renderer.info.memory,calls:g.cine.post.scenePass.calls,triangles:g.cine.post.scenePass.tris,...g.world.stream.stats});
   c.drawImage(view,i%3*w,Math.floor(i/3)*h,w,h);
  });
  return {image:canvas.toDataURL('image/jpeg',.95).split(',')[1],errors:g.errors,frontage:g.world.uptown.frontage,stats}
 });
 console.log({errors,frontage,stats});
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/survey-lanes.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(errors,[]);
}finally{await close()}
