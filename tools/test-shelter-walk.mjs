import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir='shots/benchmark/shelter-walk';
mkdirSync(dir,{recursive:true});
for(const mode of process.argv.slice(2).length?process.argv.slice(2):['full']){
 const {p,close}=await open({page:'?mission=baths&city=1&hold=1&auto=1&survey='+Number(mode==='full'),tag:'shelter-walk',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
  const r=await p.evaluate(async()=>{
   const g=window.__game,{player:P,input:I}=g,u=g.world.uptown,sub=u.subsurface;
   const shots={},walk=[],step=(t=1/30)=>g.step(t,1/30),draw=g.render;
   const look=(x,z,pitch=0)=>{P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);P.pitch=pitch};
   const shot=async(key,x,z,pitch)=>{
    look(x,z,pitch);step(.15);
    for(let i=0;i<10;i++){draw.call(g,1/60);await new Promise(ok=>setTimeout(ok,40))}
    draw.call(g,1/60);shots[key]=g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
   };
   function go(x,z){
    const d=()=>Math.hypot(x-P.pos.x,z-P.pos.z);
    let n=0,cap=Math.ceil(d()*30+55);
    I.set('forward',true);
    while(d()>.24&&n++<cap){look(x,z);step()}
    I.set('forward',false);step(.2);
    walk.push({x,z,at:P.pos.toArray(),error:d()});
    if(d()>.75)throw Error('Blocked '+JSON.stringify(walk))
   }
   step(.4);g.render=()=>{};
   try{
    g.city.weather.restore({time:12});if(!g.weapons.holstered)I.tap('holster');step(.55);
    const start=sub.mouths.find(m=>m.id==='relay-rustaveli').pos.clone();
    start.z-=3;start.y=u.ground(start.x,start.z)+.08;P.teleport(start);step(.55);
    await shot('street',-909,-817,-.28);
    go(-909,-786);go(-885,-786);go(-885,-774);
    await shot('door',-904,-774);
    go(-894,-774);go(-894,-772);go(-904,-772);go(-904,-776);
    await shot('nave',-904,-740,.04);
    go(-904,-760);await shot('ward',-914,-760);
    go(-904,-748);go(-909.5,-748);go(-909.5,-745.5);
    go(-914,-745.5);go(-914,-743);
    await shot('breaker',-914,-740,-.09);
    go(-914,-745.5);go(-909.5,-745.5);go(-909.5,-748);
    go(-893,-748);go(-893,-760);
    await shot('soda',-891,-760,-.22);
    go(-893,-746);await shot('south',-904,-748);
    go(-885,-746);
    return {walk,shots,errors:g.errors,alive:P.alive,inside:sub.covers(P.pos.x,P.pos.y,P.pos.z),
     soda:!!g.scene.getObjectByName('SodaMachine'),breaker:!!g.scene.getObjectByName('Shelter breaker panel')}
   }finally{g.render=draw;I.clear()}
  });
  for(const [k,v] of Object.entries(r.shots))writeFileSync(dir+'/'+k+'.jpg',Buffer.from(v,'base64'));
  delete r.shots;console.log(r);writeFileSync(dir+'/walk.json',JSON.stringify(r,null,2));
  assert.deepEqual(r.errors,[]);assert.ok(r.alive&&r.inside&&r.soda&&r.breaker)
 }finally{await close()}
}
