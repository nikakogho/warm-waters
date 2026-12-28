// Scan library -> texture arrays, noise, and the ground lookup used for grime at wall bases.
import * as THREE from 'three';
import {LAYERS,L,sizeOf} from './textures.js';
// world layer -> [scan slot, how far to pull the scan's mean colour to the painted layer's mean (keeps house tints), tile breakup, metalness]
export const SLOT={plaster:['plaster_clean',1,1],plasterWorn:['plaster_worn',.75,1],brick:['brick_old',.55],brickDome:['brick_dome',.5],rubble:['stone_wall',.5,1],fortress:['fortress_stone',.45,1],cobble:['cobble',.4,1],pavers:['paving',.4],dirt:['dirt_path',.35,1],grass:['grass_ground',.35,1],rock:['cliff_rock',.35,1],planks:['wood_planks',.6],woodTrim:['wood_painted',1],beam:['wood_beam',.5],tin:['tin_rust',.6],terracotta:['roof_tile',.35],concrete:['concrete',.6,1],metal:['metal_painted',1],paint:['metal_painted',1],metalWorn:['metal_worn',.4,0,.75],burlap:['burlap',.6],bark:['bark',.4],camo:['fabric_camo',.3],cloth:['fabric_wool',1],carpet:['carpet',0],gravel:['gravel',.4,1]};
const RES={ultra:2048,high:1024,medium:512,low:512};
export function groundTexture(G){const{nx,nz,H}=G,d=new Uint16Array(nx*nz*4),h=THREE.DataUtils.toHalfFloat;for(let q=0;q<nx*nz;q++){const n=G.near[q],s=n<9?Math.max(0,1-n/9):0;d[q*4]=h(H[q]);d[q*4+1]=h(s);d[q*4+2]=h(G.sd[q]<30?Math.max(-4,G.sd[q]):30);d[q*4+3]=h(1)}const t=new THREE.DataTexture(d,nx,nz,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;return t}
// four independent tiling fbm channels; a = fine grain
export function noiseTexture(){const S=256,d=new Uint8Array(S*S*4);for(let c=0;c<4;c++){const o=new Float32Array(S*S);let amp=1;for(let k=0;k<(c===3?4:6);k++){const n=(c===3?32:4)<<k;if(n>S)break;const g=new Float32Array(n*n);for(let i=0;i<n*n;i++){let s=(i+1)*(c*7919+k*104729+13);s=Math.imul(s^s>>>15,1274126177);g[i]=((s^s>>>13)>>>0)/4294967296}for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x*n/S,v=y*n/S,i=u|0,j=v|0,a=u-i,b=v-j,aa=a*a*(3-2*a),bb=b*b*(3-2*b),i1=(i+1)%n,j1=(j+1)%n;o[y*S+x]+=amp*((g[j*n+i]*(1-aa)+g[j*n+i1]*aa)*(1-bb)+(g[j1*n+i]*(1-aa)+g[j1*n+i1]*aa)*bb)}amp*=.55}let lo=9,hi=-9;for(const v of o){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<S*S;i++)d[i*4+c]=(o[i]-lo)/(hi-lo)*255}
 const t=new THREE.DataTexture(d,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const mean=img=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,16,16);const d=g.getImageData(0,0,16,16).data,o=[0,0,0];for(let i=0;i<1024;i+=4)for(let k=0;k<3;k++)o[k]+=Math.pow(d[i+k]/255,2.2)/256;return o};
const empty=()=>{const t=new THREE.DataArrayTexture(new Uint8Array([128,128,128,255]),1,1,1);t.needsUpdate=true;return t};
// Copies every available scan into two arrays: (albedo, height) and (normal.xy, roughness, occlusion).
export function scanArrays(renderer,mats,quality,means){const map=[],avg=[];for(let i=0;i<64;i++){map.push(new THREE.Vector4(-1,1,0,0));avg.push(new THREE.Vector4(1,1,1,0))}
 LAYERS.forEach((n,i)=>{const s=SLOT[n];if(s){avg[i].w=s[2]||0;map[i].w=s[3]||0}});
 const slots=[...new Set(LAYERS.map(n=>SLOT[n]?.[0]).filter(s=>s&&mats?.has(s)))];if(!slots.length)return{C:empty(),D:empty(),map,avg,dispose(){}};
 const res=RES[quality]||1024,mk=srgb=>{const r=new THREE.WebGLArrayRenderTarget(res,res,slots.length,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.UnsignedByteType});r.texture.wrapS=r.texture.wrapT=THREE.RepeatWrapping;r.texture.anisotropy=quality==='ultra'?16:8;if(srgb)r.texture.colorSpace=THREE.SRGBColorSpace;return r},A=mk(true),B=mk(false);
 const u={a:{value:null},h:{value:null},n:{value:null},o:{value:null},has:{value:new THREE.Vector3()},mode:{value:0}},m=new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D a,h,n,o;uniform vec3 has;uniform int mode;varying vec2 v;void main(){if(mode==0){vec4 c=texture2D(a,v);float q=has.x>.5?texture2D(h,v).r:clamp(dot(c.rgb,vec3(.4,.5,.1))*1.6,0.,1.);gl_FragColor=vec4(c.rgb,q);}else{vec2 q=has.y>.5?texture2D(n,v).xy:vec2(.5);vec3 r=has.z>.5?texture2D(o,v).rgb:vec3(1.,.85,0.);gl_FragColor=vec4(q,r.g,r.r);}}`}),sc=new THREE.Scene(),cam=new THREE.Camera(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);mesh.frustumCulled=false;sc.add(mesh);
 // The render targets own the packed copies. Keep decoded images in the
 // library for a later quality change, but release each set's GPU uploads as
 // soon as the two draws are queued. Three reference-counts any shared clones.
 const old=renderer.getRenderTarget(),ac=renderer.autoClear;
 renderer.autoClear=false;
 try{
  slots.forEach((s,i)=>{
   const t=mats.get(s);
   u.a.value=t.albedo;u.h.value=t.height;u.n.value=t.normal;u.o.value=t.orm;
   u.has.value.set(t.height?1:0,t.normal?1:0,t.orm?1:0);
   for(const [mode,dst] of [[0,A],[1,B]]){
    u.mode.value=mode;
    renderer.setRenderTarget(dst,i);
    // A mip chain is generated for the entire array at once. Allocate it
    // normally on first bind, then generate only after writing the last layer.
    dst.texture.generateMipmaps=i===slots.length-1;
    renderer.render(sc,cam)
   }
   for(const tex of [t.albedo,t.height,t.normal,t.orm])tex?.dispose()
  })
 }finally{
  renderer.setRenderTarget(old);renderer.autoClear=ac;
  mesh.geometry.dispose();m.dispose()
 }
 LAYERS.forEach((n,i)=>{const s=SLOT[n];if(!s||!mats.has(s[0]))return;const t=mats.get(s[0]);map[i].set(slots.indexOf(s[0]),sizeOf(i)/t.size,0,s[3]||0);const q=t.albedo?.image?mean(t.albedo.image):[.4,.4,.4],p=means[i];for(let k=0;k<3;k++)avg[i].setComponent(k,1+(Math.min(3,Math.max(.33,p[k]/Math.max(.01,q[k])))-1)*s[1])});
 return{C:A.texture,D:B.texture,map,avg,dispose(){A.dispose();B.dispose()}}}
