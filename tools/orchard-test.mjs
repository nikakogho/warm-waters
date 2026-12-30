import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {orchard} from '../src/city/orchard.js';

// One gate, no kerb: isolate the single plane tree planted inside the pillar.
function tree(start){
 const b=new Batch({chunk:0});
 orchard(b,{slim:true,start,gates:[{d:start,w:4.2}],at:()=>({y:0}),kerb:()=>0});
 return b
}

test('orchard crowns stay overhead and taper towards the outer leaves within the original budget',()=>{
 for(const start of [5,17,36]){
  const b=tree(start),foliage=b.b.get('cutout|0|0,0');
  assert.ok(b.tris()<=146);
  assert.ok(foliage.x[1]>3);
  const distance=(i,j)=>Math.hypot(...[0,1,2].map(k=>foliage.p[i*3+k]-foliage.p[j*3+k]));
  let low=0,high=0,area=0;
  for(let i=0;i<foliage.v;i+=4){
   assert.equal(foliage.f[i*4],L.plane);
   assert.ok(distance(i+2,i+3)<distance(i,i+1));
   area+=distance(i,i+3)*(distance(i+2,i+3)+distance(i,i+1))*.5;
   const rise=foliage.p[i*3+10]-foliage.p[i*3+1];
   if(rise<0)low++;
   if(rise>1)high++;
  }
  assert.ok(area<180,'bounded cutout area per tree');
  assert.ok(low>=12&&high>=12)
 }
});

test('flowers and groundcover follow the grade outside both aprons and curving paths',()=>{
 const gates=[{d:20,w:4.9},{d:38,w:4.9}];
 const at=(d,x)=>({y:10+.026*d+.017*x});
 const b=new Batch({chunk:0});
 orchard(b,{id:'lermontovi',start:20,gates,at,kerb:()=>22});
 const f=b.b.get('cutout|0|0,0'),layers=new Set();
 let high=0,low=0;
 for(let i=0;i<f.v;i+=4){
  const layer=f.f[i*4];
  if(layer===L.plane)continue;
  layers.add(layer);
  for(let k=0;k<4;k++){
   const j=(i+k)*3,x=f.p[j],d=-f.p[j+2],height=f.p[j+1]-at(d,x).y;
   if(k<2)assert.ok(Math.abs(height+.047)<.001);
   if(k===2&&height>.75)high++;
   if(k===2&&height<.27)low++;
   assert.ok(Math.abs(x)>1.6);
   for(const [index,gate] of gates.entries()){
    const u=(gate.d-d)*(index?-1:1);
    assert.ok(Math.abs(x)>5.86||u<2||u>6.5,'plant intersects stone apron');
    const step=(Math.abs(x)-4.48)/1.33;
    if(step<0||step>11)continue;
    const curve=j=>3.9+.24*j+.043*j*j;
    const a=Math.floor(step),centre=curve(a)+(curve(a+1)-curve(a))*(step-a);
    assert.ok(Math.abs(u-centre)>.68,'plant intersects gravel')
   }
  }
 }
 assert.deepEqual(layers,new Set([L.flowers,L.shrubLeaf,L.blades,L.weeds]));
 assert.ok(high>=10&&low>=10)
});
