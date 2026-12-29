// Terrain and land use baked by tools/geo/skyridge.py. Background pass only.
import * as THREE from 'three';
import {roadHeight} from './ribbon.js';
const L=-2679,T=-2679,R=688,B=-114;
const {smoothstep:fade,lerp:mix}=THREE.MathUtils;
const inside=(x,z)=>x>=L&&x<R&&z>=T&&z<B;
const level=z=>-6-z*.0045;
const edge=(x,z)=>fade(Math.min(x-L,R-x,z-T,B-z),0,105);

// The near survey's fast spatial index only guarantees short distances.
// Splat sampled lines once to get a wide transition back to natural relief.
function locate(axis,value){
 let lo=0,hi=axis.length-1;
 while(hi-lo>1){
  const mid=(hi+lo)>>1;
  if(axis[mid]<=value)lo=mid;else hi=mid;
 }
 return lo;
}
function distances(lines,X,Z){
 const W=X.length,H=Z.length;
 const d=new Float32Array(W*H).fill(Infinity);
 for(const line of lines)for(let k=1;k<line.length;k++){
  const [a,b]=line[k-1],[c,e]=line[k],n=Math.max(1,Math.ceil(Math.hypot(c-a,e-b)/14));
  for(let t=0;t<=n;t++){
   const x=mix(a,c,t/n),z=mix(b,e,t/n);
   const x1=locate(X,x-235),x2=locate(X,x+235),z1=locate(Z,z-235),z2=locate(Z,z+235);
   for(let j=z1;j<=z2;j++)
    for(let i=x1;i<=x2;i++){
     const p=j*W+i;d[p]=Math.min(d[p],(x-X[i])**2+(z-Z[j])**2);
    }
  }
 }
 return d;
}

export async function buildSkyridge(u){
 u.skyGround=(x,z)=>u.ground(x,z)??roadHeight(x,z);
 if(new URLSearchParams(globalThis.location?.search).get('skyridge')==='0')return;
 const buf=await (await fetch(new URL('./ridge-field.bin',import.meta.url))).arrayBuffer();
 const [W,H]=new Uint32Array(buf,0,2);
 const X=new Float32Array(buf,8,W),Z=new Float32Array(buf,8+W*4,H);
 const data=new DataView(buf,8+4*(W+H));
 const pos=new Float32Array(W*H*3),col=new Float32Array(W*H*3),uv=new Float32Array(W*H*2),ix=[];
 const distances2=distances(u.lines,X,Z);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,x=X[i],z=Z[j],d=Math.sqrt(distances2[k]);
  const raw=data.getInt16(k*4,true)/4,kind=data.getUint8(k*4+2),bank=data.getUint8(k*4+3);
  let y=raw;
  if(d<235){
   const road=u.ground(x,z)??roadHeight(x,z);
   y=mix(road-2.6,raw,fade(d,55,235));
  }
  // Keep the inclined railway above the hillside at both approaches.
  const t=Math.max(0,Math.min(1,(-1615-x)/425)),rail=Math.hypot(x+1615+425*t,z+798-53*t);
  if(rail<100)y=mix(Math.min(101+229*t,y),y,fade(rail,20,100));
  if(bank<60){
   const bed=level(z)-3+8*fade(bank,8,24);
   y=mix(bed,Math.max(y,level(z)+3),fade(bank,24,60));
  }
  pos.set([x,y,z],3*k);uv.set([(x-L)/(R-L),1-(z-T)/(B-T)],2*k);
  const wild=kind===0?fade(y,70,180):0;
  col.set([.65-.31*wild,.68-.14*wild,.7-.4*wild],3*k);
  if(j<H-1&&i<W-1)ix.push(k,k+W,k+1,k+1,k+W,k+W+1);
 }
 // Same diagonal as the index buffer so a footing follows its triangle.
 const Y=k=>pos[3*k+1];
 function height(x,z){
  if(!inside(x,z))return;
  const i=locate(X,x),j=locate(Z,z),k=j*W+i,s=(x-X[i])/(X[i+1]-X[i]),t=(z-Z[j])/(Z[j+1]-Z[j]);
  return s+t<=1?(1-s-t)*Y(k)+s*Y(k+1)+t*Y(k+W)
    :(s+t-1)*Y(k+W+1)+(1-s)*Y(k+W)+(1-t)*Y(k+1);
 }
 function mesh(coarse){
  for(let k=0;k<W*H;k++){
   const x=pos[3*k],z=pos[3*k+2],f=edge(x,z);
   if(f<1)pos[3*k+1]=mix(coarse(x,z),Y(k),f);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();
  const map=globalThis.document?.createElementNS?new THREE.TextureLoader().load(new URL('./ridge-colours.png',import.meta.url).href):null;
  if(map){map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2}
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map}));
  m.name='survey-relief';return m;
 }
 u.skyGround=(x,z)=>height(x,z)??u.ground(x,z)??roadHeight(x,z);
 u.ridge={inside,height,mesh,water:(x,z,y)=>mix(y,level(z),edge(x,z))};
}
