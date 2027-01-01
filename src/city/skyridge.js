import {tunnelPlan} from './site-tunnels.js';
import {seatBases} from "./base-grade.js";
import {prisonOverlap,scenicSites} from './prison-clearance.js';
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

// The playable tower and fair sit on cut terraces in a separately drawn
// foreground pass. Fit the relief below them, including every triangle
// touching the edge (grid diagonal <26 m), so a camera on either yard
// cannot see the underside of the uncut mountain. Keep the railway cut.
function seatPlateau(site,pos){
 const origin=site.at(0,0);
 const gap=(x,z)=>{
  const a=x-origin.x,b=z-origin.z;
  if(a< -481||a>205||b< -165||b>221)return Infinity;
  return Math.min(Math.hypot(Math.max(-356-a,a+60,0),Math.max(-20-b,b-60,0)),
                  Math.hypot(Math.max(-60-a,a-80,0),Math.max(-40-b,b-96,0)));
 };
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],z=pos[i+2],d=gap(x,z);
  if(d>=122)continue;
  const y=site.at(Math.max(-356,Math.min(80,x-origin.x)),0).y;
  const t=Math.max(0,Math.min(1,(-1615-x)/425)),rail=Math.hypot(x+1615+425*t,z+798-53*t);
  const bed=mix(Math.min(y-3,101+229*t),y-3,fade(rail,20,45));
  pos[i+1]=mix(bed,pos[i+1],fade(d,26,122));
 }
 return gap;
}

// A single static batch breaks up the ridgeline. Park and woodland
// locations use the baked cover mask. Mountain scrub is illustrative.
function canopy(data,pos,distances2,height,plateauGap,sites){
 const p=[],c=[],ix=[];
 let seed=48372;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 // The observation deck and inclined railway look directly down into
 // the old low-detail cones. Reserve the first part of the same budget
 // for smaller groups of offset, rounded crowns beside the carriage.
 const byRail=(x,z)=>{
  const t=Math.max(0,Math.min(1,(-1615-x)/425));
  return Math.hypot(x+1615+425*t,z+798-53*t);
 };
 const near=(x,z)=>Math.hypot(x+2040,z+745)<210||byRail(x,z)<100;
 function crown(x,z,r,h){
  const y=height(x,z),v=p.length/3,t=rand()*Math.PI,a=.65+rand()*.52;
  p.push(x+r*(rand()-.5)*.5,y+h,z+r*(rand()-.5)*.5);
  c.push(.113*a,.149*a,.057*a);
  for(let i=0;i<5;i++){
   const b=t+i*Math.PI*.4,s=r*(.75+rand()*.48),dx=s*Math.cos(b),dz=s*Math.sin(b);
   const X=x+dx,Z=z+dz;
   p.push(x+dx*.78,y+h*(.50+.28*rand()),z+dz*.78,X,height(X,Z)-.7,Z);
   c.push(.068*a,.102*a,.029*a,.022*a,.04*a,.012*a);
   const u=v+1+2*i,w=v+1+2*((i+1)%5);
   ix.push(v,w,u,u,w,w+1,u,w+1,u+1);
  }
 }
 // Interleave cells so reaching the cap never clears an entire south edge.
 const n=distances2.length;
 for(let pass=0;pass<7;pass++)for(let k=pass;k<n&&ix.length+135<=9000;k+=7){
  const x=pos[k*3],z=pos[k*3+2];
  if(plateauGap&&plateauGap(x,z)<48)continue;
  if(x< -2250||x> -1515||z< -955||z> -535||!near(x,z))continue;
  if(distances2[k]<75*75||byRail(x,z)<30||Math.hypot(x+2040,z+745)<70)continue;
  if(![0,1,2,8,9].includes(data.getUint8(k*4+2))||rand()>.28)continue;
  const t=rand()*2*Math.PI;
  for(let j=0;j<3;j++){
   const b=t+2.1*j;
   crown(x+3*Math.sin(b),z+3*Math.cos(b),2.4+rand()*2,2.8+rand()*4);
  }
 }
 // Reserve up to 2500 triangles from the same batch for irregular
 // groves around the fair. Leave the perimeter fences and train clear.
 if(plateauGap){
  const limit=ix.length+7500;
  for(let i=0;i<72&&ix.length+45<=limit;i++){
   const x=-2590+460*rand(),z=-832+(i%2?1:-1)*(60+85*rand());
   for(let j=0;j<6&&ix.length+45<=limit;j++){
    const X=x+rand()*25-12,Z=z+rand()*19-9;
    if(plateauGap(X,Z)<12||byRail(X,Z)<45)continue;
    const r=3+rand()*3.4;
    crown(X,Z,r,r*(.65+.65*rand()));
   }
  }
 }
 seed=48372;
 let removed=0;
 for(let pass=0;pass<7;pass++)for(let k=pass;k<n&&ix.length+removed+18<=36000;k+=7){
  if(distances2[k]<75*75)continue;
  const kind=data.getUint8(k*4+2),x=pos[k*3],y=pos[k*3+1],z=pos[k*3+2];
  if(near(x,z)||plateauGap&&plateauGap(x,z)<125)continue;
  const park=kind===1||kind===2;
  if(!park&&(![0,8,9].includes(kind)||y<100))continue;
  if(edge(x,z)<.3||rand()>(park ? .58 : kind===8 ? .56 : .23))continue;
  const r=park?4+rand()*4:7+rand()*7,h=4+rand()*6,theta=rand()*Math.PI;
  const v=p.length/3,a=.67+rand()*.54;
  p.push(x+rand()*2-1,y+h,z+rand()*2-1);
  c.push(.087*a,.145*a,.04*a);
  for(let j=0;j<6;j++){
   const b=theta+j*Math.PI/3,radius=r*(.75+rand()*.47);
   const X=x+Math.cos(b)*radius,Z=z+Math.sin(b)*radius;
   p.push(X,(height(X,Z)??y)-1,Z);
   c.push(.042*a,.065*a,.022*a);
   ix.push(v,v+1+(j+1)%6,v+1+j);
  }
  // Consume the same random sequence and budget even for removed crowns.
  if(sites&&prisonOverlap(sites,Array.from({length:6},(_,i)=>[p[(v+1+i)*3],p[(v+1+i)*3+2]]))){
   p.length=c.length=v*3;ix.length-=18;removed+=18;
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 g.setIndex(ix);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));
 m.name='survey-canopy';return m;
}

