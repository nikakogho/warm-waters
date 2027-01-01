// Underframe from Alex Murias, CC BY 4.0, see docs/changes/metro-fittings.md.
import './lib/manual-only.mjs';
import fs from 'node:fs';
import {MeshoptSimplifier as M} from 'meshoptimizer';
import sharp from 'sharp';
import {Color} from 'three';
await M.ready;
const dir='shots/asset-trials/metro/',src=JSON.parse(fs.readFileSync(dir+'r46-line.json'));
const tex=await sharp(dir+'BajosExterioresTren_baseColor.jpg').resize(512,512).removeAlpha().raw().toBuffer();
const rows=Object.entries(src).filter(([k])=>k.includes('BajosExterioresTren')).flatMap(([,v])=>v);
const ids=new Map(),pts=[],rgb=[],ix=[];
for(const [x,y,z,i,j,k,u,v] of rows){
 const q=[(x-2.2584)*3.45/.8928,.16+(z+.2023)*.65/.2161,-y*2.04/.7506].map(a=>Math.round(a*1e3));
 const id=q.join();
 if(!ids.has(id)){
  ids.set(id,ids.size);pts.push(...q);
  rgb.push(new Color(0));rgb.at(-1).count=0;
 }
 const offset=3*((Math.floor(u*512)&511)+512*(Math.floor(v*512)&511));
 const color=new Color().setRGB(...Array.from(tex.slice(offset,offset+3),b=>(b/255)**2.2));
 const c=rgb[ids.get(id)];
 c.add(color.multiplyScalar((.62+.35*k-.12*Math.abs(i))*1.65));c.count++;
 ix.push(ids.get(id));
}
const [indices]=M.simplify(Uint32Array.from(ix),Float32Array.from(pts),3,876*3,.04,['Prune']);
const remap=new Map(),P=[],C=[],I=[];
for(const id of indices){
 if(!remap.has(id)){
  remap.set(id,remap.size);
  P.push(...pts.slice(id*3,id*3+3));
  const c=rgb[id];
  C.push(...c.toArray().map(a=>Math.round(Math.min(255,255*a/c.count))));
 }
 I.push(remap.get(id));
}
const code=`// Adapted from Alex Murias (Xlay3D), CC BY 4.0. See docs/changes/metro-fittings.md.
// Generated with tools/line-bogie.mjs. Dimensions in millimetres, linear RGB.
import {BufferGeometry,Float32BufferAttribute} from 'three';
export function lineBogie(){
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(points.map(q=>q/1000),3));
 g.setAttribute('color',new Float32BufferAttribute(colors.map(q=>q/255),3));
 g.setIndex(indices);
 g.computeVertexNormals();
 return g;
}
const points=[${P}],colors=[${C}],indices=[${I}];
`;
console.log(code.length,I.length/3,P.length/3);
fs.writeFileSync('src/city/line-bogie.js',code);
