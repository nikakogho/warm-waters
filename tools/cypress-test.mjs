import assert from 'node:assert/strict';
import test from 'node:test';
import {plants} from '../src/world/nature.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {rng} from '../src/world/geo.js';
import {L} from '../src/world/textures.js';

test('cypress retains the original wood cylinder and scene RNG sequence',()=>{
 const next=rng(5),control=rng(5),actual=new Colliders(),expected=new Colliders();
 const {cypress}=plants({ground:()=>4},new Batch(),actual,next);
 for(const [x,z,h] of [[-159,16,11],[-159,36,9.5],[-127,34,9]]){
  cypress(x,z,h);
  expected.cyl('wood',x,3.7,z,.35,3,6);
  for(let i=0;i<92;i++)control();
  assert.equal(next(),control())
 }
 assert.deepEqual(actual.s,expected.s)
});

test('cypress fans face outward and overlap around the trunk at pedestrian height',()=>{
 for(const h of [7,9.5,15]){
  const b=new Batch({chunk:0});
  plants({ground:()=>0},b,new Colliders(),rng(37)).cypress(0,0,h);
  assert.equal(b.kind,'opaque');
  assert.equal(b.tris(),148);
  assert.equal(b.b.size,2);
  const core=b.b.get('opaque|0|0,0'),fans=b.b.get('cutout|0|0,0');
  for(let i=0;i<core.v;i++)assert.notEqual(core.f[4*i],L.cloth);
  let area=0;
  for(let i=0;i<fans.v;i+=4){
   const k=i*3,p=fans.p;
   assert.equal(fans.f[i*4],L.cypressSpray);
   const x=p[k]+p[k+3],z=p[k+2]+p[k+5];
   const dx=p[k+3]-p[k],dz=p[k+5]-p[k+2];
   assert.ok(dx*z-dz*x>0,'facing inward');
   area+=Math.hypot(dx,dz)*Math.hypot(p[k+9]-p[k],p[k+10]-p[k+1],p[k+11]-p[k+2])*.95/.72
  }
  assert.ok(area<1.104*h*h,'original total card footprint');
  for(const y of [1.18,1.65,2.45]){
   for(let k=0;k<12;k++){
    const a=k*Math.PI/6,c=Math.cos(a),s=Math.sin(a);
    let visible=0;
    for(let i=0;i<fans.v*3;i+=12){
     const p=fans.p;
     if(p[i+1]>=y||p[i+7]<y)continue;
     const t=(y-p[i+1])/(p[i+7]-p[i+1]);
     const at=(j,k)=>p[i+j]*(1-t)+p[i+k]*t;
     const x=at(0,9),z=at(2,11),u=at(3,6),v=at(5,8);
     if((x+u)*c+(z+v)*s>0&&(x*s-z*c)*(u*s-v*c)<=0)visible++
    }
    assert.ok(visible>0,'uncovered core from view '+k+' at '+y+'m')
   }
  }
 }
});
