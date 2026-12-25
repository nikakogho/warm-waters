// Geometry kit: builds one skinned, vertex-coloured BufferGeometry out of lofted clothing/anatomy volumes.
// Everything is authored in rest pose (character faces -z, arms hang down, every bone has identity rest rotation).
import * as THREE from 'three';
const _v=new THREE.Vector3(),_c=new THREE.Color();
const colCache=new Map();
export const col=c=>{if(Array.isArray(c))return c;let r=colCache.get(c);if(!r){_c.set(c);r=[_c.r,_c.g,_c.b];colCache.set(c,r)}return r};
export const mix=(a,b,t)=>{a=col(a);b=col(b);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
export const shade=(c,k)=>{c=col(c);return[c[0]*k,c[1]*k,c[2]*k]};
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
// Surface presets: [roughness, metalness, fabric weave strength, camo blotch strength]
export const S={cloth:[.92,0,.8,0],camo:[.92,0,.8,1],wool:[1,0,1,0],knit:[1,0,.95,0],leather:[.52,0,.25,0],skin:[.62,0,.08,0],hair:[.72,0,.7,0],rubber:[.78,0,.15,0],nylon:[.8,0,.55,0],metal:[.42,.85,.05,0],dark:[.5,.55,.05,0],paint:[.6,.15,.12,0],glass:[.12,.3,0,0],wood:[.55,0,.35,0],eye:[.18,0,0,0]};
export class Kit{
 constructor({lod=0}={}){this.lod=lod;this.k=[.92,.5,.32][lod];this.p=[];this.n=[];this.c=[];this.s=[];this.si=[];this.sw=[];this.i=[];this.m=new THREE.Matrix4();this.stack=[];this.w=[[0,1]]}
 at(m,fn){this.stack.push(this.m);this.m=this.m.clone().multiply(m);fn();this.m=this.stack.pop();return this}
 bone(w,fn){const o=this.w;this.w=typeof w==='number'?[[w,1]]:w;fn();this.w=o;return this}
 both(fn){fn(1);this.at(M(0,0,0,0,0,0,-1,1,1),()=>fn(-1));return this} // authored on +x (right), mirrored to -x
 fine(fn){if(this.lod===0)fn();return this} // details that vanish at distance
 mid(fn){if(this.lod<2)fn();return this}
 seg(n,min=4){return Math.max(min,Math.round(n*this.k))}
 // rows: [{pts:[[x,y,z]..], c, s, ao, w, sharp, pole}]. Colour/surface of row i applies to the band i -> i+1.
 surface(rows,{closed=true,cf=null,wf=null,open=false}={}){
  const R=rows.length,N=rows[0].pts.length,P=[];for(const r of rows){const a=[];for(const q of r.pts){_v.set(q[0],q[1],q[2]).applyMatrix4(this.m);a.push(_v.x,_v.y,_v.z)}P.push(a)}
  // orientation from signed volume about the centroid, so mirrored or reversed lofts always face out
  let cx=0,cy=0,cz=0;for(const a of P)for(let j=0;j<N;j++){cx+=a[j*3];cy+=a[j*3+1];cz+=a[j*3+2]}cx/=R*N;cy/=R*N;cz/=R*N;
  const J=closed?N:N-1,tri=[];let vol=0;
  const add=(b,r0,j0,r1,j1,r2,j2)=>{const A=P[r0],B=P[r1],C=P[r2],ax=A[j0*3]-cx,ay=A[j0*3+1]-cy,az=A[j0*3+2]-cz,bx=B[j1*3]-cx,by=B[j1*3+1]-cy,bz=B[j1*3+2]-cz,qx=C[j2*3]-cx,qy=C[j2*3+1]-cy,qz=C[j2*3+2]-cz;
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=qx-ax,vy=qy-ay,vz=qz-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*nx+ny*ny+nz*nz<1e-16)return;vol+=nx*ax+ny*ay+nz*az;tri.push([b,r0,j0,r1,j1,r2,j2,nx,ny,nz])};
  for(let i=0;i<R-1;i++)for(let j=0;j<J;j++){const k=(j+1)%N;add(i,i,j,i+1,j,i,k);add(i,i,k,i+1,j,i+1,k)}
  const flip=open?(this.m.determinant()<0?-1:1):(vol<0?-1:1);
  const up=rows.map(()=>new Float32Array(N*3)),dn=rows.map((r,i)=>r.sharp?new Float32Array(N*3):up[i]); // up: used by band above row, dn: band below
  for(const t of tri){const[b,r0,j0,r1,j1,r2,j2,nx,ny,nz]=t;for(const[r,j]of[[r0,j0],[r1,j1],[r2,j2]]){const a=r===b?up[r]:dn[r];a[j*3]+=nx*flip;a[j*3+1]+=ny*flip;a[j*3+2]+=nz*flip}}
  rows.forEach((r,i)=>{if(!r.pole)return;for(const a of up[i]===dn[i]?[up[i]]:[up[i],dn[i]]){let x=0,y=0,z=0;for(let j=0;j<N;j++){x+=a[j*3];y+=a[j*3+1];z+=a[j*3+2]}for(let j=0;j<N;j++){a[j*3]=x;a[j*3+1]=y;a[j*3+2]=z}}});
  const emit=(i,band,nrm)=>{const base=this.p.length/3,r=rows[i],br=rows[band],C=col(br.c??0x888888),sf=br.s||S.cloth,ao=r.ao??1;for(let j=0;j<N;j++){const x=P[i][j*3],y=P[i][j*3+1],z=P[i][j*3+2];this.p.push(x,y,z);let nx=nrm[j*3],ny=nrm[j*3+1],nz=nrm[j*3+2];const l=Math.hypot(nx,ny,nz)||1;this.n.push(nx/l,ny/l,nz/l);
    const q=cf?cf(r.pts[j],i,j,C):null,cc=q||C;this.c.push(cc[0]*ao,cc[1]*ao,cc[2]*ao);this.s.push(...sf);this.weights(wf?wf(x,y,z,r):(r.w||this.w))}return base};
  const lo=[],hi=[];for(let i=0;i<R;i++){const a=i>0,b=i<R-1,diff=a&&b&&(r=>r.sharp||(rows[i-1].c??0)!==(r.c??0)||rows[i-1].s!==r.s)(rows[i]);if(diff){lo[i]=emit(i,i-1,dn[i]);hi[i]=emit(i,i,up[i])}else lo[i]=hi[i]=emit(i,b?i:i-1,b?up[i]:dn[i])}
  for(const[b,r0,j0,r1,j1,r2,j2]of tri){const V=(r,j)=>(r===b?hi[r]:lo[r])+j;if(flip>0)this.i.push(V(r0,j0),V(r1,j1),V(r2,j2));else this.i.push(V(r0,j0),V(r2,j2),V(r1,j1))}return this}
 weights(w){let a=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),t=0;for(const q of a)t+=q[1];for(let k=0;k<4;k++){this.si.push(a[k]?a[k][0]:0);this.sw.push(a[k]?a[k][1]/t:0)}}
 // Loft along y. ring: {y, x(offset), z(offset), rx, rf(front), rb(back), n(superellipse), c, s, ao, w, sharp, tilt} or [y,rx,rf,rb]
 loft(rings,{seg=16,c,s=S.cloth,cap0=true,cap1=true,round0=false,round1=false,f=null,cf=null,wf=null,n=2,arc=null,lodKeep=false,warp=0}={}){
  let R=rings.map(r=>Array.isArray(r)?{y:r[0],rx:r[1],rf:r[2]??r[1],rb:r[3]??r[2]??r[1]}:r).map(r=>({x:0,z:0,n,ao:1,...r,rf:r.rf??r.rz??r.rx,rb:r.rb??r.rz??r.rf??r.rx}));
  let cc=c,cs=s;for(const r of R){if(r.c!=null)cc=r.c;if(r.s)cs=r.s;r.c=cc;r.s=cs;} // colours carry upward until changed
  if(this.lod&&!lodKeep)R=R.filter((r,i)=>i===0||i===R.length-1||!r.o);
  const N=this.seg(seg,5),ends=(r,rd,sg)=>{const o=[];if(rd&&this.lod<2){for(const[a,b]of this.lod?[[.55,.8]]:[[.45,.62],[.85,.92]].reverse().map(q=>q))o.push({...r,y:r.y+sg*rd*b,rx:r.rx*Math.sqrt(1-b*b),rf:r.rf*Math.sqrt(1-b*b),rb:r.rb*Math.sqrt(1-b*b),sharp:false})}return o};
  const a=R[0],b=R[R.length-1],dir=Math.sign(b.y-a.y)||1,all=[];
  if(cap0){all.push({...a,y:a.y-dir*(round0||0),rx:0,rf:0,rb:0,pole:true,sharp:false});if(round0){const e=ends(a,round0,-dir);all.push(...e)}}
  R.forEach((r,i)=>all.push(i===0&&cap0&&!round0||i===R.length-1&&cap1&&!round1?{...r,sharp:true}:r));
  if(cap1){if(round1){const e=ends(b,round1,dir).reverse();all.push(...e)}all.push({...b,y:b.y+dir*(round1||0),rx:0,rf:0,rb:0,pole:true,sharp:false})}
  const closed=!arc,rows=all.map((r,i)=>({...r,pts:Array.from({length:N},(_,j)=>{let t=arc?arc[0]+(arc[1]-arc[0])*j/(N-1):j/N*Math.PI*2;if(warp)t-=warp*Math.cos(t);const cs=Math.cos(t),sn=Math.sin(t),e=2/r.n,x=Math.sign(cs)*Math.abs(cs)**e*r.rx,z=Math.sign(sn)*Math.abs(sn)**e*(sn<0?r.rf:r.rb);
    let q=[x+r.x,r.y+(r.tilt||0)*z+(r.roll||0)*x,z+r.z];if(f&&!r.pole)q=f(q,t,r,i)||q;return q})}));
  return this.surface(rows,{closed,cf,wf,open:!!arc})}
 // Rounded box with bevelled edges
 box(w,h,d,{c,s=S.nylon,b=.006,ao0=.82,taper=1,tz=taper}={}){const x=w/2,y=h/2,z=d/2,q=(w,d,y,e)=>[[w-e,y,-d],[w,y,-d+e],[w,y,d-e],[w-e,y,d],[-w+e,y,d],[-w,y,d-e],[-w,y,-d+e],[-w+e,y,-d]],B=Math.min(b,x*.9,y*.9,z*.9),t=taper;
  const rows=[{pts:q(0,0,-y,0),pole:true,c,s,ao:ao0},{pts:q(x-B,z-B,-y,B*.5),c,s,sharp:true,ao:ao0},{pts:q(x,z,-y+B,B),c,s,ao:ao0},{pts:q(x*t,z*tz,y-B,B),c,s},{pts:q(x*t-B,z*tz-B,y,B*.5),c,s,sharp:true},{pts:q(0,0,y,0),pole:true,c,s}];return this.surface(rows)}
 ball(rx,ry,rz,{c,s=S.cloth,seg=14,rings=8,f=null,cf=null,y0=-1,y1=1,ao0=1,cap=true}={}){const K=this.seg(rings,4),r=[];const a0=Math.asin(y0),a1=Math.asin(y1);for(let i=0;i<=K;i++){const a=a0+(a1-a0)*i/K,q=Math.cos(a);r.push({y:Math.sin(a)*ry,rx:Math.max(q*rx,0),rf:Math.max(q*rz,0),rb:Math.max(q*rz,0),c,s,pole:q<1e-4,ao:ao0+(1-ao0)*i/K})}return this.loft(r,{seg,f,cf,c,s,cap0:cap&&y0>-1,cap1:cap&&y1<1})}
 // Tube through points: [[x,y,z,r],...]; radius may be [rx,rz]
 tube(pts,{c,s=S.cloth,seg=8,up=[0,0,1],flat=1,ws=null,round=true,cf=null}={}){const N=this.seg(seg,4),V=pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])),U=new THREE.Vector3(...up),t=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),rows=[];
  const ring=(i,off,k)=>{t.subVectors(V[Math.min(i+1,V.length-1)],V[Math.max(i-1,0)]).normalize();a.crossVectors(U,t).normalize();if(a.lengthSq()<.5)a.set(1,0,0);b.crossVectors(t,a);const r=pts[i][3]*k;const o=V[i].clone().addScaledVector(t,off);return Array.from({length:N},(_,j)=>{const h=j/N*Math.PI*2,x=Math.cos(h)*r,y=Math.sin(h)*r*flat;return[o.x+a.x*x+b.x*y,o.y+a.y*x+b.y*y,o.z+a.z*x+b.z*y]})};
  const L=V.length-1,w=i=>ws?ws[i]:undefined,r0=pts[0][3],r1=pts[L][3];rows.push({pts:ring(0,round?-r0:0,0),pole:true,w:w(0)});if(round)rows.push({pts:ring(0,-r0*.6,.78),w:w(0)});for(let i=0;i<=L;i++)rows.push({pts:ring(i,0,1),w:w(i),sharp:!round&&(i===0||i===L)});if(round)rows.push({pts:ring(L,r1*.6,.78),w:w(L)});rows.push({pts:ring(L,round?r1:0,0),pole:true,w:w(L)});
  for(const r of rows){r.c=c;r.s=s;if(!r.w)delete r.w}return this.surface(rows,{cf})}
 // Cylinder along -z (gun parts) from z0 to z1
 rod(x,y,z0,z1,r,{c,s=S.dark,seg=10,r1=r,flat=1}={}){return this.at(M(x,y,z0,-Math.PI/2),()=>this.loft([{y:0,rx:r,rf:r*flat},{y:z0-z1,rx:r1,rf:r1*flat}],{seg,c,s}))}
 build(){const g=new THREE.BufferGeometry(),n=this.p.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  g.setAttribute('aSurf',new THREE.BufferAttribute(new Uint8Array(this.s.map(x=>Math.round(x*255))),4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(this.si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(this.sw.map(x=>Math.round(x*255))),4,true));g.setIndex(n>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));return g}}
