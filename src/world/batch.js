// Geometry accumulator: pushes quads/boxes/lathes into spatial chunks; also builds simple colliders.
import * as THREE from 'three';
import {L,sizeOf} from './textures.js';
import {area} from './geo.js';
const hex=c=>{const n=typeof c==='number'?c:0xffffff;const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return[f(n>>16&255),f(n>>8&255),f(n&255)]};
const HC=new Map(),col=c=>{if(Array.isArray(c))return c;let q=HC.get(c);if(!q)HC.set(c,q=hex(c));return q};
export const shade=(c,k)=>col(c).map(v=>v*k);
// growable typed vertex store: position 3f, normal 3b, uv 2f, colour rgba (sqrt-encoded rgb, a = age), fx rgba [layer,emissive,wind,streak]
const enc=v=>v<=0?0:v>=1?255:Math.sqrt(v)*255;
class Buf{constructor(){this.cap=256;this.v=0;this.q=0;this.p=new Float32Array(768);this.n=new Int8Array(768);this.u=new Float32Array(512);this.c=new Uint8Array(1024);this.f=new Uint8Array(1024);this.x=[1e9,1e9,1e9,-1e9,-1e9,-1e9]}
 grow(){this.cap*=2;for(const k of['p','n','u','c','f']){const o=this[k],a=new o.constructor(o.length*2);a.set(o);this[k]=a}}}
