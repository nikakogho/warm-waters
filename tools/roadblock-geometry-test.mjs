import test from 'node:test';
import assert from 'node:assert/strict';
import {roadObstacle} from '../src/city/roadblock-geometry.js';
import {variants} from '../src/vehicles/transport.js';

const convoy={mesh:{position:{x:0,y:0,z:0}},dir:{x:0,z:1},half:3.5,width:1.45,shift:0};
function parked(x,z,yaw=0){
 return {body:{pos:{x,y:.62,z},B:{x:Math.sin(yaw),z:Math.cos(yaw)},kit:variants.truck,speed:0}}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);

test('a crosswise tail intrudes from the kerb but a parallel parked truck does not',()=>{
 assert.equal(roadObstacle(convoy,parked(3.6,5.7)),null);
 for(const side of [-3.6,3.6]){
  const k=parked(side,5.7,Math.PI/2);
  const o=roadObstacle(convoy,k);
  near(o.width,2.6);near(o.half,1);near(o.brakeHalf,1);
  assert.ok(o.stationary&&o.blocked);
  k.body.speed=2;
  assert.equal(roadObstacle(convoy,k).stationary,false);
  assert.equal(roadObstacle(convoy,k).blocked,false);
  k.body.speed=0;k.body.pos.z=6.2;
  assert.equal(roadObstacle(convoy,k).blocked,false)
 }
});

test('passing, braking range and height exclusions do not send a crew',()=>{
 assert.equal(roadObstacle(convoy,parked(0,26.1)),null);
 assert.equal(roadObstacle(convoy,parked(0,-14.1)),null);
 const bridge=parked(0,6);bridge.body.pos.y=3;
 assert.equal(roadObstacle(convoy,bridge),null);
 assert.equal(roadObstacle(convoy,parked(0,-5)).blocked,false);
 assert.equal(roadObstacle(convoy,parked(2.55,6)).blocked,false);
 const shifted={...convoy,shift:3.2};
 assert.ok(!roadObstacle(shifted,parked(-3.2,5)).blocked);
 const car={body:{pos:{x:0,y:0,z:6.9}}};
 assert.deepEqual(roadObstacle(convoy,car),{width:1,half:2.2,brakeHalf:2.2,stationary:true,blocked:true})
});

test('braking edge matches first contact with an oriented car, including reversed and pitched axes',()=>{
 for(const angle of [.2,.7,1.2,2.3,3.5,5.7]){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const side of [-2.4,-1.7,0,1.7,2.4]){
   const k=parked(side,6,angle);
   k.body.B.x*=.95;k.body.B.z*=.95;
   const {half,brakeHalf}=roadObstacle(convoy,k);
   const touch=convoy.half+brakeHalf;
   // Independent projection on each parked-car axis at the reported stop.
   function overlap(z){
    return z<=convoy.half+half&&
     Math.abs(c*z+s*side)<=2.6+Math.abs(c)*3.5+Math.abs(s)*1.45&&
     Math.abs(s*z-c*side)<=1+Math.abs(s)*3.5+Math.abs(c)*1.45
   }
   assert.ok(overlap(touch-.001)&&!overlap(touch+.001));
   k.body.pos.z=touch+1.2;
   assert.ok(roadObstacle(convoy,k).blocked);
   k.body.pos.z=touch+1.7;
   assert.ok(!roadObstacle(convoy,k).blocked)
  }
 }
});
