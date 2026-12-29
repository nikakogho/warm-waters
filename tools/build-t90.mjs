// "T-90" by alexxx_xarchenko (CC-BY 4.0, https://sketchfab.com/3d-models/t-90-9bb8af8876a6478aa92089eff058d4db)
// -> src/vehicles/t90-data.js. The raw model (304,000 triangles, sorted by paint, 13,000 loose pieces) is not shipped.
//   node tools/build-t90.mjs <folder>/scene.gltf [--parts]     --parts paints every part in its own colour, to check the sorting
import fs from 'node:fs';import {NodeIO} from '@gltf-transform/core';import {MeshoptSimplifier as MS} from 'meshoptimizer';
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';
await MS.ready;
const S=.2443,X0=-1.785,Y0=.15,debug=process.argv.includes('--parts');   // source: +X forward, y up, one unit = S metres
const RING=[-.945,5.0],TRUN=[4.0,6.275],ROAD=[8.18,4.92,1.66,-1.60,-4.86,-8.12],AXLE=1.795,DRIVE=[-11.04,2.715],IDLE=[11.125,2.705];
const doc=await new NodeIO().read(process.argv[2]),pieces=[];
for(const q of doc.getRoot().listNodes()){const m=q.getMesh();if(!m)continue;const M=q.getWorldMatrix();for(const p of m.listPrimitives()){
 const a=p.getAttribute('POSITION').getArray(),n=a.length/3,ix=p.getIndices()?.getArray()??Uint32Array.from({length:n},(_,i)=>i),pos=[],key=new Map(),id=new Int32Array(n);
 for(let i=0;i<n;i++){const v=[0,1,2].map(k=>M[k]*a[i*3]+M[4+k]*a[i*3+1]+M[8+k]*a[i*3+2]+M[12+k]),s=v.map(x=>Math.round(x*2000)).join();if(!key.has(s)){key.set(s,pos.length);pos.push(v)}id[i]=key.get(s)}
 const up=Int32Array.from(pos,(_,i)=>i),f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},by=new Map();
 for(let i=0;i<ix.length;i+=3){up[f(id[ix[i+1]])]=f(id[ix[i]]);up[f(id[ix[i+2]])]=f(id[ix[i]])}
 for(let i=0;i<ix.length;i+=3){const t=[id[ix[i]],id[ix[i+1]],id[ix[i+2]]];if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;const c=f(t[0]);if(!by.has(c))by.set(c,[]);by.get(c).push(t)}
 for(const tris of by.values()){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const t of tris)for(const i of t)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],pos[i][k]);hi[k]=Math.max(hi[k],pos[i][k])}
  pieces.push({mat:+p.getMaterial().getName().replace('lambert',''),pos,tris,lo,hi,mid:lo.map((v,k)=>(v+hi[k])/2),size:lo.map((v,k)=>hi[k]-v)})}}}

// ---- sorting
const round=(p,[x,y],r)=>[[p.lo[0],p.lo[1]],[p.hi[0],p.lo[1]],[p.lo[0],p.hi[1]],[p.hi[0],p.hi[1]]].every(([a,b])=>Math.hypot(a-x,b-y)<r*1.44)&&p.lo[0]>x-r&&p.hi[0]<x+r&&p.lo[1]>y-r&&p.hi[1]<y+r;
function part(p){
 if(p.mat===4)return 'track';
 const side=Math.min(Math.abs(p.lo[2]),Math.abs(p.hi[2]));
 if(side>4.15&&Math.abs(p.mid[2])<6.75){
  const i=ROAD.findIndex(x=>round(p,[x,AXLE],1.56));if(i>=0)return 'road'+i+(p.mid[2]>0?'R':'L');
  if(round(p,DRIVE,1.36))return 'drive'+(p.mid[2]>0?'R':'L');if(round(p,IDLE,1.05))return 'idler'+(p.mid[2]>0?'R':'L')
 }
 if(p.hi[0]>5.3&&p.lo[1]>5.7&&p.hi[1]<6.85&&Math.abs(p.mid[2])<.5||p.mat===19)return 'gun';
 const d=Math.hypot(p.mid[0]-RING[0],p.mid[2]);
 if(p.mid[1]>5.62&&p.mid[0]>-10.2&&p.hi[0]<10||p.size[0]>9&&p.lo[1]>4.7&&p.size[2]>9)return 'turret';
 return 'hull'
}
const groups={hull:[],turret:[],gun:[],road:[],drive:[],idler:[]};let dropped=0;
for(const p of pieces){let g=part(p);if(g==='track')continue;
 if(g==='road2L'||g==='driveL'||g==='idlerL')g=g.replace(/\d?L$/,'');else if(/^(road|drive|idler)./.test(g))continue; // one of each is enough
 const big=Math.max(...p.size),mid=[...p.size].sort((a,b)=>b-a)[1];
 if(big<(g==='road'||g==='drive'||g==='idler'?.12:.2)||mid<.035&&big<1.2){dropped++;continue}
 groups[g].push(p)}
