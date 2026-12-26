// Geometry kit: builds one skinned, vertex-coloured BufferGeometry out of lofted clothing/anatomy volumes.
// Everything is authored in rest pose (character faces -z, arms hang down, every bone has identity rest rotation).
import * as THREE from 'three';import {bakeAO,scans,SCALE,LAYER as Y} from './cloth.js';
const _v=new THREE.Vector3(),_c=new THREE.Color();
const colCache=new Map();
export const col=c=>{if(Array.isArray(c))return c;let r=colCache.get(c);if(!r){_c.set(c);r=[_c.r,_c.g,_c.b];colCache.set(c,r)}return r};
export const mix=(a,b,t)=>{a=col(a);b=col(b);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
export const shade=(c,k)=>{c=col(c);return[c[0]*k,c[1]*k,c[2]*k]};
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
// Surface presets: [roughness, metalness, fabric fold strength, camo, scan layer (cloth.js LAYER)]
export const S={cloth:[.92,0,.6,0,Y.cotton],camo:[.92,0,.85,1,Y.cotton],canvas:[.9,0,.8,0,Y.cordura],wool:[1,0,.2,0,Y.wool],knit:[1,0,.1,0,Y.knit],leather:[.58,0,.3,0,Y.leather],skin:[.60,0,.0,0,Y.skin],hair:[.62,0,.0,0,Y.hair],rubber:[.80,0,.0,0,Y.leather],nylon:[.86,0,.35,0,Y.cordura],molle:[.88,0,.12,0,Y.molle],cover:[.92,0,.3,1,Y.cotton],metal:[.42,.85,.0,0,Y.metal],dark:[.48,.6,.0,0,Y.metal],paint:[.68,.12,.0,0,Y.paint],glass:[.10,.3,0,0,Y.flat],wood:[.55,0,.0,0,Y.leather],eye:[.16,0,0,0,Y.flat]};
// Monotone cubic through the authored rings, so a dozen control sections give a smooth, dense surface. Sharp rings stay corners.
const RK=['x','z','rx','rf','rb','n','ao','tilt','roll','rec','u','fold'];
const resample=(R,dy)=>{const o=[],L=R.length-1,sl=(k,i)=>((R[i+1][k]||0)-(R[i][k]||0))/((R[i+1].y-R[i].y)||1e-6),tan=(k,i)=>{if(i===0||i===L||R[i].sharp)return null;const a=sl(k,i-1),b=sl(k,i);return a*b<=0?0:2*a*b/(a+b)};
 for(let i=0;i<L;i++){const a=R[i],b=R[i+1],h=b.y-a.y,n=Math.max(1,Math.round(Math.abs(h)/dy));o.push(a);for(let q=1;q<n;q++){const t=q/n,r={...a,y:a.y+h*t,sharp:false,o:0};for(const k of RK){if(a[k]===undefined&&b[k]===undefined)continue;const p0=a[k]||0,p1=b[k]||0,m=sl(k,i),d0=(tan(k,i)??m)*h,d1=(tan(k,i+1)??m)*h,u=t*t,v=u*t;r[k]=(2*v-3*u+1)*p0+(v-2*u+t)*d0+(3*u-2*v)*p1+(v-u)*d1}o.push(r)}}o.push(R[L]);return o};
export class Kit{
 constructor({lod=0}={}){this.lod=lod;this.k=[1.05,.5,.3][lod];this.t=[];this.dirt=0;this.p=[];this.n=[];this.c=[];this.s=[];this.si=[];this.sw=[];this.i=[];this.m=new THREE.Matrix4();this.stack=[];this.w=[[0,1]]}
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
    const q=cf?cf(r.pts[j],i,j,C):null,cc=q||C;this.c.push(cc[0]*ao,cc[1]*ao,cc[2]*ao);this.s.push(sf[0],sf[1],sf[2],sf[3]);this.t.push((sf[4]??(sf===S.skin?Y.skin:Y.flat))/255,this.dirt,r.pts[j][3]||0,0);this.weights(wf?wf(x,y,z,r):(r.w||this.w))}return base};
  const lo=[],hi=[];for(let i=0;i<R;i++){const a=i>0,b=i<R-1,diff=a&&b&&(r=>r.sharp||(rows[i-1].c??0)!==(r.c??0)||rows[i-1].s!==r.s)(rows[i]);if(diff){lo[i]=emit(i,i-1,dn[i]);hi[i]=emit(i,i,up[i])}else lo[i]=hi[i]=emit(i,b?i:i-1,b?up[i]:dn[i])}
  for(const[b,r0,j0,r1,j1,r2,j2]of tri){const V=(r,j)=>(r===b?hi[r]:lo[r])+j;if(flip>0)this.i.push(V(r0,j0),V(r1,j1),V(r2,j2));else this.i.push(V(r0,j0),V(r2,j2),V(r1,j1))}return this}
 weights(w){let a=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),t=0;for(const q of a)t+=q[1];for(let k=0;k<4;k++){this.si.push(a[k]?a[k][0]:0);this.sw.push(a[k]?a[k][1]/t:0)}}
 // Loft along y. ring: {y, x(offset), z(offset), rx, rf(front), rb(back), n(superellipse), c, s, ao, w, sharp, tilt} or [y,rx,rf,rb]
 loft(rings,{seg=16,c,s=S.cloth,cap0=true,cap1=true,round0=false,round1=false,f=null,cf=null,wf=null,n=2,arc=null,lodKeep=false,warp=0,dy=0}={}){
  let R=rings.map(r=>Array.isArray(r)?{y:r[0],rx:r[1],rf:r[2]??r[1],rb:r[3]??r[2]??r[1]}:r).map(r=>({x:0,z:0,n,ao:1,...r,rf:r.rf??r.rz??r.rx,rb:r.rb??r.rz??r.rf??r.rx}));
  let cc=c,cs=s;for(const r of R){if(r.c!=null)cc=r.c;if(r.s)cs=r.s;r.c=cc;r.s=cs;} // colours carry upward until changed
  if(this.lod&&!lodKeep)R=R.filter((r,i)=>i===0||i===R.length-1||!r.o);
  if(dy&&this.lod<2)R=resample(R,this.lod?Math.max(dy*3,.03):dy);
  if(this.lod===2&&!lodKeep&&R.length>5)R=R.filter((r,i)=>i===0||i===R.length-1||r.sharp||i%2===0);
  const N=this.seg(seg,5),ends=(r,rd,sg)=>{const o=[];if(rd&&this.lod<2){for(const[a,b]of this.lod?[[.55,.8]]:[[.45,.62],[.85,.92]].reverse().map(q=>q))o.push({...r,y:r.y+sg*rd*b,rx:r.rx*Math.sqrt(1-b*b),rf:r.rf*Math.sqrt(1-b*b),rb:r.rb*Math.sqrt(1-b*b),sharp:false})}return o};
  const a=R[0],b=R[R.length-1],dir=Math.sign(b.y-a.y)||1,all=[];
  if(cap0){all.push({...a,y:a.y-dir*(round0||0),rx:0,rf:0,rb:0,pole:true,sharp:false});if(round0){const e=ends(a,round0,-dir);all.push(...e)}}
  R.forEach((r,i)=>all.push(i===0&&cap0&&!round0||i===R.length-1&&cap1&&!round1?{...r,sharp:true}:r));
  if(cap1){if(round1){const e=ends(b,round1,dir).reverse();all.push(...e)}all.push({...b,y:b.y+dir*(round1||0),rx:0,rf:0,rb:0,pole:true,sharp:false})}
  const closed=!arc,rows=all.map((r,i)=>({...r,pts:Array.from({length:N},(_,j)=>{let t=arc?arc[0]+(arc[1]-arc[0])*j/(N-1):j/N*Math.PI*2;if(warp)t-=warp*Math.cos(t);const cs=Math.cos(t),sn=Math.sin(t),e=2/r.n,x=Math.sign(cs)*Math.abs(cs)**e*r.rx,z=Math.sign(sn)*Math.abs(sn)**e*(sn<0?r.rf:r.rb);
    let q=[x+r.x,r.y+(r.tilt||0)*z+(r.roll||0)*x,z+r.z];if(f&&!r.pole)q=f(q,t,r,i)||q;return q})}));
  return this.surface(rows,{closed,cf,wf,open:!!arc})}
 // Rounded box. Bigger ones get round corners, slightly swollen faces (puff) and a wear mask on their edges; far away they fall back to a plain bevel.
 box(w,h,d,{c,s=S.nylon,b=.006,ao0=.82,taper=1,tz=taper,puff}={}){const x=w/2,y=h/2,z=d/2,B=Math.min(b,x*.9,y*.9,z*.9),t=taper,soft=s===S.nylon||s===S.cloth||s===S.canvas||s===S.molle||s===S.camo,pf=puff??(soft?Math.min(w,h)*.035:0);
  if(this.lod===2){const q=(w,d,y)=>[[w,y,-d],[w,y,d],[-w,y,d],[-w,y,-d]];return this.surface([{pts:q(0,0,-y),pole:true,c,s},{pts:q(x,z,-y),c,s,sharp:true,ao:ao0},{pts:q(x*t,z*tz,y),c,s,sharp:true},{pts:q(0,0,y),pole:true,c,s}])}
  if(this.lod===1||[w,h,d].sort((a,b)=>b-a)[1]<.062){const q=(w,d,y,e)=>[[w-e,y,-d,1],[w,y,-d+e,1],[w,y,d-e,1],[w-e,y,d,1],[-w+e,y,d,1],[-w,y,d-e,1],[-w,y,-d+e,1],[-w+e,y,-d,1]];
   return this.surface([{pts:q(0,0,-y,0),pole:true,c,s,ao:ao0},{pts:q(x-B,z-B,-y,B*.5),c,s,sharp:true,ao:ao0},{pts:q(x,z,-y+B,B),c,s,ao:ao0},{pts:q(x*t,z*tz,y-B,B),c,s},{pts:q(x*t-B,z*tz-B,y,B*.5),c,s,sharp:true},{pts:q(0,0,y,0),pole:true,c,s}])}
  const ring=(sx,sz,yy,v,e)=>{const X=x*sx,Z=z*sz,o=[],k=1-.293;for(const[a,b2]of[[1,-1],[1,1],[-1,1],[-1,-1]]){const cs=a*b2<0?[[0,1],[k,k],[1,0]]:[[1,0],[k,k],[0,1]];for(const[p,r]of cs)o.push([a*(X-B+B*p-v),yy,b2*(Z-B+B*r-v),e]);const g=(1-(yy/y)**2)*pf;if(pf<=.004)continue;if(a===1&&b2===-1)o.push([X+g*Math.min(1,z/x)-v,yy,0,0]);else if(a===1)o.push([X*.33,yy,Z+g-v,0],[-X*.33,yy,Z+g-v,0]);else if(b2===1)o.push([-X-g*Math.min(1,z/x)+v,yy,0,0]);else o.push([-X*.33,yy,-Z-g+v,0],[X*.33,yy,-Z-g+v,0])}return o};
  const T=u=>[1+(t-1)*u,1+(tz-1)*u],rows=[];const add=(yy,v,e,o={})=>{const[a,b2]=T((yy+y)/h);rows.push({pts:ring(a,b2,yy,v,e),c,s,ao:yy<-y*.5?ao0:1,...o})};
  rows.push({pts:ring(1,1,-y,0,0).map(()=>[0,-y,0,0]),pole:true,c,s,ao:ao0});add(-y,B*.9,.3);add(-y+B*.75,0,.9);if(pf>.004)add(0,0,.3);add(y-B*.75,0,.9);add(y,B*.9,.3);rows.push({pts:rows[1].pts.map(()=>[0,y,0,0]),pole:true,c,s});return this.surface(rows)}
 ball(rx,ry,rz,{c,s=S.cloth,seg=14,rings=8,f=null,cf=null,y0=-1,y1=1,ao0=1,cap=true}={}){const K=this.seg(rings,4),r=[];const a0=Math.asin(y0),a1=Math.asin(y1);for(let i=0;i<=K;i++){const a=a0+(a1-a0)*i/K,q=Math.cos(a);r.push({y:Math.sin(a)*ry,rx:Math.max(q*rx,0),rf:Math.max(q*rz,0),rb:Math.max(q*rz,0),c,s,pole:q<1e-4,ao:ao0+(1-ao0)*i/K})}return this.loft(r,{seg,f,cf,c,s,cap0:cap&&y0>-1,cap1:cap&&y1<1})}
 // Tube through points: [[x,y,z,r],...]; radius may be [rx,rz]
 tube(pts,{c,s=S.cloth,seg=8,up=[0,0,1],flat=1,ws=null,round=true,cf=null}={}){const N=this.seg(seg,4),V=pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])),U=new THREE.Vector3(...up),t=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),rows=[];
  const ring=(i,off,k)=>{t.subVectors(V[Math.min(i+1,V.length-1)],V[Math.max(i-1,0)]).normalize();a.crossVectors(U,t).normalize();if(a.lengthSq()<.5)a.set(1,0,0);b.crossVectors(t,a);const r=pts[i][3]*k;const o=V[i].clone().addScaledVector(t,off);return Array.from({length:N},(_,j)=>{const h=j/N*Math.PI*2,x=Math.cos(h)*r,y=Math.sin(h)*r*flat;return[o.x+a.x*x+b.x*y,o.y+a.y*x+b.y*y,o.z+a.z*x+b.z*y]})};
  const L=V.length-1,w=i=>ws?ws[i]:undefined,r0=pts[0][3],r1=pts[L][3];rows.push({pts:ring(0,round?-r0:0,0),pole:true,w:w(0)});if(round)rows.push({pts:ring(0,-r0*.6,.78),w:w(0)});for(let i=0;i<=L;i++)rows.push({pts:ring(i,0,1),w:w(i),sharp:!round&&(i===0||i===L)});if(round)rows.push({pts:ring(L,r1*.6,.78),w:w(L)});rows.push({pts:ring(L,round?r1:0,0),pole:true,w:w(L)});
  for(const r of rows){r.c=c;r.s=s;if(!r.w)delete r.w}return this.surface(rows,{cf})}
 // Cylinder along -z (gun parts) from z0 to z1
 rod(x,y,z0,z1,r,{c,s=S.dark,seg=10,r1=r,flat=1}={}){return this.at(M(x,y,z0,-Math.PI/2),()=>this.loft([{y:0,rx:r,rf:r*flat},{y:z0-z1,rx:r1,rf:r1*flat}],{seg,c,s}))}
 build({ao=true}={}){const g=new THREE.BufferGeometry(),n=this.p.length/3;if(ao)bakeAO(this.p,this.n,this.c,this.i,this.si,this.sw);g.setAttribute('aMat',new THREE.BufferAttribute(new Uint8Array(this.t.map(x=>Math.round(x*255))),4,true));g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  g.setAttribute('aSurf',new THREE.BufferAttribute(new Uint8Array(this.s.map(x=>Math.round(x*255))),4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(this.si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(this.sw.map(x=>Math.round(x*255))),4,true));g.setIndex(n>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));return g}}
