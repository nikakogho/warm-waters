import {test} from 'node:test';
import assert from 'node:assert/strict';
import {line,travel,carriageAt} from '../src/city/summit.js';

test('ride stops smoothly at both platforms with symmetric travel',()=>{
 assert.equal(travel(-.1),0);
 assert.equal(travel(1.1),1);
 assert.ok(travel(.001)<.00001);
 for(let i=0;i<270;i++){
  const t=i/270;
  assert.ok(travel(t)<travel((i+1)/270));
  assert.ok(Math.abs(travel(t)+travel(1-t)-1)<1e-9)
 }
});
test('counterbalanced cars clear each other and climb west of the city',()=>{
 const a=carriageAt(0,-1),b=carriageAt(1,-1);
 assert.ok(Math.abs(b.x-a.x-line.dx)<1e-8);
 assert.ok(Math.abs(b.z-a.z-line.dz)<1e-8);
 assert.ok(b.y>320&&b.x<-2000);
 for(let i=0;i<=270;i++){
  const t=travel(i/270);
  assert.ok(carriageAt(t,-1).distanceTo(carriageAt(1-t,1))>=4.399)
 }
});
test('locked station builds nothing, scenic return reuses the cars, departure saves from the street',async()=>{
 const {Scene,Vector3}=await import('three');
 const {installFunicular}=await import('../src/city/funicular.js');
 const start=new Vector3(-1592,99,-805),scene=new Scene();
 const player={mode:'walk',grounded:true,pos:start.clone(),vel:new Vector3(),yaw:0,pitch:0,
  _:{move:{setCrouch:()=>true}},teleport(p){this.pos.copy(p);this.mode='walk'}};
 let allow=false,button='',left=0;
 const f=installFunicular({world:{uptown:{survey:true,chapters:{mast:[start.x,start.z]}},materials:{}},
  scene,player,state:'playing',canTravel:()=>allow,city:{save:()=>true,requestSave(){}},
  bus:{on(){},emit(){}},ui:{prompt(){},toast(){}},input:{pressed:k=>k===button}});
 f.board(null);assert.equal(scene.children.length,0);
 allow=true;
 const depart=()=>{assert.deepEqual(player.pos,start);assert.equal(f.active,false);left++};
 f.board(depart);assert.equal(scene.children.length,1);
 const root=scene.children[0];
 let bytes=0,draws=0;
 const geometries=new Set();
 root.traverse(m=>{
  if(!m.geometry)return;
  draws++;
  if(geometries.has(m.geometry))return;
  geometries.add(m.geometry);
  for(const a of Object.values(m.geometry.attributes))bytes+=a.array.byteLength;
  bytes+=m.geometry.index?.array.byteLength||0
 });
 console.log({draws,bytes});
 f.update(27);
 assert.ok(player.pos.distanceTo(carriageAt(1,-1))<1);
 button='reload';f.update(.1);button='jump';f.update(2);
 assert.equal(left,0);assert.deepEqual(start,player.pos);assert.equal(root.visible,false);
 f.board(depart);assert.equal(root.visible,true);assert.equal(scene.children.length,1);
 f.update(2);button='interact';f.update(.1);assert.equal(left,1)
});
