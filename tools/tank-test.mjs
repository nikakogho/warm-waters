import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V,Scene} from 'three';
import {EventEmitter} from 'node:events';
import {blastLoss,installTank} from '../src/city/tank.js';

test('Tank blast falloff uses hull edges and weaker rear plating',()=>{
 const damage=(z,r=8)=>blastLoss(new V(0,1,z),r);
 assert.ok(damage(-3.6)>damage(3.6));
 assert.equal(damage(12),0);assert.equal(damage(0,0),0);
 assert.ok(damage(3,6)<damage(3,8));
 assert.equal(blastLoss(new V(1.8,1,0),8),165)
});
test('Tank intercepts real rays, respects nearer targets, smoke and archived damage',()=>{
 const f={id:'barracks',yaw:0,at:(x,z,y=0)=>new V(x,y,z)};
 const scene=new Scene(),bus=new EventEmitter(),site={id:f.id};
 const g={scene,world:{uptown:{survey:true,forts:[f]}},player:{pos:new V(9,0,30),eye:()=>new V(9,1.6,30)},
  city:{forts:{sites:[site],restricted:()=>false}},physics:{lineOfSight:()=>true},vehicles:{raycast:()=>null},
  story:{roaming:true},mission:{id:'stairs'},weapons:{},bus};
 const tank=installTank(g);tank.update(.016);
 const start=new V(9,1,30),dir=new V(0,0,-1);
 const shot=g.vehicles.raycast(start,dir,30);
 assert.ok(shot.distance>16&&shot.distance<19);
 assert.equal(g.vehicles.raycast(start,dir,10),null);
 assert.match(tank.scan(start,dir,30).label,/100%/);
 g.city.steam={blocks:()=>true};
 assert.equal(tank.scan(start,dir,30),null);
 assert.ok(g.vehicles.raycast(start,dir,30));
 const archive=installTank({world:{}});tank.restore({hp:115,disabled:true,x:8});
 archive.restore(tank.snapshot());tank.restore(archive.snapshot());
 assert.deepEqual(tank.snapshot(),{hp:115,disabled:true,x:8});
 assert.equal(tank.active,false);
 site.captured=true;tank.restore();assert.equal(tank.active,false)
});
