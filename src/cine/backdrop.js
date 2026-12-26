// The real city beyond the playable quarter: DEM hills, river, 4,000 real footprints. Drawn in its own scene behind the world.
import * as THREE from 'three';
import {GRID,HEIGHTS,WATER,CITY} from './far-data.js';
import {landmarks} from './landmarks.js';
import {FOGFN,SUNG} from './look.js';
import {uniforms as GI} from './gi.js';
const N=GRID.length,rnd=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const idx=v=>{let a=0,b=N-1;while(b-a>1){const m=a+b>>1;GRID[m]<=v?a=m:b=m}return a};
export const farHeight=(x,z)=>{x=Math.max(GRID[0],Math.min(GRID[N-1]-1,x));z=Math.max(GRID[0],Math.min(GRID[N-1]-1,z));const i=idx(x),j=idx(z),a=(x-GRID[i])/(GRID[i+1]-GRID[i]),b=(z-GRID[j])/(GRID[j+1]-GRID[j]),h=(i,j)=>HEIGHTS[j*N+i];
 return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v};
const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1,z*2.1)*.3+noise(x*4.3,z*4.3)*.15;

function speckle(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#b4b4b4';g.fillRect(0,0,256,256);
 for(let i=0;i<5200;i++){const x=rnd(i,1)*256,y=rnd(i,2)*256,r=.9+rnd(i,3)*2.4,l=140+rnd(i,4)*80|0;for(const[a,b]of[[0,0],[256,0],[0,256],[-256,0],[0,-256]]){g.fillStyle=`rgba(70,76,84,.45)`;g.beginPath();g.arc(x+a-r*.35,y+b+r*.3,r,0,7);g.fill();g.fillStyle=`rgb(${l},${l},${l})`;g.beginPath();g.arc(x+a,y+b,r*.85,0,7);g.fill()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

function terrain(inner){
 const pos=new Float32Array(N*N*3),col=new Float32Array(N*N*3),uv=new Float32Array(N*N*2),C=new THREE.Color(),forest=new THREE.Color(.15,.21,.08),scrub=new THREE.Color(.26,.29,.12),dry=new THREE.Color(.42,.34,.19),town=new THREE.Color(.37,.31,.25);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,x=GRID[i],z=GRID[j];let y=HEIGHTS[k];const m=Math.max(Math.abs(x),Math.abs(z)),far=Math.hypot(x,z);
  const sl=i&&j&&i<N-1&&j<N-1?Math.hypot((HEIGHTS[k+1]-HEIGHTS[k-1])/(GRID[i+1]-GRID[i-1]),(HEIGHTS[k+N]-HEIGHTS[k-N])/(GRID[j+1]-GRID[j-1])):.1;
  const n=fbm(x/260,z/260);y+=(far>900?(fbm(x/420,z/420)-.5)*Math.min(26,sl*70):0);
  if(m<inner)y-=Math.min(14,(inner-m)*.14);                        // sink beneath the detailed world
  const woods=THREE.MathUtils.clamp((sl-.10)*6+(n-.5)*1.6,0,1),high=THREE.MathUtils.smoothstep(y,60,160);
  C.copy(town).lerp(dry,Math.min(1,high*.8+n*.3)).lerp(scrub,Math.min(1,woods*1.5)).lerp(forest,THREE.MathUtils.clamp(woods*1.5-.45+(n-.5),0,1));
  pos.set([x,y,z],k*3);C.toArray(col,k*3);uv.set([x/120,z/120],k*2)}
 const ix=[];for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i;ix.push(a,a+N,a+1,a+1,a+N,a+N+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:speckle()}));m.name='far-terrain';return m}

