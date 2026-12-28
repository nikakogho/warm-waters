import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

globalThis.location={search:'?city=1'};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})})};
const {buildFunicular,installFunicular}=await import('../src/city/funicular.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {Physics}=await import('../src/core/physics.js');
const {Motor}=await import('../src/player/motor.js');
const v=(x,y,z)=>new T.Vector3(x,y,z);
function ground(x,z){return 19+21*T.MathUtils.clamp((z+463)/119,0,1)}
function train(){
 const scene=new T.Scene(),offers=[],handlers={};
 let allowed=true,use=false;
 const player={pos:v(-431,23,-449),pitch:0,yaw:Math.PI,vel:v(0,0,0),mode:'walk',grounded:true,
  _:{move:{setCrouch:()=>true}},teleport(to){this.pos.copy(to);this.mode='walk';this.grounded=true},
  addInteractable(q){offers.push(q)}};
 const city=installFunicular({player,scene,world:{groundAt:ground,materials:{}},state:'playing',canTravel:()=>allowed,
  input:{pressed:()=>use},ui:{prompt(){},toast(){}},bus:{on(k,f){handlers[k]=f},emit(){}}});
 handlers.reset();
 return {city,player,offers,cars:scene.children.filter(c=>c.isGroup),
  tick(n){for(let i=0;i<n;i++)city.update(1/60)},allow(on){allowed=on},leave(){use=true;this.tick(65);use=false}}
}
test('physical ramps extend to both fare posts on foot',()=>{
 const C=new Colliders(),B=new Batch();
 buildFunicular(B,C,ground);
 const ph=new Physics();ph.build(C.build());
 const m=new Motor(ph);
 for(const [z,d] of [[-449,-1],[-344,1]]){
  const at=v(-431,ground(-431,z+7.48*d),z+7.48*d);
  for(let i=0;i<=75;i++){
   at.z=z+(7.48-i*.1)*d;
   const s=m.support(at,.5,.5);
   assert.ok(s.hit&&!s.steep);at.y=s.y;
   assert.ok(!m.resolve(at,1.78,false).wall&&m.headroom(at,1.78));
  }
 }
});
test('locked ride, counterweight invariant, station exit, restore and return',()=>{
 const a=train();
 a.allow(false);a.offers[0].onUse();assert.equal(a.city.active,false);
 a.allow(true);a.offers[0].onUse();assert.equal(a.city.active,true);
 const [A,B]=a.cars;
 for(let i=0;i<17;i++){
  a.tick(60);assert.ok(Math.abs(A.position.z+B.position.z+793)<.0001);
  if(i>1)assert.ok(A.position.distanceTo(a.player.pos)<.02);
 }
 a.leave();assert.ok(!a.city.active);assert.equal(a.player.pos.z,-344);
 const b=train();b.city.restore(a.city.snapshot());
 assert.equal(b.cars[0].position.z,-344);
 b.player.pos.copy(a.player.pos);b.offers[1].onUse();b.tick(17*60);b.leave();
 assert.equal(b.player.pos.z,-449);assert.equal(b.city.snapshot().swapped,false)
});
test('the live city street approaches are walkable to and from both landings',async()=>{
 const {readFileSync}=await import('node:fs');
 const {MAP}=await import('../src/world/maps/index.js');
 const {buildUptown}=await import('../src/city/uptown.js');
 const {buildGeo}=await import('../src/world/geo.js');
 const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
 Object.assign(G,{decks:[],climbs:[],MAP,scan:{put(){}}});
 (await MAP.parts()).prepare(G);
 const C=new Colliders();
 const U=buildUptown(G,new Batch(),C,{},new T.Scene());
 const ph=new Physics();ph.build(C.build());
 const m=new Motor(ph),x=-431;
 for(const [z,d] of [[-449,-1],[-344,1]]){
  const at=v(x,U.ground(x,z+10*d),z+10*d),start=at.clone();
  m.grounded=true;
  for(const dir of [-d,d]){
   for(let i=0;i<100;i++){
    m.move(at,v(0,0,dir*3),1.78,1/30);
    assert.ok(m.grounded&&!m.hitWall,'Street blocked at '+at.toArray());
   }
   if(dir===-d)assert.ok(at.y>U.ground(x,z)+.9,'Platform missing');
  }
  assert.ok(at.distanceTo(start)<.1)
 }
});
