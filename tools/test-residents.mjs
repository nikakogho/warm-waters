import {open} from './lib/open.mjs';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'neighbours',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,320))}); await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:90000});console.log(await p.evaluate(()=>({ready:window.__game.ready,errors:window.__game.errors})));
 const {png,...result}=await p.evaluate(async()=>{
  const g=window.__game,{player:P}=g,V=(x,y,z)=>new g.THREE.Vector3(x,y,z);
  const r=g.city.residents;

  if(!r)throw Error('Missing campaign residents');
  if(g.city.weather?.advance)g.city.weather.advance((34-g.city.weather.hour)%24);
  const step=seconds=>{g.step(seconds);};
  const k=r.people.find(q=>q.id==='n1'),n=r.people.find(q=>q.id==='n5');
  if(!k||!n)throw Error('Missing neighbourhood '+r.people.map(q=>q.id).join(','));
  const canvas=document.createElement('canvas'),view=g.renderer.domElement;
  canvas.width=1024;canvas.height=288;
  const c=canvas.getContext('2d');
  step(.4);
  const place=(x,z,a,b,i)=>{
   P.teleport(V(x,g.world.groundAt(x,z)+.06,z),Math.atan2(x-a,z-b));
   P.pitch=-.17;step(.9);
   for(let j=0;j<6;j++)g.render(1/60);
   c.drawImage(view,i*512,0,512,288)
  };
  place(-342.5,-513,-342.5,-517,0);
  const vera=r.people.filter(q=>q.actor).length;
  const walker=r.people.find(q=>q.track&&q.actor);
  g.bus.emit('shot',{pos:walker.pos.clone(),by:'enemy'});step(.15);
  const panic=walker.fear;
  const spot=[V(0,0,1),V(1,0,0),V(-1,0,0),V(0,0,-1)].map(d=>g.nav.nearest(k.pos.clone().add(d),2)).find(n=>n&&Math.hypot(n.x-k.pos.x,n.z-k.pos.z)>.9&&Math.abs(n.y-k.pos.y)<1&&g.physics.lineOfSight(V(n.x,n.y+1.5,n.z),k.pos.clone().add(V(0,1.4,0))));
  place(spot.x,spot.z,k.pos.x,k.pos.z,1);
  const before=P.medkits,prompt=P.promptText;
  g.input.tap('interact');step(.25);
  return {png:canvas.toDataURL('image/png').split(',')[1],count:r.people.length,vera,panic,prompt,before,after:P.medkits,helped:r.snapshot().helped,errors:g.errors}
 });
 console.log(result);
 fs.writeFileSync(tmpdir()+'/ww-neighbours.png',Buffer.from(png,'base64'));
 assert.deepEqual(result.errors,[]);
 assert.ok(result.count>=25&&result.vera>=3&&result.panic>0);
 assert.ok(result.after===result.before-1&&result.helped.includes('n1'))
}finally{await close()}
