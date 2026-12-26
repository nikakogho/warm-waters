// A piece of snow land read from a 1 m grid of heights: smooth ground for skis, drawn pieces in three grids, colliders.
//   const F=createField({x0,z0,x1,z1,raw(x,z)}); F.ground(x,z,normal), F.pieces(put,material), F.collide(C,hot(x,z)), F.update(camera,k)
import * as THREE from 'three';
const cl=(v,a,b)=>v<a?a:v>b?b:v;
export function createField({x0,z0,x1,z1,raw}){const NX=x1-x0+1,NZ=z1-z0+1,Hr=new Float32Array(NX*NZ),V=()=>new THREE.Vector3();for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)Hr[j*NX+i]=raw(x0+i,z0+j);
 // cubic B-spline over the grid: no corners for the skis to feel
 const hr=(i,j)=>Hr[cl(j,0,NZ-1)*NX+cl(i,0,NX-1)],bw=(t,o,d)=>{const s=1-t;o[0]=s*s*s/6;o[1]=(3*t*t*t-6*t*t+4)/6;o[2]=(3*s*s*s-6*s*s+4)/6;o[3]=t*t*t/6;d[0]=-s*s/2;d[1]=(9*t*t-12*t)/6;d[2]=-(9*s*s-12*s)/6;d[3]=t*t/2},wx=[0,0,0,0],dx=[0,0,0,0],wz=[0,0,0,0],dz=[0,0,0,0];
 const ground=(x,z,n)=>{const X=cl(x,x0,x1-.001)-x0,Z=cl(z,z0,z1-.001)-z0,i=X|0,j=Z|0;bw(X-i,wx,dx);bw(Z-j,wz,dz);let h=0,a=0,b=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++){const v=hr(i+p-1,j+q-1);h+=v*wx[p]*wz[q];a+=v*dx[p]*wz[q];b+=v*wx[p]*dz[q]}if(n){const l=Math.hypot(a,1,b);n.set(-a/l,1/l,-b/l)}return h};
 const inside=(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1,land=(x,z)=>inside(x,z)?ground(x,z):raw(x,z),near=(x,z,n)=>{const e=3,a=raw(x+e,z)-raw(x-e,z),b=raw(x,z+e)-raw(x,z-e),l=Math.hypot(a,2*e,b);n.set(-a/l,2*e/l,-b/l);return raw(x,z)};
 // a grid with a skirt that hides the seams between levels of detail
 const patch=(ax,az,bx,bz,sx,sz,fn,skirt)=>{const nx=Math.round((bx-ax)/sx)+1,nz=Math.round((bz-az)/sz)+1,W=nx+2,P=new Float32Array(W*(nz+2)*3),N=new Float32Array(W*(nz+2)*3),I=[],n=V();for(let j=-1;j<=nz;j++)for(let i=-1;i<=nx;i++){const e=i<0||j<0||i>=nx||j>=nz,x=ax+cl(i,0,nx-1)*sx,z=az+cl(j,0,nz-1)*sz,k=((j+1)*W+i+1)*3,y=fn(x,z,n);P.set([x,y-(e?skirt:0),z],k);N.set([n.x,n.y,n.z],k)}for(let j=0;j<nz+1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;I.push(a,a+W,a+1,a+1,a+W,a+W+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setIndex(I);g.computeBoundingSphere();return g};
 const P=[],F={x0,z0,x1,z1,NX,NZ,ground,land,raw,inside,patch,list:P,
  // hole(x,z,w,d): pieces to leave out
  pieces(put,mat,w=40,d=45){for(let z=z0;z<z1;z+=d)for(let x=x0;x<x1;x+=w){const p={x:x+w/2,z:z+d/2,m:[1,2.5,5].map((s,l)=>{const q=put(patch(x,z,Math.min(x1,x+w),Math.min(z1,z+d),s,s,ground,[.35,.7,1.2][l]),mat,'snow:'+l,l<2);q.visible=false;return q})};P.push(p)}},
  apron(put,mat,r=400){const f=(x,z,n)=>near(x,z,n)-(x>x0-2&&x<x1+2&&z>z0-2&&z<z1+2?.15:0);for(const[a,b,c,d]of[[x0-r,z0,x0+1,z1],[x1-1,z0,x1+r,z1],[x0-r,z0-r,x1+r,z0+1],[x0-r,z1-1,x1+r,z1+r]])put(patch(a,b,c,d,(c-a)/Math.round((c-a)/10),(d-b)/Math.round((d-b)/10),f,2),mat,'snow:apron',false)},
  // 1 m squares where people walk and fight, 2 m elsewhere
  collide(C,hot){const Hs=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)Hs[j*NX+i]=ground(x0+i,z0+j);const p=(i,j)=>[x0+i,Hs[Math.min(NZ-1,j)*NX+Math.min(NX-1,i)],z0+j],q=(i,j,s)=>C.quad('snow',p(i,j+s),p(i+s,j+s),p(i+s,j),p(i,j));for(let j=0;j<NZ-1;j+=2)for(let i=0;i<NX-1;i+=2){if(hot(x0+i+1,z0+j+1)){q(i,j,1);q(i+1,j,1);q(i,j+1,1);q(i+1,j+1,1)}else q(i,j,2)}},
  update(cam,k=1){const e=cam.matrixWorld.elements;for(const p of P){const d=Math.max(0,Math.hypot(p.x-e[12],p.z-e[14])-30),l=d<34*k?0:d<130*k?1:2;for(let i=0;i<3;i++)p.m[i].visible=i===l}}};
 return F}