console.log('pieces',pieces.length,'too small',dropped,Object.entries(groups).map(([k,l])=>k+' '+l.length+'/'+l.reduce((s,p)=>s+p.tris.length,0)).join('  '));

// ---- into game axes and metres, each part round its own pivot
const PIV={hull:[X0,Y0,0],turret:[RING[0],RING[1],0],gun:[TRUN[0],TRUN[1],0],road:[ROAD[2],AXLE,-5.45],drive:[...DRIVE,-5.45],idler:[...IDLE,-5.45]};
const out=(v,o)=>[-(v[2]-o[2])*S,(v[1]-o[1])*S,(v[0]-o[0])*S];
// paint by the artist's material: [linear r,g,b]
const lin=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]};
const PAINT={3:0x5f684c,15:0x59624a,16:0x687154,18:0x646c50,19:0x5f684c,20:0x646c50,22:0x3a3d36,23:0x4d553f,17:0x3a3d36,24:0x232624,13:0x262826,26:0x101110,5:0x2d2e2b,7:0x2b2d2c,8:0x34484e,9:0xb9c3c4,6:0x4f4d45,14:0x262725,12:0xa3231a,11:0xa3231a,25:0x7d4a2c,10:0x7d1d17};
const shade={hull:0x7090d0,turret:0xd07040,gun:0xe0d040,road:0x50c060,drive:0xc050c0,idler:0x40c0c0};
const ray=(bvh,o,d,far)=>bvh.raycastFirst(new T.Ray(o,d),T.DoubleSide,0,far);
const sphere=n=>Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.399963;return new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)}),DIR=sphere(96);
const soup=l=>{const a=[];for(const p of l)for(const t of p.tris)for(const i of t)a.push(...p.pos[i]);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(a),3));return new MeshBVH(g)};
const TARGET={hull:8600,turret:6800,gun:900,road:760,drive:620,idler:520};
const code=[];let total=0;
for(const [name,list] of Object.entries(groups)){
 // inside pieces: nothing on them can see out of their own part
 const bvh=soup(list),o=new T.Vector3(),keep=[];
 for(const p of list){let seen=0;const step=Math.max(1,Math.floor(p.tris.length/40));
  for(let i=0;i<p.tris.length&&seen<2;i+=step){const [a,b,c]=p.tris[i].map(j=>new T.Vector3(...p.pos[j]));const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();o.copy(a).add(b).add(c).divideScalar(3);
   for(const d of DIR){const s=d.dot(n);if(s<.05)continue;if(!ray(bvh,o.clone().addScaledVector(n,.006),d,60)){seen++;break}}}
  if(seen)keep.push(p)}
 // slim: every piece by itself, large ones first in line for triangles
 const n0=keep.reduce((s,p)=>s+p.tris.length,0);let err=.012,made;
 for(let round=0;round<14;round++){made=keep.map(p=>{const map=new Map(),v=[],ix=[];for(const t of p.tris)for(const i of t){if(!map.has(i)){map.set(i,map.size);v.push(...p.pos[i])}ix.push(map.get(i))}
   const pos=new Float32Array(v),[r]=MS.simplify(new Uint32Array(ix),pos,3,0,err,['ErrorAbsolute']);return {p,pos,ix:r}});
  if(made.reduce((s,m)=>s+m.ix.length/3,0)<=TARGET[name])break;err*=1.22}
 made=made.filter(m=>m.ix.length);
 const P=[],N=[],C=[],I=[],pool=new Map(),at=PIV[name];
 const all=soup(made.map(m=>({pos:Array.from({length:m.pos.length/3},(_,i)=>[...m.pos.subarray(i*3,i*3+3)]),tris:Array.from({length:m.ix.length/3},(_,i)=>[...m.ix.subarray(i*3,i*3+3)])})));
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(const m of made){const tone=1+(rnd()-.5)*.16,base=lin(debug?shade[name]:PAINT[m.p.mat]??0x646c50),face=[],near=new Map();
  for(let i=0;i<m.ix.length;i+=3){const q=[0,1,2].map(k=>new T.Vector3().fromArray(m.pos,m.ix[i+k]*3)),n=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));const area=n.length();if(area<1e-7)continue;n.divideScalar(area);const f={q,n,area,id:[m.ix[i],m.ix[i+1],m.ix[i+2]]};face.push(f);for(const j of f.id){if(!near.has(j))near.set(j,[]);near.get(j).push(f)}}
  for(const f of face)for(let k=0;k<3;k++){const n=new T.Vector3();for(const g of near.get(f.id[k]))if(g.n.dot(f.n)>.78)n.addScaledVector(g.n,g.area);n.normalize();
   // contact shade from the finished part, pulled a little towards the middle of the face
   const a=f.q[k].clone().lerp(f.q[0].clone().add(f.q[1]).add(f.q[2]).divideScalar(3),.12).addScaledVector(f.n,.02);let open=0,sum=0;
   for(const d of DIR){const w=d.dot(n);if(w<=.02)continue;sum+=w;const h=ray(all,a,d,4.5);open+=w*(h?Math.min(1,h.distance/4.5)*.8:1)}
   const ao=.34+.66*(sum?open/sum:1),g=out(f.q[k].toArray(),at),high=name==='turret'||name==='gun'?1:Math.min(1,Math.max(0,(f.q[k].y-1)/4)),dust=(name==='hull'?.42*(1-high):0)+.13*Math.max(0,n.y),earth=lin(0x8a7d62);
   const col=debug?base:base.map((c,j)=>Math.min(1,(c*tone*(1-dust)+earth[j]*.8*dust)*ao)),nn=[-n.z,n.y,n.x],row=[...g.map(v=>Math.round(v*4000)),...nn.map(v=>Math.round(v*127)),...col.map(c=>Math.round(Math.sqrt(c)*255))],s=row.join();
   if(!pool.has(s)){pool.set(s,P.length/3);P.push(...row.slice(0,3));N.push(...row.slice(3,6));C.push(...row.slice(6))}I.push(pool.get(s))}}
 if(P.length/3>65535)throw Error(name+' too large');total+=I.length/3;
 const b=t=>Buffer.from(t.buffer).toString('base64');
 code.push(` ${name}:{p:'${b(new Int16Array(P))}',\n  n:'${b(new Int8Array(N))}',\n  c:'${b(new Uint8Array(C))}',\n  i:'${b(new Uint16Array(I))}'}`);
 console.log(name,'seen',keep.length,'of',list.length,'|',n0,'->',I.length/3,'triangles,',P.length/3,'corners, error',(err*S*1000).toFixed(1)+' mm')}
fs.writeFileSync('src/vehicles/t90-data.js',`// Made by tools/build-t90.mjs, do not edit. Based on "T-90" by alexxx_xarchenko, CC-BY 4.0,\n// https://sketchfab.com/3d-models/t-90-9bb8af8876a6478aa92089eff058d4db (slimmed, repainted, split into moving parts).\n// Little-endian base64: p int16 position in 1/4000 m, n int8 normal, c uint8 square root of linear colour, i uint16 index.\nexport const T90={\n${code.join(',\n')}\n};\n`);
console.log('triangles',total,'file kB',Math.round(fs.statSync('src/vehicles/t90-data.js').size/1024));
