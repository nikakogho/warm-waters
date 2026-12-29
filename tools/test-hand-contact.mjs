// Each row is a native low ready, aim and mid-reload from a fixed field pose.
// node tools/gpu.mjs tools/test-hand-contact.mjs [output stem]
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'grip',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,rows,errors}=await p.evaluate(()=>{
  const g=window.__game,W=g.weapons,I=g.input,P=g.player,u=g.world.uptown;
  if(g.errors.length)throw Error(g.errors.join());
  g.step(.35);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.ai.update=()=>{};g.city.weather.restore({time:13});
  const [x,z]=u.along(u.roads[0],72,4),[a,b]=u.along(u.roads[0],124,4);
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.06,z),Math.atan2(x-a,z-b));P.pitch=-.08;
  const ids=Object.keys(W.vm.models),rows=[];
  const cv=document.createElement('canvas'),view=g.renderer.domElement,w=460,h=208;
  cv.width=3*w;cv.height=ids.length*h;const c=cv.getContext('2d');
  const draw=(i,j)=>{
   g.cine.post.cut=true;g.cine.post.frame=0;
   for(let n=0;n<5;n++)g.render(0);
   c.drawImage(view,view.width*.26,view.height*.38,view.width*.74,view.height*.6,j*w,i*h,w,h);
   if(!j){c.fillStyle='#151515';c.fillRect(0,i*h,90,22);c.fillStyle='white';c.font='14px sans-serif';c.fillText(ids[i],5,i*h+16)}
  };
  if(W.holstered){I.tap('holster');g.step(.75)}
  for(const [i,id] of ids.entries()){
   if(!W.owns(id))W.give(id,50);
   W.select(id);g.step(1.4);
   if(W.current.id!==id||W.holstered)throw Error('Failed to equip '+id);
   draw(i,0);
   I.set('aim',true);g.step(.64);draw(i,1);
   I.clear();g.step(.52);
   W.current.mag=0;W.current.reserve=30;I.tap('reload');g.step(.72);
   rows.push([id,W.reloading]);draw(i,2);I.clear();g.step(6)
  }
  return {rows,errors:g.errors,image:cv.toDataURL('image/jpeg',.93).split(',')[1]}
 });
 console.log(rows);mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/'+(process.argv[2]||'hand-contact')+'.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(errors,[])
}finally{await close()}
