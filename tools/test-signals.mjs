// Brake and reversing lamps in the city at night: what driving sets, and how it looks from the road behind.
// node tools/gpu.mjs tools/test-signals.mjs   -> shots/veh-028/live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'signals',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={cars:{}},gy=(x,z)=>g.world.groundAt(x,z);if(g.errors.length)return{errors:g.errors};
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=720,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*4;const c=cv.getContext('2d');let n=0;
  const pic=keep=>{for(let i=0;i<8;i++){keep?.();g.render(.016)}c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03); // drawn frames first: the weapon shaders warm up in them
  for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const q=g.city.weather;q.advance((23-q.hour+24)%24);step(2);
  const lane=g.world.uptown.lanes[0],[ax,az]=lane.points[1],[bx,bz]=lane.points[2];
  for(const paint of ['sedan','compact','shuttle']){
   const s=o.cars[paint]={},k=S.adopt({id:'sig-'+paint,paint,pos:V(ax,gy(ax,az)+.7,az),yaw:Math.atan2(ax-bx,az-bz)}),l=()=>{const {brake,back}=S.lights(k);return [brake,back]},lv=()=>[...k.lamps.level];
   P.teleport(k.body.world(V(-2,0,.3),V()));step(.4);s.enter=S.driver.enter(k);step(.4);const states=[];
   s.idle=l();states.push(lv());I.set('forward',true);step(1.6);I.set('forward',false);s.drive=l();
   I.set('back',true);step(.1);s.brake=l();states.push(lv());step(2.6);s.reverse=l();states.push(lv());s.kmh=+(k.body.fwd*3.6).toFixed(1);
   if(paint==='sedan'){P.yaw=Math.atan2(k.body.B.x,k.body.B.z)+2.75;P.pitch=-.12}
   I.set('back',false);I.set('forward',true);step(.1);s.stopping=l();I.set('forward',false);I.set('jump',true);step(1.2);I.set('jump',false);S.driver.leave({force:true});step(.2);s.left=l();
   const at=k.view.root.localToWorld(V(1.6,0,paint==='shuttle'?12:9));P.teleport(at.setY(gy(at.x,at.z)+.04));look(k.view.root.localToWorld(V(0,.1,2)));step(.05);
   for(const v of states)pic(()=>k.lamps.set({head:v[0],rear:v[1],back:v[6]}));
   k.lamps.set({});S.cars.splice(S.cars.indexOf(k),1);k.view.root.removeFromParent()
  }
  // traffic pulling up in front of him
  const a=g.city.life.traffic.find(q=>q.id==='taxi')||g.city.life.traffic.at(-1),m=a.mesh,behind=()=>{const e=m.localToWorld(V(1.4,0,-9));P.teleport(e.setY(gy(e.x,e.z)+.04));look(m.localToWorld(V(0,.7,-1)))};
  a.stop=0;behind();step(1.5);let i=0;while(a.lamps.braking&&i++<40){behind();step(.25)}behind();step(1/60);o.cruise=[+a.speed.toFixed(1),a.lamps.level[5]];pic();
  a.stop=6;step(.3);behind();step(1/60);o.stop=[+a.speed.toFixed(1),a.lamps.level[5],a.lamps.level[7]];pic();
  o.calls=g.renderer.info.render.calls;
  return{image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/veh-028',{recursive:true});fs.writeFileSync('shots/veh-028/live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);
 for(const [k,s] of Object.entries(r.cars)){assert.ok(s.enter,k);assert.deepEqual([s.idle,s.drive,s.brake,s.reverse,s.stopping,s.left],[[0,0],[0,0],[1,0],[0,1],[1,0],[0,0]],k);assert.ok(s.kmh<-2,k)}
 assert.equal(r.cruise[1],0);assert.deepEqual(r.stop.slice(1),[1,1])
}finally{await close()}
