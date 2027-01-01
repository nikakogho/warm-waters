import test from 'node:test';
import assert from 'node:assert/strict';
import {HOMES,homeFrame} from '../src/city/houses-north.js';
import {PRINTS,mountPrints,roomPrints} from '../src/city/room-prints.js';
import {buildings} from '../src/world/frontage-data.js';
import {Batch} from '../src/world/batch.js';
import {face} from '../src/world/arch.js';

test('all four prints face into rooms and fit the actual solid rear wall between openings',()=>{
 const b=new Batch(),prints=roomPrints({});
 assert.equal(new Set(PRINTS.map(p=>p.ka)).size,4);
 for(const plan of HOMES){
  const poly=buildings.find(([id,,,p])=>id===plan.id&&p[0][0]===plan.first)[3];
  const frame=homeFrame({poly,plan}),{P,local}=frame;
  const wall=face(P[2],P[3]),print=PRINTS.find(p=>p.id===plan.id);
  const temp=roomPrints({});
  mountPrints(b,temp,{...frame,floor:0,plan});
  mountPrints(new Batch(),prints,{...frame,floor:0,plan});
  const q=[...temp.b.values()][0];assert.equal(q.v,4);
  for(let k=0;k<4;k++){
   const [x,h,z]=q.p.slice(3*k,3*k+3),[u,d]=local(x,z);
   const depth=(x-P[2][0])*wall.nx+(z-P[2][1])*wall.nz;
   assert.ok(Math.abs(depth+.339)<.001);
   assert.ok(q.n[k*3]*wall.nx+q.n[k*3+2]*wall.nz< -124);
   assert.ok(u>.45&&u<(plan.span?.[1]??frame.f.len)-.45&&d>6&&h>1&&h<2.48);
   for(const [holes,r] of [[plan.back.windows,.575],[plan.back.doors,.7]])
    for(const hole of holes)assert.ok(Math.abs(print.u-hole)>r+print.w/2+.055)
  }
 }
 assert.equal(prints.tris(),8);assert.ok(b.tris()<435);
 for(const k of [...prints.b.keys(),...b.b.keys()])assert.match(k,/^opaque\|1\|/)
});
