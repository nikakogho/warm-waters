// Snow-laden spruces, built in code: whorls of drooping boughs painted once on a canvas. Three shapes, three detail levels, instanced by distance.
//   const F=new Pines(ctx); F.put(x,y,z,height,turn); F.finish(scene); F.update()
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const rng=s=>()=>{s=s*16807%2147483647;return(s-1)/2147483646};
// left 3/4: a bough seen from above, tip up, snow on it. Right strip: bark below, dark inner green above
function paint(){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),R=rng(77);g.clearRect(0,0,1024,1024);
 // half width of the bough at height t (0 stem .. 1 tip), torn at the edge: one lump of needles, not a feather
 const E=[0,1].map(()=>Array.from({length:60},()=>R())),half=(t,s)=>{const k=t*52,i=k|0,e=E[s];return(52+300*Math.pow(1-t,.72)*Math.min(1,t*7+.25))*(.66+.44*(e[i]+(e[i+1]-e[i])*(k-i)))},at=(t,u)=>[384+u*half(t,u<0?0:1),1000-t*960];
 const needle=(x,y,a,l,v)=>{g.strokeStyle=`rgb(${v*.60|0},${v*1.05|0},${v*.72|0})`;g.lineWidth=2+R()*2.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(a)*l*.6,y-Math.cos(a)*l*.6,x+Math.sin(a)*l,y-Math.cos(a)*l+l*.10);g.stroke()};
 for(let i=0;i<9500;i++){const t=R(),u=(R()+R()-1)*.98,[x,y]=at(t,u);needle(x,y,u*1.25+(R()-.5)*.9,24+R()*30,14+R()*26+18*Math.abs(u))}
 g.strokeStyle='#2c2218';for(let i=0;i<16;i++){const t=i/16,s=i%2?1:-1,[x,y]=at(t,0),[X,Y]=at(Math.min(.98,t+.13),s*.7);g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)/2,Y+10,X,Y);g.stroke()}
 // snow: heavy cushions along the middle, crumbs further out; each cushion has a blue underside
 const pad=(x,y,r,a)=>{const v=226+R()*29;for(const[dx,dy,k,c]of[[3,6,1.04,`rgb(${v*.60|0},${v*.72|0},${v*.90|0})`],[0,0,1,`rgb(${v*.93|0},${v*.97|0},${Math.min(255,v*1.03)|0})`]]){g.fillStyle=c;g.beginPath();for(let q=0;q<11;q++){const w=q/11*6.283,j=r*k*(.74+.46*Math.abs(Math.sin(w*1.5+a*7+r))),px=x+dx+Math.cos(w)*j*.95,py=y+dy+Math.sin(w)*j*.72;q?g.lineTo(px,py):g.moveTo(px,py)}g.fill()}};
 for(let i=0;i<620;i++){const t=.02+.95*R(),q=(R()+R()+R())/1.5-1,u=q*.86,[x,y]=at(t,u),c=1-Math.abs(u);if(R()>.30+c*.72)continue;pad(x,y,(9+R()*22)*(.45+.75*c)*(1-t*.30),R())}
 for(let i=0;i<900;i++){const t=R(),u=(R()*2-1)*.92,[x,y]=at(t,u),v=215+R()*40;g.fillStyle=`rgb(${v*.9|0},${v*.95|0},${v|0})`;g.fillRect(x,y,2+R()*5,2+R()*4)}
 // needle tips over the edge of the snow
 for(let i=0;i<1500;i++){const t=R(),s=R()<.5?-1:1,u=s*(.62+R()*.36),[x,y]=at(t,u);needle(x,y,u*1.2+(R()-.5)*.7,16+R()*20,24+R()*34)}
 for(let y=0;y<1024;y+=4)for(let x=800;x<1024;x+=4){const b=y>512,v=b?38+R()*34:34+R()*26;g.fillStyle=b?`rgb(${v*1.25|0},${v|0},${v*.8|0})`:(v>90?`rgb(${v*.94|0},${v|0},${v*1.04|0})`:`rgb(${v*.6|0},${v|0},${v*.65|0})`);g.fillRect(x,y,4,4)}
 const I=g.getImageData(0,0,1024,1024),d=I.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=26;d[i+1]=44;d[i+2]=32}g.putImageData(I,0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function tree(seed,lod){const R=rng(seed*991+7),P=[],N=[],U=[],I=[],quad=(rows,nr)=>{const b=P.length/3,w=rows[0].length;rows.forEach((r,j)=>r.forEach(([x,y,z,u,v],i)=>{P.push(x,y,z);U.push(u,v);const m=nr(x,y,z);N.push(...m)}));for(let j=0;j<rows.length-1;j++)for(let i=0;i<w-1;i++){const a=b+j*w+i;I.push(a,a+1,a+w+1,a,a+w+1,a+w)}};
 const tiers=[15,11,7][lod],per=[7,5,4][lod],wide=[1,1.3,1.75][lod],seg=[4,2,1][lod],lean=(R()-.5)*.03;let turn=R()*6;
 // height 1, widest radius about .2
 for(let t=0;t<tiers;t++){const k=t/(tiers-1),y=.10+.84*Math.pow(k,.92),rad=(.215*Math.pow(1-k,.82)+.022)*(.86+R()*.28),n=Math.max(3,Math.round(per*(1-k*.45)));turn+=1.1+R();
  for(let i=0;i<n;i++){const a=turn+i/n*6.283+(R()-.5)*.35,l=rad*(.8+R()*.4),w=l*.40*wide,dr=.42+.5*(1-k)+R()*.22,ca=Math.cos(a),sa=Math.sin(a),rows=[];for(let j=0;j<=seg;j++){const q=j/seg,o=l*(q*(1-.10*q)),h=y+.018-l*(dr*q*q*.95+.10*q)+(q>.8?l*.05*(q-.8)*5:0),W=w*(lod>1?1-.35*q:1);rows.push([-1,0,1].filter(s=>lod<2||s).map(s=>[ca*o-sa*W*s+lean*y,h-Math.abs(s)*W*.34,sa*o+ca*W*s,.375+s*.365,.01+q*.97]))}
   quad(rows,(x,yy,z)=>{const m=[x*2.4,.055+.62*Math.max(.1,rad),z*2.4],L=Math.hypot(...m);return m.map(v=>v/L)})}}
 // stem and a dark heart, so that no sky shows through
 const cone=(r0,y0,r1,y1,n,u,v)=>{for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,c=[[a,r0,y0],[b,r0,y0],[b,r1,y1],[a,r1,y1]].map(([t,r,y],q)=>[Math.cos(t)*r+lean*y,y,Math.sin(t)*r,u+(q%3?.03:0),v+(q>1?.1:0)]);quad([[c[1],c[0]],[c[2],c[3]]],(x,y,z)=>{const L=Math.hypot(x,z)||1;return[x/L*.94,.3,z/L*.94]})}};
 cone(.014,-.03,.010,.2,lod?4:6,.84,.2);cone(.088,.13,.005,.90,lod?5:7,.84,.7);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const NEAR={low:[14,40,260],medium:[20,60,340],high:[30,90,520],ultra:[42,130,760]};
export class Pines{
 constructor(ctx){this.ctx=ctx;this.items=[[],[],[]];this.last=new THREE.Vector3(1e9,0,0);this.t={value:0};this.q=''}
 put(x,y,z,h,turn=0){const k=(this.items[0].length+this.items[1].length+this.items[2].length)%3,m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,turn,0)),new THREE.Vector3(h*1.05,h,h*1.05));this.items[k].push({x,y,z,h,m:m.toArray()})}
 finish(scene){const m=this.mat=new THREE.MeshStandardMaterial({map:paint(),alphaTest:.42,side:THREE.DoubleSide,roughness:.85});const T=this.t;
  m.onBeforeCompile=s=>{s.uniforms.uT=T;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec3 q=instanceMatrix[3].xyz;float r=length(transformed.xz);transformed.y+=.012*r*sin(uT*1.9+q.x+transformed.x*20.);transformed.xz+=vec2(.8,.6)*transformed.y*transformed.y*(.004+.005*sin(uT*.9+q.z*.3));}\n#endif');
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec2 tx=vMapUv*1024.;vec2 a=dFdx(tx),b=dFdy(tx);float mip=max(0.,.5*log2(max(dot(a,a),dot(b,b))));diffuseColor.a*=1.+mip*.30;if(!gl_FrontFacing)diffuseColor.rgb=mix(vec3(.018,.034,.022),diffuseColor.rgb,.12);}').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(!gl_FrontFacing)normal=-normal;')};m.customProgramCacheKey=()=>'pine';
  this.meshes=this.items.map((L,k)=>[0,1,2].map(l=>{const q=new THREE.InstancedMesh(tree(k+1,l),m,Math.max(1,L.length));q.frustumCulled=false;q.matrixAutoUpdate=false;q.castShadow=true;q.receiveShadow=true;q.count=0;q.name='pine'+k+l;scene.add(q);return q}));this.warm=3}
 update(dt){this.t.value+=dt;const e=this.ctx.camera.matrixWorld.elements,x=e[12],y=e[13],z=e[14],q=this.ctx.settings.quality;if(this.warm>0){this.warm--;this.meshes.flat().forEach((m,i)=>{m.setMatrixAt(0,new THREE.Matrix4().fromArray(this.items[i/3|0][0].m));m.instanceMatrix.needsUpdate=true;m.count=1});this.q='';return}
  if(q===this.q&&(this.last.x-x)**2+(this.last.y-y)**2+(this.last.z-z)**2<4)return;this.q=q;this.last.set(x,y,z);const D=NEAR[q]||NEAR.high;
  this.items.forEach((L,k)=>{const n=[0,0,0],M=this.meshes[k];for(const i of L){const d=Math.hypot(i.x-x,i.y-y,i.z-z);if(d>D[2])continue;const l=d<D[0]?0:d<D[1]?1:2;M[l].instanceMatrix.array.set(i.m,n[l]++*16)}M.forEach((m,l)=>{m.count=n[l];m.visible=n[l]>0;m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n[l]*16);m.instanceMatrix.needsUpdate=true})})}}
