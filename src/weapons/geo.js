// Small solid-modelling kit for the view models. Metres, forward = -z, up = +y, right = +x.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function fromTris(tris){const g=new THREE.BufferGeometry(),p=new Float32Array(tris.length*3);tris.forEach((v,i)=>{p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z});g.setAttribute('position',new THREE.BufferAttribute(p,3));g.computeVertexNormals();return g}
// Chamfered box. Chamfer faces later receive the edge-wear tint.
export function box(w,h,d,c=.0015){const H=[w/2,h/2,d/2];c=Math.min(c,H[0]*.8,H[1]*.8,H[2]*.8);const T=[],n=V(),a=V(),b=V(),m=V();
 const P=(s,ax)=>V(...[0,1,2].map(i=>s[i]*(i===ax?H[i]:H[i]-c)));
 const quad=(q)=>{for(let i=1;i<q.length-1;i++){a.subVectors(q[i],q[0]);b.subVectors(q[i+1],q[0]);n.crossVectors(a,b);m.copy(q[0]).add(q[i]).add(q[i+1]);n.dot(m)>0?T.push(q[0],q[i],q[i+1]):T.push(q[0],q[i+1],q[i])}};
 for(let ax=0;ax<3;ax++){const u=(ax+1)%3,v=(ax+2)%3;for(const s of[-1,1]){const S=(a,b)=>{const r=[0,0,0];r[ax]=s;r[u]=a;r[v]=b;return r};quad([P(S(-1,-1),ax),P(S(1,-1),ax),P(S(1,1),ax),P(S(-1,1),ax)]);
  for(const t of[-1,1]){const E=e=>{const r=[0,0,0];r[ax]=s;r[u]=t;r[v]=e;return r};quad([P(E(-1),ax),P(E(1),ax),P(E(1),u),P(E(-1),u)])}}}
 for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const s=[x,y,z];quad([P(s,0),P(s,1),P(s,2)])}
 const g=fromTris(T);g.userData.flat=true;return g}
// Side profile [[z,y],...] extruded to width w (centred on x). Curves: pass a THREE.Shape in (-z,y) space instead.
export function ext(pts,w,b=.0015,opt={}){let sh=pts;if(Array.isArray(pts)){sh=new THREE.Shape(pts.map(([z,y])=>new THREE.Vector2(-z,y)));for(const h of opt.holes||[])sh.holes.push(new THREE.Path(h.map(([z,y])=>new THREE.Vector2(-z,y))))}
 const g=new THREE.ExtrudeGeometry(sh,{depth:w-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:opt.round?4:1,curveSegments:opt.curve||8});g.translate(0,0,-(w-2*b)/2);g.rotateY(Math.PI/2);
 if(opt.round)return smooth(g,opt.angle||50);const f=g.index?g.toNonIndexed():g;f.computeVertexNormals();f.userData.flat=true;return f}
export const smoothPath=(pts,closed=true,n=40)=>new THREE.SplineCurve(pts.map(([z,y])=>new THREE.Vector2(z,y)).concat(closed?[new THREE.Vector2(...pts[0])]:[])).getPoints(n).slice(0,closed?-1:undefined).map(p=>[p.x,p.y]);
// Lathe about the z axis: [[radius,z],...]. Hard edges are kept by duplicating profile points.
// Run the profile from high z to low z: that side faces out (low to high = seen from inside, as in a bore).
export function lathe(prof,seg=20){const T=[];const N=[];for(let i=0;i<prof.length-1;i++){const[r0,z0]=prof[i],[r1,z1]=prof[i+1],dr=r1-r0,dz=z1-z0,l=Math.hypot(dr,dz)||1,nr=-dz/l,nz=dr/l;
  for(let k=0;k<seg;k++){const a=k/seg*Math.PI*2,b=(k+1)/seg*Math.PI*2,q=(r,z,t)=>V(r*Math.cos(t),r*Math.sin(t),z),nn=t=>V(nr*Math.cos(t),nr*Math.sin(t),nz);
   const A=q(r0,z0,a),B=q(r1,z1,a),C=q(r1,z1,b),D=q(r0,z0,b),na=nn(a),nb=nn(b);if(r1>1e-6){T.push(A,B,C);N.push(na,na,nb)}if(r0>1e-6){T.push(A,C,D);N.push(na,nb,nb)}}}
 const g=fromTris(T),n=g.attributes.normal;N.forEach((v,i)=>n.setXYZ(i,v.x,v.y,v.z));return g}
