// Staged exposure and save check from a fixed street view.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'weather',args:['--ww-hidden','--mute-audio']});
try{
 const failures=[];
 p.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(-1100))});
 p.on('pageerror',e=>failures.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:120000});
 const {png,errors,checks}=await p.evaluate(async()=>{
  const g=window.__game;
  if(!g.city.weather){
   const {installWeather}=await import('/src/city/weather.js');
   const update=g.city.update;
   g.city.weather=installWeather(g);
   g.city.update=dt=>{update(dt);g.city.weather.update(dt)}
  }
  const w=g.city.weather,canvas=document.createElement('canvas'),view=g.renderer.domElement;
  canvas.width=1080;canvas.height=656;
  const c=canvas.getContext('2d');c.fillStyle='#17181d';c.fillRect(0,0,1080,656);c.fillStyle='white';c.font='15px system-ui';
  const checks=[];
  g.step(1.2);
  g.player.teleport(new g.THREE.Vector3(-306,10.01,-385),Math.atan2(-6,34));
  g.player.pitch=.10;
  g.step(.4);
  for(const [i,t] of [6.85,9.4,18.8,23.5].entries()){
   w.restore({time:t});g.cine.post.cut=true;
   g.step(.45,1/60);
   for(let j=0;j<4;j++)g.render(1/60);
   const x=i%2*540,y=Math.floor(i/2)*328;
   c.drawImage(view,x,y,540,303);c.fillText(['Dawn','Rain','Sunset','Night'][i],x+12,y+321);
   const pixels=c.getImageData(x,y,540,303).data;
   let sum=0;for(let k=0;k<pixels.length;k+=4)sum+=pixels[k+1];
   checks.push({hour:w.hour,rain:w.rainfall,lit:g.player.lit,avg:sum/540/303})
  }
  const s=w.snapshot();w.advance(8);
  if(Math.abs(w.hour-7.5)>.05)throw Error('Bad rest');
  w.restore(s);if(w.hour!==s.time)throw Error('Bad restore');
  return {png:canvas.toDataURL('image/png').split(',')[1],errors:g.errors,checks}
 });
 console.table(checks);fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/weather.png',Buffer.from(png,'base64'));
 assert.deepEqual(errors,[]);assert.deepEqual(failures.slice(0,2),[]);
 assert.ok(checks[0].lit<0&&checks[1].rain>.95&&checks[3].lit>=0&&checks[3].avg<checks[0].avg*.83);
}finally{await close()}
