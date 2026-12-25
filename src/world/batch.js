// Geometry accumulator: pushes quads/boxes/lathes into spatial chunks; also builds simple colliders.
import * as THREE from 'three';
import {L,sizeOf} from './textures.js';
import {area} from './geo.js';
const hex=c=>{const n=typeof c==='number'?c:0xffffff;const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return[f(n>>16&255),f(n>>8&255),f(n&255)]};
const HC=new Map(),col=c=>{if(Array.isArray(c))return c;let q=HC.get(c);if(!q)HC.set(c,q=hex(c));return q};
export const shade=(c,k)=>col(c).map(v=>v*k);
class Buf{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.f=[];this.i=[];this.v=0}}
export class Batch{
 constructor({chunk=64,name=''}={}){this.chunk=chunk;this.name=name;this.b=new Map();this.fx=[0,0,0];this.kind='opaque';this.M=null;this.detail=false}
 buf(x,z){const k=this.kind+(this.detail?'-d':'')+'|'+(this.chunk?Math.floor(x/this.chunk)+','+Math.floor(z/this.chunk):'0');let b=this.b.get(k);if(!b)this.b.set(k,b=new Buf());return b}
 // local transform helper: at(x,y,z,rotY, fn)
 at(x,y,z,ry,fn){const o=this.M,c=Math.cos(ry),s=Math.sin(ry);const m=(px,py,pz)=>[x+px*c+pz*s,y+py,z-px*s+pz*c];this.M=o?(a,b,d)=>o(...m(a,b,d)):m;fn(this);this.M=o}
 // a,b,c,d counter-clockwise seen from the front; uv = metres unless o.uv given; ao = 4 multipliers
 quad(a,b,c,d,layer,color=0xffffff,o={}){if(this.M){a=this.M(...a);b=this.M(...b);c=this.M(...c);d=this.M(...d)}
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);if(l<1e-9){const wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2],au=Math.abs(ux)+Math.abs(uy)+Math.abs(uz)>1e-6;const[p,q,r,s,t,w]=au?[ux,uy,uz,wx,wy,wz]:[wx,wy,wz,vx,vy,vz];nx=q*w-r*t;ny=r*s-p*w;nz=p*t-q*s;l=Math.hypot(nx,ny,nz);if(l<1e-9)return}nx/=l;ny/=l;nz/=l;
  const B=this.buf((a[0]+c[0])/2,(a[2]+c[2])/2),k=B.v,C=col(color),ao=o.ao,m=sizeOf(layer),U=o.uv||(()=>{const lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz),hor=Math.abs(ny)<.5;const u0=o.u0??(hor?(Math.abs(ux)>Math.abs(uz)?a[0]*Math.sign(ux):a[2]*Math.sign(uz||1)):0),v0=o.v0??(hor?a[1]:0);const lu2=Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2]);const dv=hor&&!o.v0?b[1]-a[1]:0;return[u0/m,v0/m,(u0+lu)/m,(v0+dv)/m,(u0+lu2)/m,(v0+(hor?c[1]-a[1]:lv))/m,u0/m,(v0+(hor?d[1]-a[1]:lv))/m]})();
  B.p.push(...a,...b,...c,...d);for(let q=0;q<4;q++){const e=ao?ao[q]:1;B.n.push(nx,ny,nz);B.c.push(C[0]*e,C[1]*e,C[2]*e);B.f.push(layer,o.em??this.fx[0],o.wind?(Array.isArray(o.wind)?o.wind[q]:o.wind):this.fx[1],o.wet??this.fx[2])}
  if(o.nrm){for(let q=0;q<4;q++)for(let w=0;w<3;w++)B.n[(k+q)*3+w]=o.nrm[q][w]}
  B.u.push(...U);B.i.push(k,k+1,k+2,k,k+2,k+3);B.v+=4}
 tri(a,b,c,layer,color,o={}){this.quad(a,b,c,c,layer,color,o)}
 card(a,b,c,d,layer,color,o={}){this.quad(a,b,c,d,layer,color,{uv:[0,0,1,0,1,1,0,1],...o})}
 // box centred at x,z, bottom y0; faces mask string of skipped faces: b(ottom) t(op)
 box(x,y0,z,sx,sy,sz,layer,color=0xffffff,{ry=0,skip='b',ao,top,em,topColor,uvw}={}){const h=()=>{const X=sx/2,Z=sz/2,Y=sy,A=ao?[ao,ao,1,1]:null,q=(a,b,c,d,l=layer,cc=color,o)=>this.quad(a,b,c,d,l,cc,{ao:o===undefined?A:o,em,u0:0,v0:0,uv:uvw?[0,0,1,0,1,1,0,1]:undefined});
   q([-X,0,Z],[X,0,Z],[X,Y,Z],[-X,Y,Z]);if(!skip.includes('k'))q([X,0,-Z],[-X,0,-Z],[-X,Y,-Z],[X,Y,-Z]);if(!skip.includes('s')){q([X,0,Z],[X,0,-Z],[X,Y,-Z],[X,Y,Z]);q([-X,0,-Z],[-X,0,Z],[-X,Y,Z],[-X,Y,-Z])}
   if(!skip.includes('t'))q([-X,Y,Z],[X,Y,Z],[X,Y,-Z],[-X,Y,-Z],top??layer,topColor??color,null);if(!skip.includes('b'))q([-X,0,-Z],[X,0,-Z],[X,0,Z],[-X,0,Z],layer,shade(color,.6),null)};this.at(x,y0,z,ry,h)}
 // beam between two points with square section
 beam(a,b,w,h,layer,color,o={}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(l<.01)return;const d=[dx/l,dy/l,dz/l];let s=Math.abs(d[1])>.99?[1,0,0]:[-d[2],0,d[0]];const sl=Math.hypot(...s);s=s.map(v=>v/sl);const u=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]],P=(e,i,j)=>[e[0]+s[0]*i*w/2+u[0]*j*h/2,e[1]+s[1]*i*w/2+u[1]*j*h/2,e[2]+s[2]*i*w/2+u[2]*j*h/2],F=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let k=0;k<4;k++){const p=F[k],q=F[(k+1)%4];this.quad(P(a,...q),P(a,...p),P(b,...p),P(b,...q),layer,color,{u0:0,v0:0,...o})}if(o.caps){this.quad(P(b,-1,-1),P(b,-1,1),P(b,1,1),P(b,1,-1),layer,color);this.quad(P(a,-1,-1),P(a,1,-1),P(a,1,1),P(a,-1,1),layer,color)}}
 // surface of revolution; prof = [[r,y],...] bottom to top; smooth normals
 lathe(x,y,z,prof,n,layer,color,{ao,a0=0,a1=Math.PI*2,smooth=true,uv,rep=1,flat}={}){const N=prof.map((p,i)=>{const a=prof[Math.max(0,i-1)],b=prof[Math.min(prof.length-1,i+1)];let nx=b[1]-a[1],ny=a[0]-b[0];const l=Math.hypot(nx,ny)||1;return[nx/l,ny/l]}),m=sizeOf(layer);let v=0;const V=[0];for(let i=1;i<prof.length;i++)V.push(v+=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));const R=Math.max(...prof.map(p=>p[0]));
  for(let k=0;k<n;k++){const t0=a0+(a1-a0)*k/n,t1=a0+(a1-a0)*(k+1)/n,c0=Math.cos(t0),s0=Math.sin(t0),c1=Math.cos(t1),s1=Math.sin(t1);for(let i=0;i<prof.length-1;i++){const[r0,y0]=prof[i],[r1,y1]=prof[i+1];const A=[x+c1*r0,y+y0,z+s1*r0],B=[x+c0*r0,y+y0,z+s0*r0],C=[x+c0*r1,y+y1,z+s0*r1],D=[x+c1*r1,y+y1,z+s1*r1];
    const nr=(c,s,q)=>[c*N[q][0],N[q][1],s*N[q][0]];const circ=(a1-a0)*R/m,rc=Math.max(1,Math.round(circ));const uu=q=>-q/n*rc*rep;this.quad(A,B,C,D,layer,color,{ao:ao?[ao[i],ao[i],ao[i+1],ao[i+1]]:null,nrm:smooth&&!this.M?[nr(c1,s1,i),nr(c0,s0,i),nr(c0,s0,i+1),nr(c1,s1,i+1)]:null,uv:uv?[(k+1)/n,V[i]/v,k/n,V[i]/v,k/n,V[i+1]/v,(k+1)/n,V[i+1]/v]:[uu(k+1),V[i]/m,uu(k),V[i]/m,uu(k),V[i+1]/m,uu(k+1),V[i+1]/m]})}}}
 cyl(x,y,z,r,h,n,layer,color,o={}){this.lathe(x,y,z,o.cap===false?[[r,0],[o.r1??r,h]]:[[r,0],[o.r1??r,h],[o.r1??r,h],[0,h]],n,layer,color,o)}
 // horizontal polygon (or tilted through yf(x,z)); up=true faces up
 poly(P,y,layer,color,{up=true,ao}={}){const c=P.map(p=>new THREE.Vector2(p[0],p[1])),T=THREE.ShapeUtils.triangulateShape(c,[]),m=sizeOf(layer),yf=typeof y==='function'?y:()=>y;for(const t of T){let[a,b,d]=t.map(i=>P[i]);const s=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if((s>0)===up)[b,d]=[d,b];const v=p=>[p[0],yf(p[0],p[1]),p[1]],uv=p=>[p[0]/m,-p[1]/m];const e=ao||1;this.quad(v(a),v(b),v(d),v(d),layer,color,{uv:[...uv(a),...uv(b),...uv(d),...uv(d)],ao:[e,e,e,e]})}}
 prismWalls(P,y0,y1,layer,color,o={}){const s=area(P)>0;for(let i=0;i<P.length;i++){let a=P[i],b=P[(i+1)%P.length];if(s)[a,b]=[b,a];this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],layer,color,o)}}
 tris(){let t=0;for(const b of this.b.values())t+=b.i.length/3;return t}
 build(scene,mats,{shadow=true}={}){const out=[];for(const[k,b]of this.b){if(!b.v)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));const n=new Int8Array(b.n.length);for(let i=0;i<n.length;i++)n[i]=Math.round(b.n[i]*127);g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
   const c=new Uint8Array(b.v*4),f=new Uint8Array(b.v*4);for(let i=0;i<b.v;i++){for(let q=0;q<3;q++)c[i*4+q]=Math.min(255,Math.max(0,b.c[i*3+q]*255));c[i*4+3]=255;f[i*4]=b.f[i*4];for(let q=1;q<4;q++)f[i*4+q]=Math.min(255,b.f[i*4+q]*255)}g.setAttribute('color',new THREE.BufferAttribute(c,4,true));g.setAttribute('fx',new THREE.BufferAttribute(f,4,true));
   g.setIndex(new THREE.BufferAttribute(b.v>65535?new Uint32Array(b.i):new Uint16Array(b.i),1));g.computeBoundingSphere();const cut=k.startsWith('cutout'),det=k.includes('-d|');const m=new THREE.Mesh(g,cut?mats.cutout:mats.opaque);if(cut)m.customDepthMaterial=mats.cutDepth;m.castShadow=shadow&&!det;m.receiveShadow=true;m.userData.detail=det;m.name='w:'+this.name+k;m.matrixAutoUpdate=false;scene?.add(m);out.push(m)}this.b.clear();return out}}
