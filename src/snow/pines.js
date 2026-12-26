// Snow-laden spruces, built in code: whorls of drooping boughs painted once on a canvas. Three shapes, three detail levels, instanced by distance.
//   const F=new Pines(ctx); F.put(x,y,z,height,turn); F.finish(scene); F.update()
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const rng=s=>()=>{s=s*16807%2147483647;return(s-1)/2147483646};
// left 3/4: a bough seen from above, tip up, snow on it. Right strip: bark below, dark inner green above
function paint(){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),R=rng(77);g.clearRect(0,0,1024,1024);
 const twig=(x,y,a,l,w)=>{const n=Math.round(l/3.2);for(let i=0;i<n;i++){const t=i/n,px=x+Math.sin(a)*l*t,py=y-Math.cos(a)*l*t,q=w*(1-t*.55)*(.75+R()*.5);for(const s of[-1,1]){const b=a+s*(.75+R()*.45);const v=26+R()*34;g.strokeStyle=`rgb(${v*.62|0},${v*1.12|0},${v*.72|0})`;g.lineWidth=2.2+R()*1.6;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.sin(b)*q,py-Math.cos(b)*q);g.stroke()}}
  g.strokeStyle='#2c2218';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*l,y-Math.cos(a)*l);g.stroke()};
 const parts=[];for(let i=0;i<15;i++){const y=985-i*60,l=(340-i*19)*(.85+R()*.25);if(l<40)continue;for(const s of[-1,1]){const a=s*(1.02-i*.022+(R()-.5)*.16);parts.push([384,y-R()*22,a,l]);}}
 parts.push([384,1010,0,900]);for(const p of parts)twig(...p,40);for(const[x,y,a,l]of parts)for(let k=1;k<4;k++){const t=k/4.2+R()*.08,s=k%2?1:-1;twig(x+Math.sin(a)*l*t,y-Math.cos(a)*l*t,a+s*.75,l*(.36-.05*k),30)}
 // snow pads follow the twigs
 for(const[x,y,a,l]of parts){const n=Math.round(l/11);for(let i=0;i<n;i++){const t=(i+R()*.6)/n;if(R()<.06)continue;const px=x+Math.sin(a)*l*t+(R()-.5)*12,py=y-Math.cos(a)*l*t+(R()-.5)*12,r=(17+R()*20)*(1-t*.42),v=228+R()*27;g.fillStyle=`rgb(${v*.95|0},${v*.98|0},${Math.min(255,v*1.02)|0})`;g.beginPath();g.ellipse(px,py,r*.72,r*(1+R()*.5),a,0,7);g.fill()}}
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
