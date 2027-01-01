import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V,Group} from 'three';
import {vehicleScreens} from '../src/city/vehicle-screen.js';
import {clearSight} from '../src/city/street-sight.js';
import {look} from '../src/ai/perception.js';
import {torchSight} from '../src/ai/dark.js';

function stage(){
 const k={m:{paint:'bus'},body:{pos:new V(0,.62,0),q:new Group().quaternion},view:{root:new Group()}};
 const p=new V(2,0,0),eye=new V(-8,1.6,0),head=new V(2,1,0),chest=new V(2,.68,0);
 const g={story:{roaming:true},world:{uptown:{survey:true}},player:{mode:'walk',pos:p},physics:{lineOfSight:()=>true},vehicles:{cars:[k]},city:{life:{traffic:[]}}};
 const A={ctx:g,t:2,P:{active:true,eye:head,chest,pos:p,vis:1,noise:0,vel:new V()},D:{detection:1},los:()=>true,bodies:[]};
 const e={state:'combat',eye,yaw:-Math.PI/2,type:'rifleman',lastSeen:0,awareness:.1,calmT:0};
 return {g,k,eye,head,chest,A,e}
}
test('standing through glass, crouching below the sill, reappearing with combat retained',()=>{
 const {g,k,eye,head,chest,A,e}=stage();
 look(A,e,.01);assert.equal(e.rate,0);assert.equal(e.state,'combat');
 assert.equal(clearSight(g,eye,chest),false);
 assert.equal(clearSight(g,eye,new V(6,.68,0)),true);
 head.y=1.62;look(A,e,.01);assert.ok(e.rate>0);
 head.y=1;k.body.pos.z=5;look(A,e,.01);assert.ok(e.rate>0);
 assert.equal(clearSight(g,eye,chest),true)
});
test('passing troop truck screens standing target except for its own crew and seated target',()=>{
 const {g,k,eye,head}=stage();head.y=1.62;k.m.paint='bike';
 const truck={i:1,mesh:new Group()};g.city.life.traffic.push(truck);
 const sample=()=>vehicleScreens(g,eye,head);
 const seen=[-5,1,5].map(z=>{truck.mesh.position.z=z;return sample()});
 assert.deepEqual(seen,[false,true,false]);
 truck.mesh.position.z=1;assert.equal(vehicleScreens(g,new V(.3,2.1,2),head),false);
 g.player.mode='drive';assert.equal(sample(),false);
 g.player.mode='walk';truck.away=true;assert.equal(sample(),false);
 truck.away=false;truck.captured=true;assert.equal(sample(),false);
 truck.captured=false;g.replayId='mast';assert.equal(sample(),false)
});
test('drivable cambered cargo truck opaque behind cab, open cab windows',()=>{
 const {g,k,eye,head}=stage();k.m.paint='truck';head.y=1.62;
 const q=k.body.q.setFromAxisAngle(new V(0,1,1).normalize(),.7);
 const pos=(p,z)=>p.clone().setZ(z).sub(k.body.pos).applyQuaternion(q).add(k.body.pos);
 for(const z of [-1,1])assert.equal(vehicleScreens(g,pos(eye,z),pos(head,z)),z>0)
});
test('direct torch and its reflection have separate sightlines',()=>{
 const {g,A,e,head}=stage();g.world.lightAt=()=>0;
 g.torch={on:true,pos:head,dir:new V(-1,0,0),spot:head};
 e.state='idle';e.stim=new V();
 assert.equal(torchSight(A,e,.1),0);assert.equal(e.curious,undefined);
 g.torch.spot=new V(-3,1,0);torchSight(A,e,.5);assert.equal(e.curious,true);
 head.y=1.62;assert.ok(torchSight(A,e,.1)>0)
})
