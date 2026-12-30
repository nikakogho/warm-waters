// Downstream of the detailed Metekhi cliff, left bank only. Follow the
// surveyed Mtkvari ring in render order, including the closing bend at 802.
// Its draped water can differ by several metres from the terrain below.
import * as T from 'three';
import {CITY,WATER} from './far-data.js';

export function quayProfile(ground,water){
 const ring=WATER.find(w=>w.y===-11).o;
 const heights=new Map();
 for(let i=0;i<water.count;i++)heights.set(water.getX(i)+','+water.getZ(i),water.getY(i));
 const start=ring.findIndex((x,i)=>i%2===0&&x===386&&ring[i+1]===-170);
 const trace=[];
 if(start<0)throw Error('Missing Avlabari bank');
 for(let i=start;trace.length<ring.length/2;i=(i-2+ring.length)%ring.length){
  const x=ring[i],z=ring[i+1],y=heights.get(x+','+z);
  if(!Number.isFinite(y))throw Error('Missing far-water corner');
  trace.push([x,y,z]);
  if(x===952&&z===193)break
 }
 if(trace.at(-1)[0]!==952||trace.at(-1)[2]!==193)throw Error('Missing downstream bend');
 const rows=[];
 for(let i=1;i<trace.length;i++){
  const a=trace[i-1],b=trace[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/10);
  for(let k=i===1?0:1;k<=n;k++)rows.push(a.map((v,j)=>v+(b[j]-v)*k/n))
 }
 return rows.map(([x,y,z],i)=>{
  const a=rows[Math.max(0,i-1)],b=rows[Math.min(i+1,rows.length-1)];
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[2]-a[2])/l,dz=(a[0]-b[0])/l;
  const point=(d,h)=>[x+dx*d,h,z+dz*d],land=d=>ground(x+dx*d,z+dz*d);
  const top=Math.max(y+3.1,land(1)+1.3,land(6)+.5);
  return {x,y,z,point,land,top}
 })
}

export function riverbank(ground,water){
 const rows=quayProfile(ground,water),pos=[],colors=[];
 function tri(a,b,c,col){
  pos.push(...a,...b,...c);
  colors.push(...col,...col,...col)
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(c,d,a,col)}
 // All sections in the same batch. The rear edge descends into the hillside.
 function section({point:p,land,top:h,y}){
  return [p(0,Math.min(y,land(0))-1),p(.4,h-.38),p(.32,h),p(1.1,h),p(1.1,h-.55),p(6,h-.65),p(10,land(10)-.45)]
 }
 const stone=[[.28,.238,.19],[.52,.449,.35],[.61,.54,.43],[.31,.28,.24],[.4,.36,.30],[.24,.225,.14]];
 let prev=section(rows[0]);
 for(const row of rows.slice(1)){
  const curr=section(row);
  for(let j=0;j<stone.length;j++)quad(prev[j],curr[j],curr[j+1],prev[j+1],stone[j]);
  prev=curr
 }
 for(const row of [rows[0],rows.at(-1)]){
  const edge=section(row),foot=row.point(3,Math.min(row.land(3),row.land(10),row.y)-1);
  for(let j=0;j<stone.length;j++)tri(foot,edge[j],edge[j+1],stone[0])
 }
 const buildings=[];
 for(let i=0;i<CITY.length;i+=7){
  const [x,z,a,b]=CITY.slice(i,i+4);
  if(x>315&&x<1030&&z>-260&&z<260)buildings.push([x,z,.5*Math.hypot(a,b)])
 }
 // Low, uneven groups of plane trees interrupt the silhouette. Leave
 // occasional open runs and keep trunks outside the skyline footprints.
 const shape=new T.IcosahedronGeometry(1),v=shape.attributes.position;
 let seed=805;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [i,row] of rows.entries()){
  if(i===0||i===rows.length-1||Math.sin(i*.59)+Math.sin(i*.27)<-.75||rand()<.19)continue;
  const [x,,z]=row.point(3.4+rand()*2.2,0);
  if(buildings.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+2))continue;
  const y=row.top-.8,r=2.4+rand()*2.2,h=r*(1.24+rand()*.48),leaf=.65+rand()*.5;
  for(let k=0;k<4;k++){
   const tip=(j,d)=>[x+.23*Math.cos(j*Math.PI/2),y+d,z+.23*Math.sin(j*Math.PI/2)];
   quad(tip(k,0),tip(k+1,0),tip(k+1,h),tip(k,h),[.084,.069,.052])
  }
  for(let j=0;j<3;j++){
   const X=x+(j-1)*r*.58,Z=z+(rand()-.5)*r,H=y+h+(j===1?.48:.06)*r;
   const R=r*(.62+rand()*.28);
   for(let k=0;k<v.count;k++){
    const t=v.getY(k),a=leaf*(.7+.32*t);
    pos.push(X+R*v.getX(k),H+R*t,Z+R*v.getZ(k));
    colors.push(.124*a,.164*a,.053*a)
   }
  }
 }
 shape.dispose();
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Uint8BufferAttribute(colors.map(q=>Math.round(q*255)),3,true));
 geo.computeVertexNormals();
 const normals=geo.attributes.normal.array;
 geo.setAttribute('normal',new T.Int8BufferAttribute(Int8Array.from(normals,q=>Math.round(q*127)),3,true));
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name='avlabari-quay';return mesh
}