function water(){const gs=[];let pos=[],ix=[];
 for(const w of WATER){const V=a=>{const r=[];for(let i=0;i<a.length;i+=2)r.push(new THREE.Vector2(a[i],a[i+1]));return r},o=V(w.o),h=w.h.map(V);if(o.length<3)continue;const base=pos.length/3;for(const p of[o,...h].flat())pos.push(p.x,0,p.y);for(const t of THREE.ShapeUtils.triangulateShape(o,h))ix.push(base+t[0],base+t[1],base+t[2])}
 // river surface drapes slightly above the coarse bed
 for(let i=0;i<pos.length;i+=3)pos[i+1]=farHeight(pos[i],pos[i+2])+1.2;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{cinePlane:GI.cinePlane,cinePl:GI.cinePl},side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vP;uniform sampler2D cinePlane;uniform vec4 cinePl;${FOGFN}
 float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 r=vP-cameraPosition,v=normalize(r);float d=length(r),k=1./(1.+d*.004);float w=ns(vP.xz*vec2(.11,.16))*.6+ns(vP.xz*vec2(.031,.043)+7.)*.4;
  vec3 n=normalize(vec3((w-.5)*.35*k,1.,(ns(vP.zx*.13+3.)-.5)*.35*k)),R=reflect(v,n);float f=.03+.97*pow(1.-max(dot(-v,n),0.),4.);
  vec3 sky=mix(cineHaze(vec3(R.x,0.,R.z)),vec3(.22,.36,.60),smoothstep(.05,.55,abs(R.y)));if(cinePl.x>.5)sky=texture2D(cinePlane,clamp(gl_FragCoord.xy*cinePl.zw+n.xz*vec2(.35,.22),.002,.998)).rgb;vec3 c=mix(vec3(.055,.115,.105)*(1.+.5*w),sky,clamp(f*1.1+.10,0.,1.));
  c+=vec3(2.6,1.5,.7)*pow(max(dot(R,${SUNG}),0.),90.);gl_FragColor=vec4(mix(c,cineHaze(r),cineFog(r,cameraPosition.y,1.)),1.);}`}));m.name='far-water';return m}

const WALLS=[[.66,.55,.42],[.58,.47,.37],[.70,.62,.52],[.52,.36,.28],[.62,.56,.50],[.48,.44,.42],[.64,.50,.34]],ROOFS=[[.44,.17,.09],[.38,.15,.09],[.50,.22,.12],[.33,.20,.15],[.36,.34,.34]];
// keep sculpted landmarks free of their raw footprints
const CLEAR=[[473,-1043,78],[-511,28,62],[-2099,-827,120],[-276,-354,18],[-762,-949,14],[394,-786,14],[-450,20,45],[-430,-5,40]];
function city(inner){
 const P=[],C=[],W=[];const quad=(a,b,c,d,col,u0,u1,v0,v1,s)=>{for(const[p,u,v]of[[a,u0,v0],[b,u1,v0],[c,u1,v1],[a,u0,v0],[c,u1,v1],[d,u0,v1]]){P.push(...p);C.push(...col);W.push(u,v,s)}};
 const tri=(a,b,c,col)=>{for(const p of[a,b,c]){P.push(...p);C.push(...col);W.push(-1,-1,0)}};
 for(let i=0;i<CITY.length;i+=7){let[x,z,a,b,deg,h,y]=CITY.slice(i,i+7);if(Math.max(Math.abs(x),Math.abs(z))<inner||CLEAR.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]))continue;const s=rnd(x,z);if(h>9)h*=.9+s*.2;
  const t=deg*Math.PI/180,ux=Math.cos(t)*a/2,uz=Math.sin(t)*a/2,vx=-Math.sin(t)*b/2,vz=Math.cos(t)*b/2,lo=y-6,top=y+h;
  const k=[[x-ux-vx,z-uz-vz],[x+ux-vx,z+uz-vz],[x+ux+vx,z+uz+vz],[x-ux+vx,z-uz+vz]],cw=WALLS[s*7|0].map(c=>c*(.85+.3*rnd(z,x))),q=(n,Y)=>[k[n][0],Y,k[n][1]];
  for(let n=0;n<4;n++){const m=(n+1)%4,L=n%2?b:a;quad(q(m,lo),q(n,lo),q(n,top),q(m,top),cw,0,L,-6,h,s)}
  const flat=h>17||b>26,cr=flat?ROOFS[4]:ROOFS[rnd(z,s)*4|0];
  if(flat){tri(q(0,top),q(3,top),q(2,top),cr);tri(q(0,top),q(2,top),q(1,top),cr)}
  else{const r=Math.min(b*.32,4),f=Math.max(0,1-b/a*.8),A=[x-ux*f,top+r,z-uz*f],B=[x+ux*f,top+r,z+uz*f];tri(q(1,top),q(0,top),A,cr);tri(q(1,top),A,B,cr);tri(q(3,top),q(2,top),B,cr);tri(q(3,top),B,A,cr);tri(q(0,top),q(3,top),A,cr);tri(q(2,top),q(1,top),B,cr)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(W,3));g.computeVertexNormals();
 const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aW;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=aW;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;float hW(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5453);}')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  if(vW.y>.4){vec2 c=vec2(vW.x/3.1,(vW.y-.4)/3.2),f=fract(c),fw=fwidth(c);float d=max(fw.x,fw.y),k=1.-smoothstep(.35,1.1,d);
   float w=smoothstep(.27,.27+fw.x+.02,f.x)*(1.-smoothstep(.73-fw.x-.02,.73,f.x))*smoothstep(.22,.22+fw.y+.02,f.y)*(1.-smoothstep(.76-fw.y-.02,.76,f.y));
   w=mix(.24,w,k);float lit=step(.93,hW(floor(c)+floor(vW.z*917.)));diffuseColor.rgb*=1.-.62*w;totalEmissiveRadiance+=vec3(1.9,.95,.36)*w*mix(.05,lit,k);}`)};
 const mesh=new THREE.Mesh(g,m);mesh.name='far-city';return mesh}

export function createBackdrop(ctx,bg,inner=330){
 const grp=new THREE.Group();grp.add(terrain(inner),water(),city(inner),landmarks(farHeight));grp.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()});bg.add(grp);
 return{group:grp,height:farHeight}}
