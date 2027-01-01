// node tools/gpu.mjs tools/test-steering-grip.mjs
// Matched steering arc without moving the body, camera FOV unchanged.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const dir='shots/benchmark/steering-detail/';
fs.mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'steering',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('saveWheel',(n,b)=>fs.writeFileSync(dir+n+'.jpg',Buffer.from(b,'base64')));
 const r=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),P=g.player,S=g.vehicles;
  const step=t=>{const draw=g.render;try{g.render=()=>{};g.step(t,1/60)}finally{g.render=draw}};
  const w=480,h=229,view=g.renderer.domElement,cv=document.createElement('canvas'),ctx=cv.getContext('2d');
  const models=[['sedan','executive'],['taxi'],['sedan','suv'],['shuttle'],['apc'],['sedan','coupe']];
  const arc=[-.6,-.16,0,.16,.6];
  cv.width=w*arc.length;cv.height=h*models.length;
  const snap=(i,j,tag)=>{
   for(let k=0;k<4;k++)g.render(0);
   ctx.drawImage(view,0,view.height*.15,view.width,view.height*.85,w*j,h*i,w,h);
   ctx.fillStyle='#161618';ctx.fillRect(j*w,i*h,130,21);ctx.fillStyle='white';ctx.font='14px sans-serif';ctx.fillText(tag+' '+arc[j],j*w+5,i*h+16)
  };
  const save=(img,name)=>window.saveWheel(name,img.toDataURL('image/jpeg',.94).split(',')[1]);
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of g.ai.enemies)if(e.actor?.root)e.actor.root.visible=false;
  g.ai.enemies.length=0;
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  step(.65);g.story.hush();g.city.weather.advance((13-g.city.weather.hour+24)%24);
  const u=g.world.uptown,road=u.roads[0],tags=[];
  const A=P._.hands.arms;
  for(const [i,[paint,streetBody]] of models.entries()){
   const [x,z]=u.along(road,70+i*20,2),[a,b]=u.along(road,75+i*20,2);
   const pos=V(x,g.world.groundAt(x,z),z),yaw=Math.atan2(x-a,z-b);
   const car=S.adopt({id:'steer-'+i,paint,streetBody,pos,yaw});
   P.teleport(pos,yaw);S.driver.enter(car);
   if(S.driver.car!==car)throw Error(paint+' failed to enter');
   step(1.04);P.yaw=yaw;P.pitch=paint==='apc'?-1.2:streetBody==='coupe'?-.76:-.58;step(.08);
   const name=car.view.style||paint;tags.push(name);
   for(const [j,t] of arc.entries()){
    car.body.steer=t;car.view.sync(car.body,1);P._.hands.update(1/60);
    if(!A.right.visible||!A.left.visible)throw Error(name+' missing arm');
    snap(i,j,name);
    if(j===2)await save(view,name);
   }
   S.driver.leave({force:true});step(.1);
  }
  await save(cv,'arc');
  return {tags,errors:g.errors.map(String)}
 });
 console.log(r);assert.deepEqual(r.errors,[]);
 assert.deepEqual(r.tags,['executive','taxi','suv','shuttle','apc','coupe'])
}finally{await close()}
