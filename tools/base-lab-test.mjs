import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,MeshBasicMaterial} from 'three';
import {Batch} from '../src/world/batch.js';
import {buildBaseLabs} from '../src/city/base-lab.js';
import {labTint} from '../src/city/base-lab-models.js';

const districts=['baths','stairs','liberty','rustaveli','vera','mast'];
const sites=districts.map((district,i)=>({district,x:-800+i*210,y:2.21*i,z:-935,yaw:.16+i*.86}));

test('each lab has its own collectible seated on the pedestal, one mesh sharing the atlas',()=>{
 const B=new Batch(),scene=new Scene(),opaque=new MeshBasicMaterial();
 buildBaseLabs(null,B,{bases:sites},scene,{opaque});
 assert.equal(scene.children.length,6);
 assert.equal(new Set(districts.map(labTint)).size,6);
 let total=0;
 for(const [i,s] of sites.entries()){
  const m=scene.children[i],geo=m.geometry,p=geo.attributes.position;
  assert.equal(m.material,opaque);
  const tris=geo.index.count/3;total+=tris;assert.ok(tris<=1400&&tris>500);
  let lowest=Infinity;
  const c=Math.cos(s.yaw),k=Math.sin(s.yaw);
  for(let j=0;j<p.count;j++){
   const dx=p.getX(j)-s.x,dz=p.getZ(j)-s.z,h=p.getY(j)-s.y;
   assert.ok(Math.abs(c*dx-k*dz)<.9&&Math.abs(k*dx+c*dz+38)<.71&&h<1.93,s.district);
   lowest=Math.min(lowest,h)
  }
  assert.ok(Math.abs(lowest-1)<.003);
  s.showPrototype(false);
  assert.deepEqual(scene.children.map(n=>n.visible),sites.map((_,j)=>j!==i));
  s.showPrototype(true)
 }
 assert.ok(total<6100,total);
 console.log({prototypeTriangles:total})
});

test('in simulation, equipment stays within the four bench surfaces and streams at detail LODs',()=>{
 const B=new Batch({chunk:0});
 const t={district:'stairs',x:0,y:0,z:0,yaw:0};
 buildBaseLabs(null,B,{bases:[t]});
 t.showPrototype(false);
 const benches=[[0,-38,1,1.1,.8],[-14,-38,.86,1.15,.575],[-20,-42,.91,.8,2.1],[20,-42,.91,.8,2.1]];
 const used=new Set();
 for(const [key,b] of B.b){
  assert.match(key,/^opaque\|[12]\|/);
  for(let i=0;i<b.v;i++){
   const x=b.p[3*i],y=b.p[3*i+1],z=b.p[3*i+2];
   const bench=benches.find(([cx,cz,h,w,d])=>Math.abs(x-cx)<w&&Math.abs(z-cz)<d&&y>=h-.001&&y<h+.8);
   assert.ok(bench,[x,y,z].join());used.add(bench)
  }
 }
 assert.equal(used.size,4);
 assert.ok(B.tris()<1100)
});