// Add two scales of dry grass and fine ground grain without enlarging
// the baked land-use image. Share one mipmapped 16 KiB field across them.
function plateauGrass(material){
 let seed=225;
 const bytes=Uint8Array.from({length:128*128},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24));
 const grain=new THREE.DataTexture(bytes,128,128,THREE.RedFormat);
 grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
 grain.generateMipmaps=true;grain.magFilter=THREE.LinearFilter;grain.minFilter=THREE.LinearMipmapLinearFilter;
 grain.needsUpdate=true;
 material.addEventListener('dispose',()=>grain.dispose());
 material.onBeforeCompile=s=>{
  s.uniforms.uGrain={value:grain};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSlope;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 edgeDist=abs(position.xz-vec2(-2290.,-833.))-vec2(235.,85.);
    vSlope=vec3(position.xz,1.-smoothstep(105.,190.,max(edgeDist.x,edgeDist.y)));`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uGrain;varying vec3 vSlope;')
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=vSlope.xy/128.;
   vec2 dx=dFdx(p),dz=dFdy(p);
   if(vSlope.z>.001){
    float shrubs=textureGrad(uGrain,p*.13,dx*.13,dz*.13).r;
    float patches=textureGrad(uGrain,p*.55,dx*.55,dz*.55).r;
    float grass=textureGrad(uGrain,p*4.,dx*4.,dz*4.).r;
    float earth=smoothstep(.46,.87,shrubs*.47+patches*.38+grass*.15);
    vec3 scrub=mix(diffuseColor.rgb,vec3(.155,.133,.071),earth*.76);
    scrub*=.52+shrubs*.20+patches*.30+grass*.45;
    diffuseColor.rgb=mix(diffuseColor.rgb,scrub,vSlope.z);
   }`);
 };
}

export async function buildSkyridge(u){
 u.skyGround=(x,z)=>u.ground(x,z)??roadHeight(x,z);
 if(new URLSearchParams(globalThis.location?.search).get('skyridge')==='0')return;
 const buf=await (await fetch(new URL('./ridge-field.bin',import.meta.url))).arrayBuffer();
 const [W,H]=new Uint32Array(buf,0,2);
 const X=new Float32Array(buf,8,W),Z=new Float32Array(buf,8+W*4,H);
 const data=new DataView(buf,8+4*(W+H));
 const pos=new Float32Array(W*H*3),col=new Float32Array(W*H*3),uv=new Float32Array(W*H*2),ix=new Uint16Array((W-1)*(H-1)*6);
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
  col.set([.22-.07*wild,.234+.012*wild,.213-.116*wild],3*k);
  if(j<H-1&&i<W-1)ix.set([k,k+W,k+1,k+1,k+W,k+W+1],(j*(W-1)+i)*6);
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
  seatBases(pos,u.bases);
  // Only lower corners of the coarse relief cells spanning a gallery.
  // At a bend two neighbouring runs may share the same terrain cell.
  for(const kind of ['base','prison'])for(const site of u[kind+'s']||[]){
   if(site.id==='baths')continue;
   const {path}=tunnelPlan(site,kind);
   for(let j=1;j<path.length;j++){
    const a=site.at(...path[j-1]),b=site.at(...path[j]);
    const lo=locate(X,Math.min(a.x,b.x)-2),hi=locate(X,Math.max(a.x,b.x)+2)+1;
    const back=locate(Z,Math.min(a.z,b.z)-2),front=locate(Z,Math.max(a.z,b.z)+2)+1;
    for(let row=back;row<=front;row++)for(let i=lo;i<=hi;i++){
     const k=3*(row*W+i)+1;
     pos[k]=Math.min(pos[k],site.y-4.7)
    }
   }
  }
  const plateauGap=u.cityMast&&u.mast?seatPlateau(u.mast,pos):null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();
  const map=globalThis.document?.createElementNS?new THREE.TextureLoader().load(new URL('./ridge-colours.png',import.meta.url).href):null;
  if(map){map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2}
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map}));
  if(plateauGap)plateauGrass(m.material);
  m.name='survey-relief';m.add(canopy(data,pos,distances2,height,plateauGap,scenicSites(u)));return m;
 }
 u.skyGround=(x,z)=>height(x,z)??u.ground(x,z)??roadHeight(x,z);
 u.ridge={inside,height,mesh,water:(x,z,y)=>mix(y,level(z),edge(x,z))};
}
