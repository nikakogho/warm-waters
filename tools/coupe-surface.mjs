// node tools/coupe-surface.mjs <source.glb> [game.glb] [--check]
// Compare the artist's surface to the game shell at its uniform chassis
// scale. Each source triangle contributes one interior sample, not a vertex.
import './lib/manual-only.mjs';
import {MeshBVH} from 'three-mesh-bvh';
import {BufferGeometry,Float32BufferAttribute,Vector3,Triangle} from 'three';
import {load} from './vehicles/lib.mjs';
import assert from 'node:assert/strict';
const [original,model='assets/vehicles/coupe.glb']=process.argv.slice(2).filter(k=>!k.startsWith('--'));
if(!original)throw Error('Supply the original MMC Works GLB, see docs/changes/coupe-source.md');
const source=(await load(original)).pieces,game=(await load(model)).pieces;
function surface(name){
 const positions=[],normals=[],ix=[];
 for(const part of game.filter(p=>p.node===name)){
  const start=positions.length/3;
  for(const {p,n} of part.v){positions.push(...p);normals.push(...n)}
  for(const i of part.index)ix.push(start+i)
 }
 assert.ok(ix.length,name);
 const g=new BufferGeometry().setIndex(ix)
  .setAttribute('position',new Float32BufferAttribute(positions,3))
  .setAttribute('normal',new Float32BufferAttribute(normals,3));
 const tree=new MeshBVH(g),tri=new Triangle(),bary=new Vector3(),normal=new Vector3(),buf=new Vector3();
 return (p,n)=>{
  const {point,distance,faceIndex}=tree.closestPointToPoint(p),ids=g.index.array.subarray(3*faceIndex,3*faceIndex+3);
  tri.setFromAttributeAndIndices(g.attributes.position,...ids);
  if(!tri.getBarycoord(point,bary))return [distance*1000,180];
  normal.set(0,0,0);
  for(let i=0;i<3;i++)normal.addScaledVector(buf.fromBufferAttribute(g.attributes.normal,ids[i]),bary.getComponent(i));
  return [distance*1000,normal.angleTo(n)*180/Math.PI]
 }
}
const near=surface('body'),far=surface('distant'),glass=surface('glass');
const groups={shell:/^body_/,hood:/^hood_/,doors:/^door\./,wings:/^side-fender\./,bumpers:/^(front|rear)-bumper_/,trunk:/^trunk_/,panes:/^(window|glass)-/};
const stats=a=>{
 a.sort((x,y)=>x-y);
 return [.5,.95,.99,1].map(q=>+a[Math.floor((a.length-1)*q)].toFixed(3))
};
const results=[];
for(const [part,re] of Object.entries(groups)){
 const d=[],ang=[],lod=[],weighted=[];
 const panes=part==='panes';
 for(const piece of source.filter(p=>re.test(p.node)&&(panes||p.mat==='car-body'))){
  const {v,index}=piece;
  for(let i=0;i<index.length;i+=3){
   const p=new Vector3(),n=new Vector3();
   for(let j=0;j<3;j++){
    const q=v[index[i+j]];
    p.add(new Vector3(...q.p));n.add(new Vector3(...q.n))
   }
   p.multiplyScalar(1/3);p.z+=.3145;p.multiplyScalar(.864);
   const [mm,a]=(panes?glass:near)(p,n);
   d.push(mm);ang.push(a);
   const tri=new Triangle(...Array.from(index.slice(i,i+3),id=>new Vector3(...v[id].p)));
   weighted.push([a,tri.getArea()]);
   if(!panes)lod.push(far(p,n)[0])
  }
 }
 assert.ok(d.length,part);
 // A decorative bevel can use dozens of tiny faces beside a smooth panel.
 // Weight normal direction by actual surface area for the shading check.
 weighted.sort((a,b)=>a[0]-b[0]);
 const area=weighted.reduce((t,x)=>t+x[1],0);
 const angle95=weighted.reduce((r,x)=>r.sum>=.95*area?r:{sum:r.sum+x[1],angle:x[0]},{sum:0}).angle;
 results.push({part,centres:d.length,mm:stats(d),degrees:stats(ang),areaP95:+angle95.toFixed(3),farMM:panes?null:stats(lod)})
}
console.log('Median, P95, P99, maximum per group');
for(const result of results)console.log(JSON.stringify(result));
if(process.argv.includes('--check'))for(const {part,mm,areaP95} of results){
 assert.ok(mm[2]<5,part+' P99 displacement exceeds 5 mm');
 assert.ok(areaP95<10,part+' area-weighted P95 normal direction exceeds 10 degrees')
}

