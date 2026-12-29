import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {Motor} from '../src/player/motor.js';
import {installFunicular} from '../src/city/funicular.js';
import {parkPoint,summitPark} from '../src/city/summit-park.js';
import {buildMastSite} from '../src/city/mast-site.js';

test('walk from summit car to the tower trailhead and back without stopping or falling',()=>{
 const C=new Colliders(),ph=new Physics(),u={cityMast:true,ground:()=>null};
 const mast=buildMastSite({climbs:[],ziplines:[]},null,C,{},new Scene(),u);
 summitPark(C,u);
 ph.build(C.build());
 const m=new Motor(ph);
 m.grounded=true;
 const path=[parkPoint(0,7),parkPoint(0,36),parkPoint(-16,36),mast.at(74,87),mast.at(65,87),mast.at(65,89)];
 const pos=path[0].clone();
 for(const to of [...path.slice(1),...path.reverse().slice(1)]){
  const v=to.clone().sub(pos).setY(0),n=Math.ceil(v.length()/.085);
  v.multiplyScalar(60/n);
  for(let i=0;i<n;i++){
   m.move(pos,v,1.84,1/60);
   assert.ok(!m.hitWall&&m.grounded,'lost footing at '+pos.toArray());
   assert.ok(u.navWhere(pos.x,pos.z)||mast.inside(pos.x,pos.z));
   assert.ok(Math.abs(pos.y-(mast.ground(pos.x,pos.z)??u.ground(pos.x,pos.z)))<.04)
  }
  assert.ok(pos.distanceTo(to)<.04)
 }
});

test('unload at the top, restore the same ride, take it home and launch from a later visit',()=>{
 const start=new Vector3(-1592,99,-805),scene=new Scene(),bus={on(){},emit(){}};
 const p={mode:'walk',grounded:true,pos:start.clone(),vel:new Vector3(),yaw:1,pitch:.09,
  _:{move:{setCrouch:()=>true}},teleport(pos){this.pos.copy(pos);this.mode='walk';this.grounded=true}};
 let press=false,starts=0,launches=0;
 const u={survey:true,cityMast:true,chapters:{mast:[start.x,start.z]}};
 const g={world:{uptown:u,materials:{}},scene,player:p,state:'playing',canTravel:()=>true,
  city:{save:()=>true,requestSave(){}},story:{roaming:true},bus,ui:{prompt(){},toast(){}},input:{pressed:k=>press&&k==='interact'}};
 let f=installFunicular(g);
 f.board(()=>{starts++;assert.ok(!f.active)});assert.ok(f.active);f.update(27);
 assert.equal(starts,1);
 p.pos.set(-2087,335.4,-762.5);
 f.update(.1);assert.equal(p.pos.x,-2087);
 const saved=f.snapshot();
 g.scene=new Scene();
 f=installFunicular(g);
 f.restore(saved);f.update(.1);
 assert.equal(g.scene.children.length,1);
 assert.equal(p.pos.x,-2087);assert.equal(starts,1);
 p.pos.copy(parkPoint(0,7));press=true;
 f.update(.1);assert.ok(f.active);f.update(27);
 assert.deepEqual(p.pos,start);assert.equal(p.pitch,.09);
 p.flight={launch(){launches++;return true}};
 f.board(null);f.update(27);
 p.pos.copy(parkPoint(12,6));f.update(.1);
 assert.equal(launches,1);assert.ok(!f.active)
});
