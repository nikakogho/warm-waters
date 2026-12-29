// The whole loaded city, with its real collision: a saloon's body along every road and lane both ways, then the player's own car
// under W A S D from Betlemi past the end of Sololaki and back, with crash damage on.
// node tools/gpu.mjs tools/test-road-bumps.mjs   -> shots/road-bumps/*.jpg (red: the solid, undrawn houses that used to stand there)
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {standing,drive} from './lib/road-bumps.mjs';
import {roadTest} from './survey-driver.mjs';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'bumps',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 const {images,...r}=await p.evaluate(async({standingSrc,driveSrc,testSrc})=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={},images={};if(g.errors.length)return {errors:g.errors};
  const base='app://game/src/',[{Body},{variants},town,{default:MAP},{retire}]=await Promise.all(['vehicles/body.js','vehicles/transport.js','world/maps/old-town-road.js','world/maps/city.js','city/capture.js'].map(f=>import(base+f)));
  const standing=(0,eval)('('+standingSrc+')'),drive=(0,eval)('('+driveSrc+')'),roadTest=(0,eval)('('+testSrc+')');
  for(let i=0;i<6;i++)g.step(.03,.03);
  const u=g.world.uptown,G=g.world.geo,start=(x,z)=>u.ground(x,z)??G.heightAt(x,z),ph=g.physics,kit={ph,V:T.Vector3,Box:T.Box3,Body};
  const seen=id=>/^metal#door-(parked|army)-/.test(id),north=q=>q.slice(Math.max(0,q.findIndex(v=>v[1]<-186)));
  // 1. everything there is
  const t0=performance.now(),city=[...u.roads.map((q,i)=>['avenue '+i,north(q),6.5,[-3,3]]),...u.lanes.map(l=>[l.label,l.points,4.1,[-2.1,2.1]])];
  o.standing=[];o.steps=[];o.hits=[];o.km=0;o.runs=0;
  for(const [name,q,half,offs] of city){const s=standing(kit,q,half,{start,ignore:seen});o.standing.push(...s.found.map(f=>({name,...f})));o.steps.push(...s.steps.map(f=>({name,...f})));
   for(const kind of ['sedan','scout','bus','truck'])for(const v of [12,20])for(const off of offs)for(const w of [q,[...q].reverse()]){const d=drive(kit,w,off,variants[kind],v,{start,ignore:seen});o.km+=d.km;o.runs++;o.hits.push(...d.hits.map(h=>({name,kind,...h})))}}
  // the lanes of the old town are 2.8 m wide between the houses: what one knocks there is a wall one sees, so only real crashes count
  const [main,west]=town.CITY_LANES;o.old=[];for(const [name,q] of [['Betlemi',main],['Sololaki',[...west,...north(u.roads[0]).slice(0,30)]]])for(const w of [q,[...q].reverse()]){const d=drive(kit,w,0,variants.sedan,9,{start,soft:7,ignore:seen});o.km+=d.km;o.old.push(...d.hits.map(h=>({name,...h})))}
  o.km=Math.round(o.km);o.ms=Math.round(performance.now()-t0);
  // 2. the player's own car
  for(const a of g.city.life.traffic)retire(a);for(const e of [...g.ai.enemies])if(e.actor?.root)e.actor.root.visible=false;g.ai.enemies.length=0;
  g.city.weather?.advance?.((13-g.city.weather.hour+24)%24);
  const quiet=t=>{const q=g.render;g.render=()=>{};g.step(t,1/60);g.render=q},car=S.cars.find(k=>!k.wreck&&k.m.paint==='sedan')||S.cars.find(k=>!k.wreck);
  const line=[...west,...north(u.roads[0]).slice(0,38)];
  const place=()=>{const [x,z]=line[0],[a,b]=line[1];if(P.mode==='drive')S.driver.leave({force:true});const y=start(x,z);car.body.place(V(x,y+.64,z),Math.atan2(x-a,z-b));P.teleport(V(x+1,y+.1,z));quiet(.05);S.driver.enter(car);car.body.wake()};
  for(const k of S.cars)if(k!==car)k.body.place(V(-300,60,60+S.cars.indexOf(k)*8),0);   // the ones that stand about are in plain view
  o.cars=S.cars.map(k=>[k.id,k.m.paint,Math.round(k.body.pos.x),Math.round(k.body.pos.z)]);place();o.mode=P.mode;o.car=car.m.paint;const h0=car.health;o.drive=[];
  const pic=name=>{for(let i=0;i<10;i++)g.render(.016);const v=g.renderer.domElement,c=document.createElement('canvas');c.width=1280;c.height=Math.round(1280*v.height/v.width);c.getContext('2d').drawImage(v,0,0,c.width,c.height);images[name]=c.toDataURL('image/jpeg',.9).split(',')[1]};
  for(const way of [1,-1]){   // on the right, as one drives here
   const mid=way>0?line:[...line].reverse(),q=mid.map(([x,z],i)=>{const [a,b]=mid[Math.max(0,i-1)],[c,d]=mid[Math.min(mid.length-1,i+1)],l=Math.hypot(c-a,d-b),r=z<-192?3:0;return [x-(d-b)/l*r,z+(c-a)/l*r]}),test=roadTest(q,[],{through:true});
   if(way<0){const [x,z]=q[0],[a,b]=q[1];car.body.place(V(x,start(x,z)+.64,z),Math.atan2(x-a,z-b));car.body.wake()}
   let err=null,shot=false,hit=0,last=car.health;const lost=[];
   for(let i=0;i<9000;i++){let a;try{a=test.action(car.body)}catch(e){err=e.message;break}if(!a)break;for(const k of ['forward','back','left','right'])I.set(k,a[k]);quiet(1/60-1e-6);if(car.health<last){lost.push([+car.body.pos.x.toFixed(1),+car.body.pos.z.toFixed(1),+(last-car.health).toFixed(1),...car.body.hitN.toArray().map(q=>+q.toFixed(2))]);last=car.health}hit=Math.max(hit,car.body.hitV);if(!shot&&way>0&&car.body.pos.x<-462){shot=true;pic('drive')}}
   for(const k of ['forward','back','left','right'])I.set(k,false);const s=test.stats();o.drive.push({err,driven:Math.round(s.driven),peak:+s.peak.toFixed(1),hull:+(h0-car.health).toFixed(1),hit:+hit.toFixed(1),lost})
  }
  if(P.mode==='drive')S.driver.leave({force:true});quiet(.2);
  // 3. looked at, with and without the solids that used to be there
  const old=new T.Group(),red=new T.MeshBasicMaterial({color:0xff2010,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});
  for(const b of G.blds.filter(b=>town.replaced(MAP,b.c,true)&&b.poly.some(([x,z])=>u.distance(x,z)<15))){const ys=b.poly.map(q=>G.heightAt(...q)),lo=Math.min(...ys),hi=Math.max(...ys)+3.2*(b.floors||2);
   if(!b.poly.some((q,i)=>{const w=b.poly[(i+1)%b.poly.length];return [0,.25,.5,.75].some(t=>q[1]+(w[1]-q[1])*t>MAP.lid[2]&&q[0]+(w[0]-q[0])*t>MAP.lid[0])}))continue;
   const s=new T.Shape(b.poly.map(q=>new T.Vector2(q[0],-q[1])));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:hi-lo,bevelEnabled:false}).rotateX(-Math.PI/2),red);m.position.y=lo;old.add(m)}
  o.ghosts=old.children.length;P.godMode=true;
  for(const [name,[x,z],[a,b]] of [['mouth',[-398,-184],[-440,-196]],['bend',[-464,-212],[-502,-209]],['west',[-526,-207],[-485,-212]],['house',[-425,-190],[-408,-179]]]){
   P.teleport(V(x,start(x,z)+.05,z));quiet(.1);const e=P.eye(),d=V(a,start(a,b)+1.6,b).sub(e);P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));quiet(.4);pic(name);g.scene.add(old);pic(name+'-before');g.scene.remove(old)}
  return {images,errors:g.errors.map(String),...o}
 },{standingSrc:standing.toString(),driveSrc:drive.toString(),testSrc:roadTest.toString()});
 fs.mkdirSync('shots/road-bumps',{recursive:true});for(const [k,v] of Object.entries(images||{}))fs.writeFileSync('shots/road-bumps/'+k+'.jpg',Buffer.from(v,'base64'));
 console.log(JSON.stringify({...r,hits:r.hits?.length,steps:r.steps?.length}));if(r.hits?.length)console.log(JSON.stringify(r.hits.sort((a,b)=>b.hit-a.hit).slice(0,20)));if(r.steps?.length)console.log(JSON.stringify(r.steps.slice(0,10)));
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.standing,[],'something stands on the asphalt');assert.deepEqual(r.steps,[]);
 assert.deepEqual(r.hits.filter(h=>h.hit>3||h.stuck&&h.why!=='off the road'),[])   // a lorry that runs wide in a hairpin has hit nothing
 assert.deepEqual(r.old,[]);assert.ok(r.km>100);
 assert.equal(r.mode,'drive');for(const d of r.drive){assert.equal(d.err,null);assert.ok(d.driven>300&&d.peak>10&&d.hull===0&&d.hit<3,JSON.stringify(d))}
 console.log('ROAD BUMPS OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,1500));process.exitCode=1}finally{await close()}
