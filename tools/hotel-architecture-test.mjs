import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {buildHotel} from '../src/city/hotel-architecture.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';

test('Iveria connects both arrivals, three suites, a through balcony and the roof without a slab inside the lift',()=>{
 const B=new Batch(),C=new Colliders(),ph=new Physics(),yaw=-.78,c=Math.cos(yaw),d=Math.sin(yaw);
 const s={x:-1430,z:-1752,y:38.25,yaw,at:(x,z,h=0)=>new Vector3(s.x+c*x+d*z,s.y+h,s.z+c*z-d*x)};
 C.box('stone',s.x,s.y-1,s.z,52,1,52,yaw);
 B.at(s.x,0,s.z,yaw,()=>buildHotel(B,C,s));
 ph.build(C.build());
 const route=(h,...pts)=>{
  for(let i=1;i<pts.length;i++){
   const a=s.at(...pts[i-1],h+.027),b=s.at(...pts[i],h+.027);
   const n=1+Math.ceil(a.distanceTo(b)/.22);
   for(let j=0;j<=n;j++){
    const p=a.clone().lerp(b,j/n),hit=ph.depenetrate(p.clone(),.395,1.9);
    assert.ok(!hit.wall&&!hit.ceil,h+' obstruction between '+pts[i-1]+' and '+pts[i]);
    assert.ok(Math.abs(ph.groundAt(p.x,p.z,p.y+.12).point.y-h-s.y)<.01)
   }
  }
 };
 route(0,[0,20],[0,-6],[-24,-6]);
 route(0,[0,0],[9,0]);
 for(const x of [-14.5,0,14.5])route(64,[0,-6],[0,-5],[x,-5],[x,10]);
 route(64,[-20,10],[20,10]);route(64,[-14.5,6],[-18.2,6]);
 route(72,[0,-6],[0,10],[6,10]);
 assert.ok(ph.lineOfSight(s.at(-18.2,6,65.54),s.desk));
 assert.ok(ph.lineOfSight(s.at(6,10,73.54),s.recon));
 assert.ok(ph.lineOfSight(s.at(0,10,73.55),s.at(0,120,55)));
 // Shaft uses invisible landing plates. Any visible triangle passing
 // through its centre would bisect the moving cab during a ride.
 for(const v of B.b.values())for(let i=0;i<v.v;i+=4){
  const bounds=[];
  for(let j=0;j<4;j++){
   const [x,y,z]=v.p.subarray((i+j)*3,(i+j+1)*3);
   assert.ok(Number.isFinite(x+y+z));
   bounds.push([(x-s.x)*c-(z-s.z)*d,y-s.y,(x-s.x)*d+(z-s.z)*c])
  }
  if(bounds.every(a=>a[1]>.1&&a[1]<74.5)){
   const xs=bounds.map(a=>a[0]),zs=bounds.map(a=>a[2]);
   assert.ok(Math.min(...xs)>1||Math.max(...xs)<-1||Math.min(...zs)>-8.5||Math.max(...zs)<-11.5,'visible slab')
  }
 }
 const triangles=Object.values(C.s).reduce((n,v)=>n+v.length/9,0);
 const indexed=B.build(new Scene(),{opaque:new MeshBasicMaterial()}).reduce((n,m)=>n+m.geometry.index.count/3,0);
 assert.ok(indexed<8000&&triangles<1700,'hotel '+indexed+' render '+triangles+' collision');
});