// Solid cylinder from z=0 to z=-len with chamfers; bore>0 leaves an open muzzle.
export function cyl(r,len,{r2=r,bore=0,seg=20,c=.0008}={}){const z=-len;return lathe([[0,0],[r-c,0],[r,-c],[r2,z+c],[r2-c,z],...(bore?[[bore,z],[bore,z+Math.min(.03,len*.8)],[0,z+Math.min(.03,len*.8)]]:[[0,z]])],seg)}
export function tube(points,r,seg=24,rad=8,closed=false){return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>V(...p)),closed),seg,r,rad,closed)}
export function smooth(g,deg=40){g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),c=Math.cos(deg*Math.PI/180),k=i=>`${Math.round(p.getX(i)*2e4)},${Math.round(p.getY(i)*2e4)},${Math.round(p.getZ(i)*2e4)}`,F=[];
 for(let i=0;i<p.count;i++){F.push(V().fromBufferAttribute(n,i));const q=k(i);(m.get(q)||m.set(q,[]).get(q)).push(i)}
 const o=V();for(const l of m.values())for(const i of l){o.set(0,0,0);for(const j of l)if(F[i].dot(F[j])>c)o.add(F[j]);o.normalize();n.setXYZ(i,o.x,o.y,o.z)}return g}
const SCALE={steel:9,wood:5,cloth:22,brass:9,skin:12,poly:9,glass:9};
// Collects geometry, merges by material.
export class Part{
 constructor(){this.b={}}
 add(g,mat,color,{p=[0,0,0],r=[0,0,0],s=1,wear=mat==='steel'?1:.35}={}){
  const flat=g.userData.flat;g=g.index?g.toNonIndexed():g.clone();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
  const P=g.attributes.position,N=g.attributes.normal,n=P.count,uv=new Float32Array(n*2),col=new Float32Array(n*3),c=new THREE.Color(color),k=SCALE[mat]||9,off=(this.seed=(this.seed||0)+.37)%1;
  for(let i=0;i<n;i+=3){let ax=0,ay=0,az=0;for(let j=0;j<3;j++){ax+=Math.abs(N.getX(i+j));ay+=Math.abs(N.getY(i+j));az+=Math.abs(N.getZ(i+j))}ax/=3;ay/=3;az/=3;
   const edge=flat&&wear&&Math.max(ax,ay,az)<.93&&(ax>.15);const e=edge?1+wear*1.5:1;
   for(let j=i;j<i+3;j++){const x=P.getX(j),y=P.getY(j),z=P.getZ(j);if(ax>=ay&&ax>=az){uv[j*2]=z*k+off;uv[j*2+1]=y*k}else if(ay>=az){uv[j*2]=z*k+off;uv[j*2+1]=x*k+off}else{uv[j*2]=x*k+off;uv[j*2+1]=y*k}
    col[j*3]=c.r*e+(edge&&mat==='steel'?.035*wear:0);col[j*3+1]=c.g*e+(edge&&mat==='steel'?.034*wear:0);col[j*3+2]=c.b*e+(edge&&mat==='steel'?.032*wear:0)}}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.applyMatrix4(new THREE.Matrix4().compose(V(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r,'YXZ')),typeof s==='number'?V(s,s,s):V(...s)));
  if(typeof s!=='number'&&s[0]*s[1]*s[2]<0){for(const a of Object.values(g.attributes)){const q=a.itemSize;for(let i=0;i<n;i+=3)for(let j=0;j<q;j++){const t=a.array[(i+1)*q+j];a.array[(i+1)*q+j]=a.array[(i+2)*q+j];a.array[(i+2)*q+j]=t}}}
  (this.b[mat]=this.b[mat]||[]).push(g);return this}
 build(M,name=''){const G=new THREE.Group();G.name=name;for(const k in this.b){const m=new THREE.Mesh(mergeGeometries(this.b[k]),M[k]);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.renderOrder=5;G.add(m)}return G}}

// Rounded solid along z through [[z,y,halfWidth,halfHeight],...] (stocks, fore-ends). e<1 squares the section off.
export function loft(st,e=.72,seg=22){const pos=[],idx=[],n=seg+1;for(const[z,y,rx,ry]of st)for(let k=0;k<n;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pos.push(Math.sign(c)*Math.abs(c)**e*rx,y+Math.sign(s)*Math.abs(s)**e*ry,z)}
 for(let i=0;i<st.length-1;i++)for(let k=0;k<seg;k++){const a=i*n+k,c=a+n;idx.push(a,c,a+1,a+1,c,c+1)}
 for(const[i,f]of[[0,1],[st.length-1,0]]){const c=pos.length/3;pos.push(0,st[i][1],st[i][0]);for(let k=0;k<seg;k++){const a=c+1+k;pos.push(...pos.slice((i*n+k)*3,(i*n+k)*3+3));if(k<seg-1)f?idx.push(c,a,a+1):idx.push(c,a+1,a)}f?idx.push(c,c+seg,c+1):idx.push(c,c+1,c+seg)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
