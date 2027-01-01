import {panelBays} from './panel-bays.js';
import {prisonOverlap,scenicSites} from './prison-clearance.js';
// Visual second row only. Share the backdrop's facade shader, lighting & depth.
// No world actors, nav, shadows, physics, textures, distance scans or tick.
import * as THREE from 'three';
import {shells,pilotCount,pilotBoxes,otherBoxes} from '../world/skyblocks-data.js';
import {roadHeight} from './ribbon.js';

const walls=[[.66,.55,.42],[.58,.47,.37],[.70,.62,.52],[.52,.36,.28],[.62,.56,.50],[.48,.44,.42],[.64,.50,.34]];
const roofs=[[.44,.17,.09],[.38,.15,.09],[.50,.22,.12],[.33,.20,.15],[.36,.34,.34],[.26,.31,.32]];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const up=(a,b,c)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
// Background footprints only. Keep reentrant wings and courtyards flat
// unless a central peak has a clear, shallow pitch to every edge.
export function pitchedRoof(ring,slope,color){
 if(ring.length===4 && ring.every((a,i)=>up(a,ring[(i+1)%4],ring[(i+2)%4])>1)){
   const [a,b,c,d]=length(ring[0],ring[1])<length(ring[1],ring[2])?ring:[...ring.slice(1),ring[0]];
   const span=Math.min(length(a,b),length(c,d));
   const rise=Math.min(3.5,.28*span);
   const ridge=(a,b,c,d)=>[.4*(a[0]+b[0])+.1*(c[0]+d[0]),a[1]+rise,.4*(a[2]+b[2])+.1*(c[2]+d[2])];
   const l=ridge(a,b,c,d),r=ridge(c,d,a,b);
   slope(a,b,l,color);slope(b,c,r,color);slope(b,r,l,color);
   slope(c,d,r,color);slope(d,a,l,color);slope(d,l,r,color);
   return true;
 }
 const n=ring.length;
 if(n>8)return false;
 const peak=[0,ring[0][1],0];
 for(const p of ring){peak[0]+=p[0]/n;peak[2]+=p[2]/n}
 let radius=6;
 for(let i=0;i<n;i++){
  const a=ring[i],b=ring[(i+1)%n];
  const offset=up(a,b,peak)/length(a,b);
  if(!(offset>2.8)||length(a,peak)>19)return false;
  radius=Math.min(radius,offset);
 }
 peak[1]+=.5*radius;
 for(let i=0;i<n;i++)slope(ring[i],ring[(i+1)%n],peak,color);
 return true;
}
function tile(rows,height,sites){
 const positions=[],colors=[],windows=[],indices=[];
 function vertex(p,color,u=0,v=0,seed=0,width=-1){
  positions.push(...p);
  for(const c of color)colors.push(Math.round(c*255));
  windows.push(u,v,seed,width);
 }
 function slope(a,b,c,color){
  const i=positions.length/3;
  vertex(a,color);vertex(b,color);vertex(c,color);
  indices.push(i,i+1,i+2);
 }
 function roof(ring,id,floors){
  const color=roofs[(id>>>5)%roofs.length];
  if(floors>5||!pitchedRoof(ring,slope,color)){
   // Keep concave court and wing outlines. Shared top vertices are coplanar.
   const base=positions.length/3;
   for(const p of ring)vertex(p,floors>5?roofs[4]:color);
   for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(ring.map(([x,y,z])=>new THREE.Vector2(x,z)),[])){
    if(up(ring[a],ring[b],ring[c])<0)indices.push(base+a,base+c,base+b);
    else indices.push(base+a,base+b,base+c);
   }
  }
 }
 for(const row of rows){
  const [id,floors,x,z]=row,ring=[[x/10,0,z/10]];
  for(let j=4;j<row.length;j+=2)ring.push([(x+row[j])/10,0,(z+row[j+1])/10]);
  if(prisonOverlap(sites,ring,2))continue;
  const heights=ring.map(([x,_,z])=>height(x,z));
  // Keep street-facing eaves out of the hillside on steep blocks. Sample
  // long party walls between corners too, since they span multiple DEM cells.
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],n=Math.ceil(length(a,b)/15);
   for(let j=1;j<n;j++)heights.push(height(a[0]+(b[0]-a[0])*j/n,a[2]+(b[2]-a[2])*j/n));
  }
  const low=Math.min(...heights)-4,avg=heights.reduce((a,b)=>a+b)/heights.length;
  const base=Math.max(avg,Math.max(...heights)+1.8-floors*3.2);
  // Continue windows down the exposed terrace while leaving a short
  // weathered plinth. Keep the original roofline and 3.2 m storeys.
  const top=base+floors*3.2;
  const courses=Math.min(31,Math.round((top-low-4)/3.2)),foot=courses+(low-top)/3.2;
  const style=floors>5?3:id%5<2?1+id%2:0;
  const color=walls[(id>>>3)%walls.length],footColor=color.map(v=>v*.53);
  for(const p of ring)p[1]=top;
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],len=length(a,b);
   const bays=Math.max(1,Math.round(len/(style===3?3.25:2.85))),w=len/bays;
   const seed=1+id%254+256*((len<2?4:style)+8*courses);
   const k=positions.length/3;
   vertex([a[0],low,a[2]],footColor,0,foot,seed,w);
   vertex([b[0],low,b[2]],footColor,bays,foot,seed,w);
   vertex(b,color,bays,courses,seed,w);
   vertex(a,color,0,courses,seed,w);
   indices.push(k,k+1,k+2,k,k+2,k+3);
   if(id===65275424||id===190599806)panelBays(id,i,a,b,bays,floors,positions,vertex,indices,height);
  }
  roof(ring,id,floors);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new THREE.Uint8BufferAttribute(colors,3,true));
 g.setAttribute('aW',new THREE.Float32BufferAttribute(windows,4));
 g.setIndex(indices);
 g.computeVertexNormals();
 const normal=g.attributes.normal.array;
 g.setAttribute('normal',new THREE.Int8BufferAttribute(Int8Array.from(normal,c=>Math.round(c*127)),3,true));
 g.computeBoundingSphere();
 return new THREE.Mesh(g,null);
}