// Shared character material: vertex colour + per-vertex surface, with photo-scanned cloth/leather/metal detail (one array texture, triplanar in bind space),
// crease map, printed camouflage, mud toward the boots and knees, rubbed edges. All detail lives in rest space and is turned to view space by the skinning basis.
export function charMaterial(extra={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,...extra});
 m.onBeforeCompile=sh=>{sh.uniforms.uScan=scans.uScan;sh.uniforms.uScale={value:SCALE};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aSurf,aMat;varying vec4 vSurf,vMat;varying vec3 vRest,vRN;varying mat3 vBas;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=aSurf;vMat=aMat;vRest=position;vRN=normal;')
   .replace('#include <skinnormal_vertex>',`#include <skinnormal_vertex>
#ifdef USE_SKINNING
vBas=normalMatrix*mat3(skinMatrix);
#else
vBas=normalMatrix;
#endif
vBas[0]=normalize(vBas[0]);vBas[1]=normalize(vBas[1]);vBas[2]=normalize(vBas[2]);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vSurf,vMat;varying vec3 vRest,vRN;varying mat3 vBas;uniform mediump sampler2DArray uScan;uniform float uScale[12];
float ch(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 cOff;vec4 cDet;float cMud;
vec4 tri3(float l,float s,vec3 w,out vec3 off){vec3 p=vRest*s;vec4 a=texture(uScan,vec3(p.zy,l)),b=texture(uScan,vec3(p.xz,l)),c=texture(uScan,vec3(p.xy,l));vec2 na=a.xy*2.-1.,nb=b.xy*2.-1.,nc=c.xy*2.-1.;off=w.x*vec3(0.,na.y,na.x)+w.y*vec3(nb.x,0.,nb.y)+w.z*vec3(nc.xy,0.);return a*w.x+b*w.y+c*w.z;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{float L=floor(vMat.x*255.+.5);int li=int(L);vec3 RN=normalize(vRN),w=pow(abs(RN),vec3(5.));w/=w.x+w.y+w.z;bool cloth=L<2.5,skin=li==6;
float ds=length(vViewPosition),fw=1.-smoothstep(14.,40.,ds);vec3 o1,o2;vec4 d1=tri3(L,uScale[li],w,o1),d2=tri3(8.,uScale[8],w,o2);
float nk=li==0?.55:li==1?.7:li==2?.75:li==3?.8:li==4?.35:li==5?.5:li==6?.55:li==7?.5:li==9?1.:li==11?1.:0.,ak=li==0?.75:li==1?.8:li==2?.55:li==3?.55:li==4?.5:li==5?.8:li==10?0.:.9;
cOff=o1*nk+o2*vSurf.z*1.15*fw;cDet=d1;float cav=mix(1.,clamp(d2.b*2.,.55,1.25),vSurf.z*.75*(.35+.65*fw));
vec3 c=diffuseColor.rgb;
if(vSurf.w>.4){vec3 q=vRest*vec3(1.,1.15,1.)+vec3(cn(vRest*30.),cn(vRest*30.+9.),cn(vRest*30.+17.))*.030;float a=cn(q*vec3(15.,20.,15.)+3.),b=cn(q*vec3(18.,25.,18.)+21.),e=cn(q*vec3(32.,41.,32.)+40.);
 c*=mix(vec3(1.),vec3(.80,.66,.50),smoothstep(.50,.53,a));c=mix(c,diffuseColor.rgb*vec3(.50,.54,.47),smoothstep(.56,.585,b));c=mix(c,diffuseColor.rgb*vec3(1.22,1.18,1.06),smoothstep(.66,.69,e)*.7);}
if(vSurf.w<.4&&(cloth||li==7||li==3))c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.68)*.92; // dyed cloth is never as pure as a paint swatch
c*=mix(1.,clamp(d1.b*2.,.3,1.9),ak)*cav;
if(skin){float n=cn(vRest*38.),n2=cn(vRest*95.+5.);float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g),.16)*(.66+.20*n);c*=mix(vec3(1.),vec3(1.06,.90,.86),smoothstep(.42,.8,n2));c*=.90+.20*cn(vRest*620.);
 // face detail too small for the mesh, in head rest space (head bone at y 1.565): lips, mouth line, nostrils, nose and lid shading
 float fy=vRest.y-1.565,ax=abs(vRest.x),fr=smoothstep(-.050,-.070,vRest.z)*step(0.,fy);if(fr>0.){float wv=.0009*sin(ax*240.),m=fy-.0385-wv,hw=1.-smoothstep(.018,.0265,ax),lh=(m>0.?.0062-.0016*exp(-ax*ax/2e-5):.0078)*sqrt(max(0.,1.-ax*ax/.00066));
  c*=mix(vec3(1.),vec3(.80,.60,.58)*(.86+.28*cn(vec3(vRest.x*900.,vRest.y*160.,2.))),fr*(1.-smoothstep(lh*.75,lh+.0008,abs(m)))*step(ax,.0257));
  c*=1.-.80*fr*hw*exp(-m*m/1.5e-6);c*=1.-.30*fr*exp(-(pow(ax-.0262,2.)+pow(fy-.0378,2.))/1.2e-5);c*=1.-.28*fr*exp(-pow(fy-.0262,2.)/1.4e-5-ax*ax/2.2e-4);
  c*=1.-.72*fr*exp(-pow(ax-.0062,2.)/9e-6-pow(fy-.0600,2.)/3.6e-6);c*=1.-.25*fr*exp(-pow(ax-.0165-(.066-fy)*.4,2.)/5e-6)*smoothstep(.042,.052,fy)*smoothstep(.074,.064,fy);}}
// rubbed edges: cloth and paint fade, metal shines
float wr=vMat.z*smoothstep(.42,.75,cn(vRest*55.)*.6+cn(vRest*160.)*.4+vMat.z*.12);if(!skin)c=mix(c,(li==4?vec3(.34,.33,.31):c*1.55+.018),wr*.6);
// mud and dust, authored strength in vMat.y
float mn=cn(vRest*17.)*.6+cn(vRest*60.)*.4,kn=exp(-pow((vRest.y-.47)/.065,2.))*smoothstep(.1,.7,-RN.z);cMud=vMat.y*clamp((smoothstep(.62,.02,vRest.y)*.85+kn*.8+.16)*smoothstep(.22,.72,mn+.12),0.,1.);
c=mix(c,vec3(.150,.112,.074)*(.75+.5*mn),cMud*.72);
if(cloth||li==7||li==9){float f=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);c*=1.+.45*f*f*f;}
diffuseColor.rgb=c;}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*clamp(mix(vSurf.x*mix(1.,cDet.a*2.,.6),.95,cMud*.8),.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vSurf.y*(1.-cMud*.8);')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vBas*cOff);')};
 m.customProgramCacheKey=()=>'actorChar2';return m}
