// Fast controller preflight. Flat plane, real Body, real surveyed street curves.
// Does not exercise the world, grades, AI, collision or player input.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Body} from '../src/vehicles/body.js';
import {WEST_APPROACH} from '../src/world/maps/old-town-road.js';
import {roadTest} from './survey-driver.mjs';
test('scout steers all survey bends and the Vera U-turn under its own power',()=>{
 const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
 const road=[[-405,-180],...data.routes.slice(0,3).flatMap(r=>r.steps.map(p=>p.slice(1,3)))];
 const back=[...WEST_APPROACH].reverse();
 const {action,stats}=roadTest(road,back);
 const b=new Body({surfaces:['stone'],surf:[0],bvh:{
  raycastFirst:r=>{const d=-r.origin.y/r.direction.y;return {distance:d,face:{normal:new Vector3(0,1,0)},faceIndex:0,point:r.at(d,new Vector3())}},
  shapecast(){}
 }});
 b.place(new Vector3(-412.55,.62,-186.23),1.09);
 for(let i=0;i<12;i++)b.step();
 for(let i=0;i<30000;i++){
  const a=action(b);
  if(!a)break;
  b.in.throttle=a.forward-a.back;b.in.steer=a.left-a.right;
  for(let j=0;j<4;j++)b.step()
 }
 const s=stats();
 assert.ok(s.driven>5700&&s.nearest<6&&s.worst<5,JSON.stringify(s));
 assert.ok(Math.hypot(b.pos.x-back.at(-1)[0],b.pos.z-back.at(-1)[1])<3)
});
