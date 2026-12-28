import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'errands',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {image,errors,stats}=await p.evaluate(async()=>{
  const g=window.__game;
  const {pavementWalks}=await import('/src/city/survey-life.js');
  const walks=pavementWalks(g.world.uptown),canvas=document.createElement('canvas'),view=g.renderer.domElement,w=680,h=Math.round(w*view.height/view.width);
  canvas.width=w*2;canvas.height=h*2;
  const c=canvas.getContext('2d'),stats=[];
  g.step(.6);g.step(.05);g.step(.05);if(!g.weapons.holstered)g.input.tap('holster');g.step(.4);g.city.weather.advance(17-g.city.weather.hour);
  for(const a of walks.filter(w=>w.seed%5<2&&w.span>20)){
   const l=Math.min(a.phase,2*a.span-a.phase),s=a.phase>a.span?-1:1;
   const x=a.x+(l+s*4)*a.dx-a.side*a.dz*.9,z=a.z+(l+s*4)*a.dz+a.side*a.dx*.9;
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a.x-a.dx*l,z-a.z-a.dz*l));
   g.player.pitch=-.27;g.step(.95,1/60);g.render(1/60);
   const visible=[];
   g.scene.traverseVisible(m=>{if(m.name==='Market tote'&&m.parent.position.distanceTo(g.player.pos)<6)visible.push(m)});
   if(!visible.length)continue;
   const m=visible[0],i=stats.length;
   stats.push({seed:a.seed,height:+m.position.y.toFixed(3),triangles:m.geometry.index.count/3,bytes:m.geometry.index.array.byteLength+Object.values(m.geometry.attributes).reduce((n,b)=>n+b.array.byteLength,0)});
   c.drawImage(view,i%2*w,Math.floor(i/2)*h,w,h);
   if(stats.length>=4)break
  }
  return {image:canvas.toDataURL('image/jpeg',.95).split(',')[1],errors:g.errors,stats}
 });
 console.log({errors,stats});
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/errands.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(errors,[]);assert.equal(stats.length,4)
}finally{await close()}
