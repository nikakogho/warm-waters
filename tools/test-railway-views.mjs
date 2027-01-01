// Fixed camera studio comparison in the native renderer. For live input, use test-city-metro.mjs.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/benchmark/metro-'+(process.argv.includes('--before')?'before':'after');
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'railway-views',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/shader/i.test(m.text()))errors.push(m.text())});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 await p.exposeFunction('imageRail',(id,data)=>writeFileSync(dir+'/'+id+'.jpg',Buffer.from(data,'base64')));
 const metrics=await p.evaluate(async()=>{
  const g=window.__game,R=g.renderer,cam=new g.THREE.PerspectiveCamera(71,innerWidth/innerHeight,.035,120);
  const {railway}=await import('/src/metro/railway.js');
  const rail=railway(...g.metro.stops),rows=[];
  const c=document.createElement('canvas');c.width=1280;c.height=Math.round(1280*innerHeight/innerWidth);
  const take=async(name,x,z,yaw,pitch,train=-51)=>{
   rail.train.position.x=train;rail.open(train===0?1:0);
   cam.rotation.set(pitch,yaw,0,'YXZ');cam.position.set(x,1.58,z);
   R.setRenderTarget(null);R.clear();R.render(rail.scene,cam);
   rows.push({name,calls:R.info.render.calls,triangles:R.info.render.triangles});
   c.getContext('2d').drawImage(R.domElement,0,0,c.width,c.height);
   await window.imageRail(name,c.toDataURL('image/jpeg',.95).split(',')[1])
  };
  for(const [i,s] of g.metro.stops.entries()){
   rail.depart(i);
   await take(s.id+'-arrival',-2.6,5.65,-.52,-.03);
   await take(s.id+'-gallery',-10,4,-1.89,.05);
   await take(s.id+'-portal',9,4.5,-1.25,.06);
   await take(s.id+'-boarding',-2.6,5.65,-.52,-.03,0);
   await take(s.id+'-alight',0,3.8,Math.PI,.03,0)
  }
  await take('doors',1,0,Math.PI,0,1);await take('cab',-2.6,5.65,.4,-.03,-33);
  await take('car',0,0,Math.PI,0,0);await take('seats',0,0,-Math.PI/2,0,0);
  return {rows,errors:g.errors}
 });
 console.log(metrics);writeFileSync(dir+'/counts.json',JSON.stringify(metrics,null,2));
 assert.deepEqual([...errors,...metrics.errors],[])
}finally{await close()}