// ---- colliders: triangle soups per surface
export class Colliders{constructor(){this.s={};this.M=null}
 get(s){return this.s[s]||(this.s[s]=[])}
 tri(s,a,b,c){this.get(s).push(...a,...b,...c)}
 quad(s,a,b,c,d){this.get(s).push(...a,...b,...c,...a,...c,...d)}
 box(s,x,y,z,sx,sy,sz,ry=0){const c=Math.cos(ry),q=Math.sin(ry),X=sx/2,Z=sz/2,P=(i,j,k)=>[x+i*X*c+k*Z*q,y+j*sy,z-i*X*q+k*Z*c],a=P(-1,0,1),b=P(1,0,1),d=P(1,0,-1),e=P(-1,0,-1),A=P(-1,1,1),B=P(1,1,1),D=P(1,1,-1),E=P(-1,1,-1);this.quad(s,a,b,B,A);this.quad(s,b,d,D,B);this.quad(s,d,e,E,D);this.quad(s,e,a,A,E);this.quad(s,A,B,D,E);this.quad(s,e,d,b,a)}
 walls(s,P,y0,y1){for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],f=v=>typeof v==='function'?v:()=>v;this.quad(s,[a[0],f(y0)(...a),a[1]],[b[0],f(y0)(...b),b[1]],[b[0],f(y1)(...b),b[1]],[a[0],f(y1)(...a),a[1]])}}
 poly(s,P,y){const yf=typeof y==='function'?y:()=>y;for(const t of THREE.ShapeUtils.triangulateShape(P.map(p=>new THREE.Vector2(p[0],p[1])),[]))this.tri(s,...t.map(i=>[P[i][0],yf(...P[i]),P[i][1]]))}
 cyl(s,x,y,z,r,h,n=8,r1=r,cap=true){for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,A=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],C=[x+Math.cos(b)*r1,y+h,z+Math.sin(b)*r1],D=[x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1];this.quad(s,A,B,C,D);if(cap&&r1>.05)this.tri(s,D,C,[x,y+h,z])}}
 build(){return Object.entries(this.s).map(([s,p])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const m=new THREE.Mesh(g);m.userData.surface=s;return m})}}
