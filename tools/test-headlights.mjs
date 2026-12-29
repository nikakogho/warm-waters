// Headlights shot out in the city at night with a real pistol: his own car, then one in traffic. Beam, save, repair.
// node tools/gpu.mjs tools/test-headlights.mjs   -> shots/veh-029/live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'headlights',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={heard:[],events:[]},gy=(x,z)=>g.world.groundAt(x,z);if(g.errors.length)return{errors:g.errors};
  const {saveCars,restoreCars}=await import('./src/city/garage.js');
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=720,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*3;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const q=g.city.weather;q.advance((23-q.hour+24)%24);step(2);
  g.bus.on('vehicle:headlight',e=>o.events.push([e.lost,e.blind,e.by]));const noise=g.ai.noise;g.ai.noise=function(a,r,k){if(k==='glass')o.heard.push(r);return noise.apply(this,arguments)};
  const beam=()=>+g.scene.getObjectByName('Campaign dipped headlights').intensity.toFixed(1);
  // aim down the sights and fire until the lamp goes, at most four rounds
  const shoot=(at,done)=>{I.set('aim',true);let i=0;for(;i<4&&!done();i++){look(at());step(.6);look(at());step(1/60);I.set('fire',true);step(.05);I.set('fire',false);step(.35)}I.set('aim',false);step(.4);return i};
  const lane=g.world.uptown.lanes[0],[ax,az]=lane.points[1],[bx,bz]=lane.points[2],k=S.adopt({id:'lamps',paint:'sedan',pos:V(ax,gy(ax,az)+.7,az),yaw:Math.atan2(ax-bx,az-bz)});step(.5);
  const front=()=>{const e=k.view.root.localToWorld(V(.6,0,-9));P.teleport(e.setY(gy(e.x,e.z)+.04));k.running=true;look(k.view.root.localToWorld(V(0,.1,-2)));step(.1)};
  const drive=()=>{P.teleport(k.body.world(V(-2,0,.3),V()));step(.3);const ok=S.driver.enter(k);step(.4);P.yaw=Math.atan2(k.body.B.x,k.body.B.z);P.pitch=-.1;step(1/60);const v=[ok,beam(),S.lights(k).head,S.lights(k).lit];pic();S.driver.leave({force:true});step(.2);return v};
  const heads=k.lampSpec.filter(l=>l.role==='head'),lens=s=>()=>k.view.root.localToWorld(V(...['x','y','z'].map(a=>heads.find(l=>Math.sign(l.x)===s)[a])));
  o.drive=[drive()];front();pic();const hull=k.health;
  o.shots=[shoot(lens(-1),()=>k.blind&1)];o.one=k.blind;o.hull=k.health<hull;k.running=true;look(k.view.root.localToWorld(V(0,.1,-2)));step(.05);pic();o.drive.push(drive());front();
  o.shots.push(shoot(lens(1),()=>k.blind===3));o.both=k.blind;k.running=true;look(k.view.root.localToWorld(V(0,.1,-2)));step(.05);pic();o.drive.push(drive());
  // what a checkpoint keeps, then the garage
  const saved=JSON.parse(JSON.stringify(saveCars([k],1)));o.saved=saved[0].lamps;k.blind=0;restoreCars([k],saved);step(.1);o.loaded=k.blind;
  S.overhaul(k);k.running=true;step(.1);o.mended=[k.blind,S.lights(k).head>0];o.after=saveCars([k],1)[0].lamps??null;
  k.running=false;S.cars.splice(S.cars.indexOf(k),1);k.view.root.removeFromParent();
  // traffic
  const a=g.city.life.traffic.find(q=>q.id==='compact'),m=a.mesh,ahead=()=>{const e=m.localToWorld(V(.5,0,9));P.teleport(e.setY(gy(e.x,e.z)+.04));look(m.localToWorld(V(0,.7,2)))};
  a.stop=60;for(let i=0;i<8;i++){ahead();step(.4)}pic();
  const at=()=>{const l=m.geometry.userData.lamps.find(l=>l.role==='head'&&l.x>0);return m.localToWorld(V(l.x,l.y,l.z))},hp=a.health;
  o.traffic=[shoot(at,()=>a.blind),a.blind,a.health<hp,a.wreck];a.stop=60;ahead();step(.1);pic();
  const s=JSON.parse(JSON.stringify(g.city.life.snapshot()));o.trafficSaved=s.traffic.map(q=>q.lamps??0);a.blind=0;g.city.life.restore(s);step(.1);o.trafficLoaded=a.blind;
  return{image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/veh-029',{recursive:true});fs.writeFileSync('shots/veh-029/live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.deepEqual([r.one,r.both,r.saved,r.loaded,r.after],[1,3,3,3,null]);assert.ok(r.hull);assert.deepEqual(r.mended,[0,true]);
 const [a,b,c]=r.drive;assert.ok(a[0]&&a[1]>100&&Math.abs(b[1]-a[1]/2)<1&&c[1]===0&&c[3]>.9);assert.deepEqual(r.events.map(e=>e[2]),['player','player']);
 assert.equal(r.traffic[1],1);assert.ok(r.traffic[2]&&!r.traffic[3]);assert.equal(r.trafficLoaded,1);assert.ok(r.heard.filter(v=>v===10).length>=3)
}finally{await close()}
