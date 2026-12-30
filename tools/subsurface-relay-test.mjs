import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {buildRelay} from '../src/city/subsurface-relay.js';

test('relay preserves both bypasses, three approaches, patrols and sheltered ward',()=>{
 const b=new Batch(),c=new Colliders(),ph=new Physics(),r=buildRelay(b,c);
 ph.build(c.build());
 const route=(...pts)=>{
  for(let j=1;j<pts.length;j++){
   const a=r.at(...pts[j-1]),d=r.at(...pts[j]),n=Math.ceil(a.distanceTo(d)/.24);
   for(let i=0;i<=n;i++){
    const p=a.clone().lerp(d,i/n);
    const floor=ph.groundAt(p.x,p.z,r.y+.25);
    assert.ok(floor&&Math.abs(floor.point.y-r.y)<.002);
    const hit=ph.depenetrate(p.setY(r.y+.018),.37,1.88);
    assert.ok(!hit.wall&&!hit.ceil,'obstacle at '+[p.x-r.x,p.z-r.z])
   }
  }
 };
 for(const s of [-1,1])route([-14.98,0],[-13,0],[-13,2.8*s],[13,2.8*s],[13,0],[14.98,0]);
 route([9,11.98],[9,0],[1.55,0]);
 route([9,8],[11,8],[11,10.6]);
 route([-12,-8],[10,-8],[9,-8],[9,0]);
 route([-11,-9.96],[-11,-8],[-9,-8],[-9,0]);
 route([-8,8],[10,8]);
 route([-9,0],[-9,8],[0,8],[0,2.8]);
 route([0,-8],[0,-2.8]);
 for(const [x,z,p] of [[-11,-9.96,r.desk],[11,10.6,r.breaker],[1.55,0,r.board]]){
  assert.ok(ph.lineOfSight(r.at(x,z,1.55),p),JSON.stringify(p));
  assert.ok(r.at(x,z,1.55).distanceTo(p)<1.5)
 }
 assert.ok(!ph.lineOfSight(r.at(-14,0,1.55),r.at(14,0,1.55)));
 assert.ok(!ph.lineOfSight(r.at(9,8,1.55),r.at(-11,-9.96,1.55)));
 const resident=[...b.b].filter(([k])=>k.split('|')[1]==='0').reduce((n,[,v])=>n+v.v/2-v.q,0);
 assert.ok(resident<500&&b.tris()<3000,[resident,b.tris()].join('/'));
 assert.ok(Object.values(c.s).reduce((n,a)=>n+a.length/9,0)<600)
});
