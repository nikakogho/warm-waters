import {open} from './lib/open.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'peopleStreet',args:['--ww-hidden','--mute-audio']});
try {
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,u=g.world.uptown;
  const {pavementWalks,footCrossings}=await import('./src/city/survey-life.js');
  const walks=pavementWalks(u),crossings=footCrossings(u,walks);
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=660,h=Math.round(w*view.height/view.width);
  canvas.width=w*2;canvas.height=h*2;const c=canvas.getContext('2d');
  g.step(.8);
  // Prewarm spans two rendered frames. One long simulation step only draws once.
  g.step(.04);g.step(.04);
  if(!g.weapons.holstered)g.input.tap('holster');g.step(.5);
  if(!g.weapons.holstered)throw Error('Holster failed after weapon warm-up');
  g.city.weather.advance(11-g.city.weather.hour);
  const stage=(x,z,tx,tz)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),Math.atan2(x-tx,z-tz));
   g.player.pitch=-.115
  };
  const shot=(i,t)=>{
   for(let elapsed=0;elapsed<t;elapsed+=.2)g.step(.2,1/60);
   g.render(1/60);c.drawImage(view,i%2*w,Math.floor(i/2)*h,w,h)
  };
  const a=walks.find(q=>q.pair&&q.seed%13<=1&&q.span>20&&q.z< -580&&Math.min(q.phase,2*q.span-q.phase)>9);
  const d=Math.min(a.phase,2*a.span-a.phase)+(a.phase>a.span?-1:1)*(2+a.seed%13)*(1.14+(a.seed%5)*.09);
  const x=a.x+a.dx*d,z=a.z+a.dz*d;
  stage(x+a.dx*4.1,z+a.dz*4.1,x,z);shot(0,4.3);shot(1,3.7);
  g.bus.emit('shot',{pos:g.player.eye(),by:'enemy',dir:new g.THREE.Vector3(0,0,-1)});
  shot(2,1);
  let crossing=null;
  for(const b of [...crossings].reverse()){
   if(crossing)break;
   stage(b.x+b.dx*10+b.dz*5,b.z+b.dz*10-b.dx*5,b.x+b.dx*10,b.z+b.dz*10);
   const draw=g.render;
   try{
    g.render=()=>{};
    for(let j=0;j<100;j++){
     g.step(.25,1/60);
     const actor=[...g.actors.list].find(({root:r})=>{
      const x=r.position.x-b.x,z=r.position.z-b.z,d=x*b.dx+z*b.dz;
      return r.visible&&Math.abs(x*b.dz-z*b.dx)<.15&&d>8.8&&d<13
     });
     if(actor){
      crossing={seed:b.seed,pos:actor.root.position.toArray(),time:j*.25};break
     }
    }
   }finally{g.render=draw}
  }
  shot(3,.25);
  return {image:canvas.toDataURL('image/jpeg',.92).split(',')[1],pair:a,crossing,hour:g.city.weather.hour,stowed:g.weapons.holstered,walks:walks.length,crossings:crossings.length,errors:g.errors}
 });
 const {image,...stats}=result;
 console.log(stats,errors);mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/survey-people.jpg',Buffer.from(image,'base64'));
 assert.ok(stats.crossing);assert.deepEqual(stats.errors,[]);assert.deepEqual(errors,[])
}finally{await close()}
