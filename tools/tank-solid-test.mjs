import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3 as V} from 'three';
import {tankSolid} from '../src/city/tank-solid.js';
import {Motor} from '../src/player/motor.js';
import {Body} from '../src/vehicles/body.js';

function fixture(){
 const g={physics:{bvh:{shapecast:()=>false,raycastFirst:()=>null}},player:{pos:new V(20,0,0)},city:{life:{traffic:[]}},vehicles:{cars:[]}};
 const root=new Group(),motor=new Motor(g.physics),hull=tankSolid(g,root);
 return {g,root,motor,hull}
}
test('root transform controls walk, fit, support and collision even after destruction',()=>{
 const {g,root,motor,hull}=fixture();
 root.position.set(1,2,8);root.rotation.y=Math.PI/2;root.userData.wreck=true;hull.update();
 const p=g.player.pos.set(4,2,9.9);
 assert.equal(motor.fits(p,1.75),false);
 assert.ok(motor.resolve(p,1.75,false).wall);
 assert.ok(Math.abs(p.z-10.12)<.001);
 assert.ok(motor.fits(p,1.75));
 p.set(3.5,3.55,8);
 assert.equal(motor.support(p,.3,.3).y,3.5);
 assert.equal(motor.s.surface,'metal');
 p.set(1,4.5,8);assert.equal(motor.support(p,.3,.3).y,4.35);
 p.set(1,3.5,8);assert.ok(!motor.fits(p,1.75));motor.resolve(p,1.75,false);
 assert.ok(motor.fits(p,1.75));
 root.visible=false;p.set(1,2,8);
 assert.ok(motor.fits(p,1.75)&&!motor.resolve(p,1.75,false).wall);
 assert.ok(!motor.support(p,4,4).hit);
 assert.ok(!hull.blocked(root.position))
});
test('the controller yields before contact with a walker, parked car or traffic on the eight metre lane',()=>{
 const {g,root,hull}=fixture();
 const p=g.player.pos.set(0,0,4);
 assert.equal(hull.blocked(new V(0,0,.2)),true);
 p.set(0,4,4);assert.equal(hull.blocked(new V(0,0,.2)),false);
 const body=new Body(g.physics);body.place(new V(0,.7,9),0);g.vehicles.cars.push({body});
 let stopped=false;
 for(let i=1;i<=80;i++){
  const next=new V(0,0,i/10);
  if(hull.blocked(next)){stopped=true;break}
  root.position.copy(next);hull.update()
 }
 assert.ok(stopped&&Math.abs(root.position.z-3.2)<.11);
 body.place(new V(20,.7,9),0);
 const truck={mesh:{position:new V(4.6,0,4)},width:1.2,half:3,dir:new V(1,0,0)};
 g.city.life.traffic.push(truck);
 assert.ok(hull.blocked(new V(0,0,4)));
 truck.captured=true;assert.ok(!hull.blocked(new V(0,0,4)));
 truck.captured=false;truck.mesh.position.x=5;
 assert.ok(!hull.blocked(new V(0,0,4)))
});
test('a ram hits the tank as an immovable wall using the actual suspension body',()=>{
 const {g,root}=fixture();
 const b=new Body(g.physics);b.place(new V(0,.7,5.2),0);
 b.vel.z=-15;b.walls();
 assert.ok(b.pos.z>=5.39&&b.hitV>=15&&b.vel.z>-5);
 assert.deepEqual(root.position.toArray(),[0,0,0]);
 b.place(new V(0,.7,5.2),0);root.visible=false;
 b.vel.z=-15;b.walls();assert.equal(b.pos.z,5.2);assert.equal(b.hitV,0)
});
