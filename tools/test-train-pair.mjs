// Real crossing and fixed comparison cameras for both train versions.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const tag=process.argv[2]||'after';
assert.match(tag,/^[a-z0-9-]+$/);
const dir='shots/benchmark/train-'+tag;
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'train-pair',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('saveTrain',async(name,data)=>{
  if(!data)data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async upgraded=>{
  const g=window.__game,{player:p,city:c,input:i,renderer:R,THREE:T}=g;
  const rows=[],draw=g.render,wait=t=>g.step(t,1/60),pause=t=>new Promise(ok=>setTimeout(ok,t));
  const info=name=>rows.push({name,calls:R.info.render.calls,triangles:R.info.render.triangles,geometries:R.info.memory.geometries,textures:R.info.memory.textures});
  g.render=()=>{};
  try{
   g.setState('playing');
   // Weapon shader warm-up waits for a rendered frame before removing its scope mask.
   wait(.2);draw.call(g,0);wait(.3);draw.call(g,0);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.6);
   const line=g.world.uptown.subsurface.line,train=c.underLine.train,x=36,rail=line.at(x,0,0);
   p.teleport(line.at(x,-5.6,1.04),Math.PI);p.pitch=.05;wait(.45);
   const body=()=>g.scene.getObjectByName('R46 work train body');
   if(upgraded){
    for(let k=0;k<160&&!body();k++)await pause(75);
    if(!body()?.parent.userData.r46||body().count!==3||!body().material.map)throw Error('Missing active R46 train')
   }
   await pause(800);
   i.set('forward',true);
   for(let n=0;n<80&&p.pos.z<rail.z+5.1;n++)wait(.05);
   i.clear();wait(.2);p.yaw=0;wait(.12);
   for(let n=0;n<130&&train.crossing(x)==='safe';n++)wait(.1);
   for(let n=0;n<70&&train.state.front<x-14;n++)wait(.08);
   p.yaw=.98;wait(.1);
   for(let k=0;k<4;k++){draw.call(g,0);await pause(150)}
   await window.saveTrain('approach');info('approach');
   const hero={pos:p.pos.toArray(),yaw:p.yaw,pitch:p.pitch,front:train.state.front,alive:p.alive,signal:train.crossing(x)};
   const camera=new T.PerspectiveCamera(71,innerWidth/innerHeight,.035,300);
   const take=async(name,scene,a,b)=>{
    camera.position.set(...a);camera.lookAt(...b);
    R.setRenderTarget(null);R.clear();R.render(scene,camera);info(name);
    await window.saveTrain(name,R.domElement.toDataURL('image/jpeg',.96).split(',')[1])
   };
   const v=(x,y,z)=>[line.x+x,line.y+y,line.z+z],q=train.state.center;
   const work=(name,...points)=>take('work-'+name,g.scene,...points);
   await work('nose',v(q+33,1.8,3.5),v(q+26,1.95,0));
   await work('front',v(q+32,1.8,.6),v(q+27,1.8,0));
   await work('side',v(q+18,2.5,3.45),v(q+18,2.1,0));
   await work('tail',v(q-33,1.7,-3.8),v(q-26,1.8,0));
   await work('scale',v(-35,2.6,6),v(q-21,1.5,0));
   for(const d of [-1,1])await work('mark'+d,v(q+3,2.4,d*3.4),v(q+3,1.55,0));
   await work('ribs',v(q+4,2.5,3.9),v(q+4,1.7,0));
   const front=train.state.front;
   wait(.32);draw.call(g,0);await pause(135);
   await window.saveTrain('near');
   const motion=train.state.front-front;
   if(!(motion>2))throw Error('Static train');
   const released={};
   const memory=()=>({...R.info.memory});
   released.track=[memory()];
   train.reset();released.track.push(memory());
   if(body())throw Error('Retained work train');
   const {railway}=await import('/src/metro/railway.js');
   const r=railway(...g.metro.stops);
   await r.depart(0,1);await pause(850);
   if(upgraded&&!r.train.userData.r46)throw Error('Missing passenger R46');
   const car=async(name,a,b,offset=0,open=0)=>{
    r.train.position.x=offset;r.open(open);r.present?.();await take('metro-'+name,r.scene,a,b)
   };
   await car('approach',[1,1.58,5.6],[-8,1.3,0],-34);
   await car('nose',[0,1.58,3.6],[-5,1.25,0],-32);
   await car('side',[3,1.58,3.7],[3,1.3,0]);
   await car('tail',[-1,1.58,4],[4,1.18,0],31);
   await car('closed',[0,1.58,4.6],[0,1.24,0]);
   await car('halfway',[0,1.58,4.6],[0,1.24,0],0,.5);
   await car('boarding',[0,1.58,4.6],[0,1.24,0],0,1);
   await car('gap',[.08,1.58,2.22],[0,.35,1.2],0,1);
   await car('cabin',[0,1.58,0],[7,1.21,.6]);
   await car('alight',[0,1.58,0],[0,1.2,4],0,1);
   await car('opening',[0,1.58,2.55],[0,1.58,0],0,1);
   await car('inside-sign',[0,1.58,0],[0,2.028,-.91]);
   await car('strip',[0,1.58,0],[0,2.45,-1.4]);
   released.passenger=[memory()];
   r.releaseFittings?.();released.passenger.push(memory());
   if(r.train.userData.r46)throw Error('Retained passenger train');
   return {hero,motion,upgraded,released,rows,errors:g.errors}
  }finally{g.render=draw}
 },tag!=='before');
 console.log(result.hero);writeFileSync(dir+'/counts.json',JSON.stringify(result,null,2));
 assert.deepEqual([...errors,...result.errors],[]);
 const {hero}=result;
 assert.ok(hero.alive&&hero.signal==='warning'&&Math.abs(hero.front-23.97)<.01);
 assert.ok(Math.abs(hero.pos[0]+812)<.01&&Math.abs(hero.pos[2]+519.475)<.01);
 assert.ok(Math.abs(hero.yaw-.98)<.001&&Math.abs(hero.pitch-.05)<.001)
}finally{await close()}