// lod: 0 always, 1 mid detail, 2 fine detail near the player, -2 stand-in shown only where fine detail is off
export const CELL={0:66,1:44,2:22,'-2':22};
export class Batch{
 constructor({chunk=66,name=''}={}){this.chunk=chunk;this.name=name;this.b=new Map();this.fx=[0,0,0];this.kind='opaque';this.M=null;this.lod=0;this.age=.3}
 set detail(v){this.lod=v?1:0}get detail(){return this.lod>0}
 with(lod,fn){const o=this.lod;this.lod=lod;fn(this);this.lod=o}
 buf(x,z){let k;if(this.chunk){const s=this.chunk===66?CELL[this.lod]:this.chunk;k=this.kind+'|'+this.lod+'|'+Math.floor(x/s)+','+Math.floor(z/s)}else k=this.kind+'|'+this.lod+'|0,0';if(k===this.lk)return this.lb;let b=this.b.get(k);if(!b)this.b.set(k,b=new Buf());this.lk=k;this.lb=b;return b}
 // local transform helper: at(x,y,z,rotY, fn)
 at(x,y,z,ry,fn){const o=this.M,c=Math.cos(ry),s=Math.sin(ry);const m=(px,py,pz)=>[x+px*c+pz*s,y+py,z-px*s+pz*c];this.M=o?(a,b,d)=>o(...m(a,b,d)):m;fn(this);this.M=o}
 // a,b,c,d counter-clockwise seen from the front; uv = metres unless o.uv given; ao = 4 multipliers
 quad(a,b,c,d,layer,color=0xffffff,o={}){if(this.M){if(o.ln&&o.nrm){const z=this.M(0,0,0);o={...o,nrm:o.nrm.map(n=>{const w=this.M(...n);return[w[0]-z[0],w[1]-z[1],w[2]-z[2]]})}}a=this.M(...a);b=this.M(...b);c=this.M(...c);d=this.M(...d)}
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);if(l<1e-9){const wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2],au=Math.abs(ux)+Math.abs(uy)+Math.abs(uz)>1e-6;const[p,q,r,s,t,w]=au?[ux,uy,uz,wx,wy,wz]:[wx,wy,wz,vx,vy,vz];nx=q*w-r*t;ny=r*s-p*w;nz=p*t-q*s;l=Math.hypot(nx,ny,nz);if(l<1e-9)return}nx/=l;ny/=l;nz/=l;
  const B=this.buf((a[0]+c[0])/2,(a[2]+c[2])/2),k=B.v,C=col(color),ao=o.ao,m=sizeOf(layer),U=o.uv||(()=>{const lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz),hor=Math.abs(ny)<.5;const u0=o.u0??(hor?(Math.abs(ux)>Math.abs(uz)?a[0]*Math.sign(ux):a[2]*Math.sign(uz||1)):0),v0=o.v0??(hor?a[1]:0);const lu2=Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2]);const dv=hor&&!o.v0?b[1]-a[1]:0;return[u0/m,v0/m,(u0+lu)/m,(v0+dv)/m,(u0+lu2)/m,(v0+(hor?c[1]-a[1]:lv))/m,u0/m,(v0+(hor?d[1]-a[1]:lv))/m]})();
  if(B.v+4>B.cap)B.grow();const p=B.p,N=B.n,Cc=B.c,Fx=B.f,X=B.x,em=(o.em??this.fx[0])*255,sr=o.streak??0,ag=(o.age??this.age)*255;
  for(let q=0;q<4;q++){const w=q===0?a:q===1?b:q===2?c:d,v=k+q,e=ao?ao[q]:1;p[v*3]=w[0];p[v*3+1]=w[1];p[v*3+2]=w[2];for(let r=0;r<3;r++){if(w[r]<X[r])X[r]=w[r];if(w[r]>X[r+3])X[r+3]=w[r]}
   const m=o.nrm&&o.nrm[q];N[v*3]=(m?m[0]:nx)*127;N[v*3+1]=(m?m[1]:ny)*127;N[v*3+2]=(m?m[2]:nz)*127;B.u[v*2]=U[q*2];B.u[v*2+1]=U[q*2+1];Cc[v*4]=enc(C[0]*e);Cc[v*4+1]=enc(C[1]*e);Cc[v*4+2]=enc(C[2]*e);Cc[v*4+3]=ag;
   Fx[v*4]=layer;Fx[v*4+1]=Math.min(255,em);Fx[v*4+2]=Math.min(255,(o.wind?(Array.isArray(o.wind)?o.wind[q]:o.wind):this.fx[1])*255);Fx[v*4+3]=Math.min(255,(Array.isArray(sr)?sr[q]:sr)*255)}
  B.v+=4;if(c===d)B.q++}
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
 lathe(x,y,z,prof,n,layer,color,{ao,a0=0,a1=Math.PI*2,smooth=true,uv,rep=1,flat,em}={}){const N=prof.map((p,i)=>{const a=prof[Math.max(0,i-1)],b=prof[Math.min(prof.length-1,i+1)];let nx=b[1]-a[1],ny=a[0]-b[0];const l=Math.hypot(nx,ny)||1;return[nx/l,ny/l]}),m=sizeOf(layer);let v=0;const V=[0];for(let i=1;i<prof.length;i++)V.push(v+=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));const R=Math.max(...prof.map(p=>p[0]));
  for(let k=0;k<n;k++){const t0=a0+(a1-a0)*k/n,t1=a0+(a1-a0)*(k+1)/n,c0=Math.cos(t0),s0=Math.sin(t0),c1=Math.cos(t1),s1=Math.sin(t1);for(let i=0;i<prof.length-1;i++){const[r0,y0]=prof[i],[r1,y1]=prof[i+1];const A=[x+c1*r0,y+y0,z+s1*r0],B=[x+c0*r0,y+y0,z+s0*r0],C=[x+c0*r1,y+y1,z+s0*r1],D=[x+c1*r1,y+y1,z+s1*r1];
    const nr=(c,s,q)=>[c*N[q][0],N[q][1],s*N[q][0]];const circ=(a1-a0)*R/m,rc=Math.max(1,Math.round(circ));const uu=q=>-q/n*rc*rep;this.quad(A,B,C,D,layer,color,{em,ao:ao?[ao[i],ao[i],ao[i+1],ao[i+1]]:null,ln:true,nrm:smooth?[nr(c1,s1,i),nr(c0,s0,i),nr(c0,s0,i+1),nr(c1,s1,i+1)]:null,uv:uv?[(k+1)/n,V[i]/v,k/n,V[i]/v,k/n,V[i+1]/v,(k+1)/n,V[i+1]/v]:[uu(k+1),V[i]/m,uu(k),V[i]/m,uu(k),V[i+1]/m,uu(k+1),V[i+1]/m]})}}}
 cyl(x,y,z,r,h,n,layer,color,o={}){this.lathe(x,y,z,o.cap===false?[[r,0],[o.r1??r,h]]:[[r,0],[o.r1??r,h],[o.r1??r,h],[0,h]],n,layer,color,o)}
 // horizontal polygon (or tilted through yf(x,z)); up=true faces up
 poly(P,y,layer,color,{up=true,ao}={}){const c=P.map(p=>new THREE.Vector2(p[0],p[1])),T=THREE.ShapeUtils.triangulateShape(c,[]),m=sizeOf(layer),yf=typeof y==='function'?y:()=>y;for(const t of T){let[a,b,d]=t.map(i=>P[i]);const s=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if((s>0)===up)[b,d]=[d,b];const v=p=>[p[0],yf(p[0],p[1]),p[1]],uv=p=>[p[0]/m,-p[1]/m];const e=ao||1;this.quad(v(a),v(b),v(d),v(d),layer,color,{uv:[...uv(a),...uv(b),...uv(d),...uv(d)],ao:[e,e,e,e]})}}
 prismWalls(P,y0,y1,layer,color,o={}){const s=area(P)>0;for(let i=0;i<P.length;i++){let a=P[i],b=P[(i+1)%P.length];if(s)[a,b]=[b,a];this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],layer,color,o)}}
 tris(){let t=0;for(const b of this.b.values())t+=b.v/2-b.q;return t}
 geometry(b){const g=new THREE.BufferGeometry(),n=b.v;g.setAttribute('position',new THREE.BufferAttribute(b.p.slice(0,n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(b.n.slice(0,n*3),3,true));g.setAttribute('uv',new THREE.BufferAttribute(b.u.slice(0,n*2),2));g.setAttribute('color',new THREE.BufferAttribute(b.c.slice(0,n*4),4,true));g.setAttribute('fx',new THREE.BufferAttribute(b.f.slice(0,n*4),4,true));
  const I=n>65535?new Uint32Array(n*1.5):new Uint16Array(n*1.5);let w=0;for(let k=0;k<n;k+=4){I[w++]=k;I[w++]=k+1;I[w++]=k+2;const p=b.p,c=k*3+6;if(p[c]!==p[c+3]||p[c+1]!==p[c+4]||p[c+2]!==p[c+5]){I[w++]=k;I[w++]=k+2;I[w++]=k+3}}g.setIndex(new THREE.BufferAttribute(I.slice(0,w),1));
  const x=b.x;g.boundingBox=new THREE.Box3(new THREE.Vector3(x[0],x[1],x[2]),new THREE.Vector3(x[3],x[4],x[5]));g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=.4;return g}
 build(scene,mats,{shadow=true,stream=null}={}){const out=[];for(const[k,b]of this.b){if(!b.v)continue;const [kind,l,cell]=k.split('|'),lod=+l,cut=kind==='cutout';
   // Keep compact authoring buffers in CPU memory. Build render data on approach.
   // Core surfaces, distant proxies and physics are always present.
   if(stream&&lod>0){
    const [i,j]=cell.split(',').map(Number);
    for(const [key,stride] of [['p',3],['n',3],['u',2],['c',4],['f',4]])b[key]=b[key].slice(0,b.v*stride);
    stream.add(k,(i+.5)*CELL[lod],(j+.5)*CELL[lod],lod,()=>{
     const m=new THREE.Mesh(this.geometry(b),cut?mats.cutout:mats.opaque);
     if(cut)m.customDepthMaterial=mats.cutDepth;
     m.receiveShadow=true;m.castShadow=shadow&&lod===1;m.name='w:'+this.name+k;
     m.userData={cx:(i+.5)*CELL[lod],cz:(j+.5)*CELL[lod],lod};m.matrixAutoUpdate=false;return m
    });continue;
   }
   const g=this.geometry(b),m=new THREE.Mesh(g,cut?mats.cutout:mats.opaque);if(cut)m.customDepthMaterial=mats.cutDepth;m.castShadow=shadow&&lod!==2;m.receiveShadow=true;
   if(lod){const s=CELL[lod],[i,j]=cell.split(',').map(Number);m.userData.cx=(i+.5)*s;m.userData.cz=(j+.5)*s}m.userData.lod=lod;m.name='w:'+this.name+k;m.matrixAutoUpdate=false;scene?.add(m);out.push(m)}this.b.clear();this.lk=null;return out}}
// ---- colliders: triangle soups per surface
export class Colliders{constructor(){this.s={};this.M=null}
 get(s){return this.s[s]||(this.s[s]=[])}
 tri(s,a,b,c){this.get(s).push(...a,...b,...c)}
 quad(s,a,b,c,d){this.get(s).push(...a,...b,...c,...a,...c,...d)}
 box(s,x,y,z,sx,sy,sz,ry=0){const c=Math.cos(ry),q=Math.sin(ry),X=sx/2,Z=sz/2,P=(i,j,k)=>[x+i*X*c+k*Z*q,y+j*sy,z-i*X*q+k*Z*c],a=P(-1,0,1),b=P(1,0,1),d=P(1,0,-1),e=P(-1,0,-1),A=P(-1,1,1),B=P(1,1,1),D=P(1,1,-1),E=P(-1,1,-1);this.quad(s,a,b,B,A);this.quad(s,b,d,D,B);this.quad(s,d,e,E,D);this.quad(s,e,a,A,E);this.quad(s,A,B,D,E);this.quad(s,e,d,b,a)}
 walls(s,P,y0,y1,closed=true){for(let i=0;i<P.length-(closed?0:1);i++){const a=P[i],b=P[(i+1)%P.length],f=v=>typeof v==='function'?v:()=>v;this.quad(s,[a[0],f(y0)(...a),a[1]],[b[0],f(y0)(...b),b[1]],[b[0],f(y1)(...b),b[1]],[a[0],f(y1)(...a),a[1]])}}
 poly(s,P,y){const yf=typeof y==='function'?y:()=>y;for(const t of THREE.ShapeUtils.triangulateShape(P.map(p=>new THREE.Vector2(p[0],p[1])),[]))this.tri(s,...t.map(i=>[P[i][0],yf(...P[i]),P[i][1]]))}
 cyl(s,x,y,z,r,h,n=8,r1=r,cap=true){for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,A=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],C=[x+Math.cos(b)*r1,y+h,z+Math.sin(b)*r1],D=[x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1];this.quad(s,A,B,C,D);if(cap&&r1>.05)this.tri(s,D,C,[x,y+h,z])}}
 build(){return Object.entries(this.s).map(([s,p])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const m=new THREE.Mesh(g);m.userData.surface=s.split('#')[0];if(s.includes('#'))m.userData.part=s;return m})}}
