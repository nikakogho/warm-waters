import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Motor} from '../../src/player/motor.js';

function player(ph,points){
 const m=new Motor(ph),p=points[0].clone(),v=new Vector3(),dt=1/60;
 m.grounded=true;
 for(const goal of points.slice(1)){
  for(let i=0;i<150;i++){
   v.subVectors(goal,p);v.y=0;
   if(v.length()<.04)break;
   v.clampLength(0,3.8*dt).multiplyScalar(1/dt);
   m.move(p,v,1.78,dt);
   assert.ok(m.grounded&&m.headroom(p,1.78),'unsupported at '+p.toArray())
  }
  assert.ok(p.distanceTo(goal)<.1,'player '+p.toArray()+' target '+goal.toArray())
 }
}

export function testWalkupMotor(physics,site){
 player(physics,site.path);
 player(physics,site.path.slice().reverse())
}