export function buildSkyblocks(u){
 const mode=new URLSearchParams(globalThis.location?.search).get('skyblocks');
 if(mode==='0')return;
 const pilot=mode==='pilot',count=pilot?pilotCount:shells.length;

 const key=(x,z)=>x*65536+z;
 const replaced=new Set((pilot?pilotBoxes:pilotBoxes.concat(otherBoxes)).map(([x,z])=>key(x,z)));
 const tiles=new Map(),group=new THREE.Group();
 group.name='skyblocks';
 for(let i=0;i<count;i++){
  const row=shells[i],id=Math.floor(row[2]/4000)+','+Math.floor(row[3]/4000);
  if(!tiles.has(id))tiles.set(id,[]);
  tiles.get(id).push(row);
 }
 // The backdrop blends the DEM boundary with the coarse hills when its
 // terrain is created. Build foundations only once that surface is final.
 function bind(m){
  if(!group.children.length){
   const sites=scenicSites(u),height=u.skyGround??u.ground??roadHeight;
   for(const [id,rows] of tiles){
    const mesh=tile(rows,height,sites),g=mesh.geometry;
    mesh.name='skyblocks '+id;
    state.triangles+=g.index.count/3;
    state.bytes+=g.index.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);
    group.add(mesh);
   }
   tiles.clear();
  }
  for(const mesh of group.children){mesh.material=m.material;mesh.onBeforeRender=m.onBeforeRender}
 }
 const state={group,pilot,count,tiles:tiles.size,triangles:0,bytes:0,proxies:replaced.size,
  replaces:(x,z)=>replaced.has(key(x,z)),bind};
 return u.skyblocks=state;
}
