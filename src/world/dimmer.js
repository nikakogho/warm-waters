// A broken street lamp stops lighting the street: its share (tools/bake-gi.mjs: warm point light, inverse square, 16 m) is taken out of the baked light volume, a few probes per frame.
import * as THREE from 'three';
import {uniforms as U} from '../cine/gi.js';
const R=16,TINT=[1,.62,.28],BOUNCE=1.3,PER=220,half=THREE.DataUtils.toHalfFloat,full=THREE.DataUtils.fromHalfFloat;
export function dimmer(ctx,lux){const ph=()=>ctx.physics,jobs=[],kept=new Map(),v=new THREE.Vector3(),d=new THREE.Vector3(),at=new THREE.Vector3();
 function open(l){const t=U.cineVol.value;if(!lux||!U.cineVolOn.value||!t?.isData3DTexture)return null;const n=U.cineVolDim.value,i=U.cineVolInv.value,step=1/(i.x*n.x),m=U.cineVolMin.value,o=[m.x+step/2,m.y+step/2,m.z+step/2],N=[n.x,n.y,n.z],a=[],b=[];l.forEach((c,k)=>{a[k]=Math.max(0,Math.ceil((c-R-o[k])/step));b[k]=Math.min(N[k]-1,Math.floor((c+R-o[k])/step))});if(b.some((q,k)=>q<a[k]))return null;return{l,t,step,o,N,a,b,i:0,n:(b[0]-a[0]+1)*(b[1]-a[1]+1)*(b[2]-a[2]+1)}}
 function some(j,count){const{l,t,step,o,N,a,b}=j,D=t.image.data,w=b[0]-a[0]+1,h=b[1]-a[1]+1;for(const end=Math.min(j.n,j.i+count);j.i<end;j.i++){const x=a[0]+j.i%w,y=a[1]+(j.i/w|0)%h,z=a[2]+(j.i/(w*h)|0);v.set(o[0]+x*step,o[1]+y*step,o[2]+z*step);d.set(l[0]-v.x,l[1]-v.y,l[2]-v.z);const r=d.length();if(r>R||r<.05)continue;d.divideScalar(r);if(ph().raycast(v,d,Math.max(.05,r-.45)))continue;
   const e=lux/(4*Math.PI)*(1-(r/R)**4)**2/(r*r+1.5)*BOUNCE;for(let c=0;c<3;c++){const q=(x+N[0]*(y+c*N[1]+3*N[1]*z))*4;if(!kept.has(q))kept.set(q,D.slice(q,q+4));const E=e*TINT[c],L=full(D[q]),n=Math.max(L-E,L*.12);let g=[full(D[q+1])-E*d.x,full(D[q+2])-E*d.y,full(D[q+3])-E*d.z];const k=Math.min(1,n*.85/(Math.hypot(...g)||1));D[q]=half(n);for(let s=0;s<3;s++)D[q+1+s]=half(g[s]*k)}}
  return j.i>=j.n}
 // only the touched block goes to the graphics card
 function send({t,N,a,b}){const w=b[0]-a[0]+1,h=b[1]-a[1]+1,q=b[2]-a[2]+1,D=t.image.data;for(let c=0;c<3;c++){const s=new Uint16Array(w*h*q*4);for(let z=0;z<q;z++)for(let y=0;y<h;y++){const f=(a[0]+N[0]*(a[1]+y+c*N[1]+3*N[1]*(a[2]+z)))*4;s.set(D.subarray(f,f+w*4),(z*h+y)*w*4)}const p=new THREE.Data3DTexture(s,w,h,q);p.format=t.format;p.type=t.type;p.unpackAlignment=1;p.needsUpdate=true;ctx.renderer.copyTextureToTexture(p,t,null,at.set(a[0],a[1]+c*N[1],a[2]));p.dispose()}}
 // the first copy makes the driver set the texture up (50 ms): done once behind the loading fade
 let primed=null;function prime(){const t=U.cineVol.value;if(primed===t||!lux||!t?.isData3DTexture||!U.cineVolOn.value)return;primed=t;const n=U.cineVolDim.value;send({t,N:[n.x,n.y,n.z],a:[0,0,0],b:[0,0,0]})}
 return{off(l,now){const j=open(l);if(!j)return;if(now){some(j,1e9);send(j)}else jobs.push(j)},get busy(){return jobs.length},
  update(){prime();const j=jobs[0];if(j&&some(j,PER)){jobs.shift();send(j)}},
  reset(){jobs.length=0;const t=U.cineVol.value;if(!kept.size||!t?.isData3DTexture)return;for(const[q,k]of kept)t.image.data.set(k,q);kept.clear();t.needsUpdate=true;primed=null}}}
