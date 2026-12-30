// node tools/gpu.mjs tools/test-vehicle-seats.mjs
// Live convoy. Only the two rear passengers and pose cues are staged.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'vehicle-seats',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...p)=>new T.Vector3(...p),cam=g.camera;
  if(g.errors.length)return {errors:g.errors};
  g.weapons.enemyFire=()=>{};g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(1);
  const [apc,truck]=g.city.life.traffic;
  g.player.godMode=true;
  const view=g.renderer.domElement,w=720,h=Math.round(w*view.height/view.width),canvas=document.createElement('canvas');
  canvas.width=w*2;canvas.height=h*3;const ctx=canvas.getContext('2d'),hits=[],covers=[];
  const near=a=>{
   a.stop=60;const q=a.mesh.localToWorld(V(3.3,0,1.6));q.y=g.world.groundAt(q.x,q.z)+.05;
   g.player.teleport(q,0);g.step(.25);a.mesh.updateWorldMatrix(true,true);
   const seats=[];
   a.mesh.traverse(o=>{if(o.isGroup&&o.userData.seat!==undefined)seats.push(o)});
   if(seats.length!==2||!seats.every(s=>s.children[0]?.isSkinnedMesh))throw Error('Expected two seated actors in '+a.id);
   for(const seat of seats){
    const head=seat.localToWorld(V(0,.63,0));
    const shift=(a===apc?V(.4,.8,6):V(Math.sign(seat.position.x)*2.2,0,.05)).applyQuaternion(a.mesh.quaternion);
    const ray=(point,d)=>new T.Raycaster(point.clone().add(d),d.clone().normalize().negate()).intersectObject(a.mesh,true).find(h=>h.object.visible&&!h.object.userData.inactive);
    const hit=ray(head,shift);
    hits.push([a.id,seat.userData.seat,hit?.object.userData.seat,hit?.point.distanceTo(head)]);
    const waist=seat.localToWorld(V(0,.06,0)),side=V(seat.position.x<0?-3:3,0,0).applyQuaternion(a.mesh.quaternion);
    covers.push(ray(waist,side)?.object.userData.seat===undefined)
   }
   return seats
  };
  let n=0;
  function pic(a,from,to){
   cam.position.copy(a.mesh.localToWorld(V(...from)));cam.lookAt(a.mesh.localToWorld(V(...to)));cam.fov=46;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   g.cine.post.cut=true;for(let k=0;k<4;k++)g.render(.016);
   ctx.drawImage(view,n%2*w,Math.floor(n/2)*h,w,h);n++
  }
  near(apc);pic(apc,[2.8,3.2,4],[.2,2.2,1.45]);pic(apc,[.7,3,2.4],[0,2.52,.8]);
  const cab=near(truck);
  pic(truck,[1.3,2.65,3.6],[0,2.2,1.2]);pic(truck,[2.3,2.43,1.7],[.45,2.2,1.13]);
  cab[1].board();for(const seat of cab)seat.tick(.1,true);
  pic(truck,[-2.4,2.42,1.6],[-.45,2.18,1.13]);
  truck.mesh.getObjectByName('Rolled rear curtain').scale.y=.065;
  const t=g.city.life.transport;
  const load=()=>truck.mesh.children.filter(s=>s.userData.rider);
  t.restore({stop:0,manifest:[{id:'bench-a',type:'rifleman'},{id:'bench-b',type:'heavy'}]});
  for(const seat of load())seat.tick(.1);
  pic(truck,[0,2.33,-4.7],[0,2.09,-2.45]);
  const initial=load().map(s=>[s.userData.rider,s.position.x,s.children[0]?.isSkinnedMesh]);
  const from=truck.mesh.localToWorld(V(-.52,2.46,-4.6)),dir=truck.mesh.localToWorld(V(-.52,2.46,-2.44)).sub(from).normalize();
  const hull=truck.health;
  for(let i=0;i<2&&t.manifest.length===2;i++){
   const h=g.vehicles.raycast(from,dir,5);if(h)g.bus.emit('impact',h)
  }
  const rear={initial,survivors:load().map(s=>[s.userData.rider,s.position.x]),intact:truck.health===hull};
  // Cycle the actual binocular controls. Keep the test subject and a
  // matching infantry reference at the same 53 m optical distance
  // independently of the current street or the camera collision volume.
  const optics=[],foot=g.actors.spawn('rifleman',{variant:2}),draw=g.render;
  g.render=()=>{};
  for(const input of [null,'binoculars','aim','aim']){
   if(input)g.input.tap(input);
   g.step(.65);
   const seat=cab[0],at=seat.getWorldPosition(V()),eye=cam.position.clone();
   cam.position.copy(at).add(V(0,0,53));foot.root.position.copy(at);
   seat.tick(1/120);g.actors.update(1/120);
   optics.push({zoom:g.player.binoculars?g.player.binocZoom:1,lod:foot.lod,
    same:seat.children[0].geometry===foot.mesh.geometry,skinned:!!seat.children[0].isSkinnedMesh});
   cam.position.copy(eye)
  }
  foot.dispose();g.render=draw;
  return {rear,optics,image:canvas.toDataURL('image/jpeg',.95).split(',')[1],errors:g.errors,hits,covers}
 });
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 mkdirSync('shots',{recursive:true});writeFileSync('shots/vehicle-seats.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.rear,{initial:[['bench-a',-.52,true],['bench-b',.52,true]],survivors:[['bench-b',.52]],intact:true});
 assert.deepEqual(r.optics.map(o=>[o.zoom,o.lod,o.same,o.skinned]),[
  [1,2,false,false],[2.5,1,true,true],[4,1,true,true],[7,0,true,true]
 ]);
 assert.ok(r.hits.every(([,i,seat,d])=>i===seat&&d<.25));assert.ok(r.covers.every(Boolean))
}finally{await close()}