// Shared character material: vertex colour + per-vertex roughness/metalness, procedural weave, fold and camo detail in rest space.
export function charMaterial(extra={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,...extra});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aSurf;varying vec4 vSurf;varying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=aSurf;vRest=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vSurf;varying vec3 vRest;
float ch(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gFold;`).replace('#include <color_fragment>',`#include <color_fragment>
float cDist=length(vViewPosition);float fine=1.-smoothstep(3.,9.,cDist);
float n1=cn(vRest*vec3(15.,5.5,15.)),n2=cn(vRest*vec3(40.,17.,40.)+7.);gFold=n1*.65+n2*.35;
if(vSurf.w>.4){float a=cn(vRest*vec3(9.,13.,9.)+3.),b=cn(vRest*vec3(12.,17.,12.)+21.);diffuseColor.rgb*=mix(1.,.62,smoothstep(.54,.6,a))*mix(1.,1.32,smoothstep(.6,.66,b));}
diffuseColor.rgb*=1.+vSurf.z*((gFold-.5)*.34+fine*(cn(vRest*420.)-.5)*.3);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*clamp(vSurf.x+(gFold-.5)*.12,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vSurf.y;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(vSurf.z>.2){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hh=gFold*.012*vSurf.z*(1.-smoothstep(12.,30.,cDist));float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-gr);}`)};
 m.customProgramCacheKey=()=>'actorChar1';return m}
