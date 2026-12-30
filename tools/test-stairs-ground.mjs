// node tools/gpu.mjs tools/test-stairs-ground.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out='shots/benchmark/stairs-fixed'+(process.env.WW_PACKAGED==='1'?'-packaged':'');
mkdirSync(out,{recursive:true});
for(const mode of ['campaign','replay']){
 const {app,p,close}=await open({page:'?mission=stairs&hold=1&auto=1'+(mode==='campaign'?'&city=1&survey=1':''),tag:'stairs-ground',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
  await p.waitForTimeout(300);
  const info=await p.evaluate(()=>{
   const g=__game,P=g.player;
   for(let i=0;i<30;i++)g.step(1/60);
   if(!g.weapons.holstered)g.input.tap('holster');
   g.step(.8);
   return {mission:g.mission.id,replay:g.replayId,pos:P.pos.toArray(),yaw:P.yaw,errors:g.errors}
  });
  console.log(mode,info);
  assert.deepEqual(info.errors,[]);
  assert.equal(info.mission,'stairs');
  assert.equal(info.replay,mode==='campaign'?null:'stairs');
  for(const [name,x,z,yaw,pitch] of [['north',null,null,-.42,-.48],['below',-452,-177,Math.PI,-.15],['wall',-446,-173,Math.PI,-.10],['approach',-455,-172,-Math.PI/2,-.45]]){
   const {data,...result}=await p.evaluate(({x,z,yaw,pitch})=>{
    const g=__game,{player:P,physics:ph,world:w,THREE:T}=g;
    if(x!=null)P.teleport(new T.Vector3(x,w.groundAt(x,z)+.12,z),yaw);
    if(yaw!=null)P.yaw=yaw;P.pitch=pitch;
    g.step(.33);
    for(let i=0;i<6;i++)g.render(1/60);
    const ray=new T.Raycaster(),hits=[];
    for(const u of [-.55,0,.55]){
     ray.setFromCamera({x:u,y:-.12},g.camera);
     const h=ph.raycast(ray.ray.origin,ray.ray.direction,35);
     hits.push(h&&[h.surface,...h.point.toArray().map(n=>+n.toFixed(2)),h.part]);
    }
    return {pos:P.pos.toArray(),hits,data:g.renderer.domElement.toDataURL('image/jpeg',.94),errors:g.errors}
   },{x,z,yaw,pitch});
   console.log(mode,name,JSON.stringify(result));assert.deepEqual(result.errors,[]);
   writeFileSync(out+'/'+mode+'-'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  }
  const road=await p.evaluate(()=>{
   const g=__game,P=g.player,ph=g.physics;
   const cast=(x,z,dx,dy,dz)=>{const h=ph.raycast(new g.THREE.Vector3(x,g.world.groundAt(x,z)+1.1,z),new g.THREE.Vector3(dx,dy,dz),18);
    return h&&[h.surface,...h.point.toArray()]};
   const west=cast(-455,-172,-1,0,0),south=cast(-446,-166,0,0,1);
   const trace=[];
   g.input.set('forward',true);
   for(let i=0;i<10;i++){
    g.step(.2);
    trace.push({x:P.pos.x,z:P.pos.z,y:P.pos.y,ground:g.world.groundAt(P.pos.x,P.pos.z),floor:cast(P.pos.x,P.pos.z,0,-1,0),alive:P.alive})
   }
   g.input.clear();
   // Move uphill through the old foundation, then meet the real house.
   P.teleport(new g.THREE.Vector3(-446,g.world.groundAt(-446,-177)+.1,-177),Math.PI);
   g.step(.3);
   const uphill=[];
   g.input.set('forward',true);
   for(let i=0;i<16;i++){
    g.step(.2);
    uphill.push([P.pos.x,P.pos.y,P.pos.z,P.pos.y-g.world.groundAt(P.pos.x,P.pos.z)])
   }
   g.input.clear();
   return {west,south,trace,uphill,errors:g.errors}
  });
  console.log(mode,JSON.stringify(road));assert.deepEqual(road.errors,[]);
  assert.ok(road.trace.at(-1).x>-448,'walk into replaced footprint 1063');
  for(const q of road.trace){
   assert.ok(q.alive&&q.floor&&Math.abs(q.y-q.ground)<.25);
   assert.ok(Math.abs(q.floor[2]-q.ground)<.05)
  }
  const end=road.uphill.at(-1);
  assert.ok(road.uphill.every(q=>Math.abs(q[3])<.22),'solid uphill footing');
  assert.ok(end[2]>-165.4&&end[2]<road.south[3],'only the visible house stops the uphill walk');
  assert.ok(road.west&&Math.abs(road.west[1]+457.4)<1.2,'apartment 1054 still solid');
  assert.ok(road.south&&Math.abs(road.south[3]+164)<1.2,'detached house 1059 still solid');
 }finally{await close()}
}
