import './lib/manual-only.mjs';
// node tools/bake-gi.mjs [--step 2] [--rays 160] [--mission stairs] [--workers 10]: bakes skylight, bounced sunlight and street lamps into the light file of that mission's map (MAP.gi, assets/gi.bin for the first; format: loadVolume in src/cine/gi.js).
// Starts the real game once to read its collision triangles, sky and sun, then path-traces a probe grid on all CPU cores.
// Re-run after changing world geometry, the sun or the sky.
import {Worker,isMainThread,workerData,parentPort} from 'worker_threads';import fs from 'fs';import os from 'os';import path from 'path';import zlib from 'zlib';
import * as THREE from 'three';import {MeshBVH} from 'three-mesh-bvh';
const ALB={stone:[.30,.27,.23],brick:[.34,.17,.12],wood:[.26,.18,.12],metal:[.28,.24,.21],dirt:[.32,.24,.16],grass:[.16,.18,.07],water:[.06,.09,.08],glass:[.10,.12,.12],plaster:[.55,.46,.37]},DEF=[.30,.26,.21];
const SW=64,SH=32; // sky table: azimuth x sqrt(elevation), as in sky.js
if(isMainThread){
 const A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});const root=path.resolve(import.meta.dirname,'..'),step=+(A.step||2),rays=+(A.rays||160),t0=Date.now();
 const {_electron}=await import('playwright'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-gi-')),app=await _electron.launch({cwd:root,args:['.','--windowed','--ww-hidden','--mute-audio','--user-data-dir='+dir]});let S;
 try{const p=await app.firstWindow();await p.goto('app://game/index.html?legacy=1&gi=0'+(A.mission?'&mission='+A.mission:''));await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:200});
  S=await p.evaluate(({SW,SH})=>{const g=window.__game,T=g.THREE,rt=g.cine.sky.rt,W=rt.width,H=rt.height,px=new Uint16Array(W*H*4);g.renderer.readRenderTargetPixels(rt,0,0,W,H,px);const h=T.DataUtils.fromHalfFloat,sky=[];
   for(let j=0;j<SH;j++)for(let i=0;i<SW;i++){const c=[0,0,0],x0=i*W/SW,y0=j*H/SH;let n=0;for(let y=y0;y<y0+H/SH;y+=2)for(let x=x0;x<x0+W/SW;x+=2){for(let k=0;k<3;k++)c[k]+=h(px[(y*W+x)*4+k]);n++}sky.push(...c.map(v=>v/n))}
   const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
   const b=g.world.bounds,M=g.world.MAP,l=g.cine.lights.sun;return{pos:b64(g.physics.geometry.attributes.position.array),surf:b64(Uint8Array.from(g.physics.surf)),names:g.physics.surfaces,sky,out:M.gi,y0:M.giY,lamps:M.lampLux?g.world.geo.lampsLit||[]:[],lux:M.lampLux||0,min:b.min.toArray(),max:b.max.toArray(),sun:g.cine.SUN.toArray(),sunE:l.color.toArray().map(c=>c*g.cine.lights.base.sun)}},{SW,SH})}
 finally{await app.close();try{fs.rmSync(dir,{recursive:true,force:true})}catch{}}
 console.log('GPU released');
 if(!S.out||!S.pos||!S.surf)throw Error('Missing map or collision data, skipping bake');
 const buf=Buffer.from(S.pos,'base64'),P0=new Float32Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length)),s0=Buffer.from(S.surf,'base64'),[x0,,z0]=S.min,[x1,,z1]=S.max;
 // drop the invisible walls that keep the player on the map
 const keep=[];for(let t=0;t<s0.length;t++){const on=(a,v)=>[0,1,2].every(k=>Math.abs(P0[t*9+k*3+a]-v)<.02);if(S.names[s0[t]]!=='edge'&&!(on(0,x0+1)||on(0,x1-1)||on(2,z0+1)||on(2,z1-1)))keep.push(t)}
 const sab=(T,n)=>new T(new SharedArrayBuffer(n*T.BYTES_PER_ELEMENT)),pos=sab(Float32Array,keep.length*9),surf=sab(Uint8Array,keep.length);keep.forEach((t,i)=>{pos.set(P0.subarray(t*9,t*9+9),i*9);surf[i]=s0[t]});
 const min=[x0,S.y0,z0],nx=Math.floor((x1-x0)/step)+1,nz=Math.floor((z1-z0)/step)+1,ny=Math.floor((S.max[1]-13-min[1])/step)+1,N=nx*ny*nz;
 // open-sky lighting, also used outside the grid: sky above, sunlit ground below
 const sunUp=S.sun[1],open=[0,1,2].map(()=>[0,0,0,0]);const skyAt=(d,k)=>{const u=Math.atan2(d[0],-d[2])/6.2831853,x=Math.floor((u-Math.floor(u))*SW)%SW,y=Math.min(SH-1,Math.floor(Math.sqrt(Math.asin(Math.min(1,d[1]))/1.5707963)*SH));return S.sky[(y*SW+x)*3+k]};
 const M=20000,D=[...Array(M)].map((_,i)=>{const y=1-2*(i+.5)/M,r=Math.sqrt(1-y*y),a=i*2.39996323;return[Math.cos(a)*r,y,Math.sin(a)*r]}),ground=[0,1,2].map(k=>{let e=0;for(const d of D)if(d[1]>0)e+=skyAt(d,k)*d[1]*4*Math.PI/M;return DEF[k]/Math.PI*(e+S.sunE[k]*sunUp)*.55});
 for(const d of D)for(let k=0;k<3;k++){const L=d[1]>0?skyAt(d,k):ground[k];open[k][0]+=L/M;for(let a=0;a<3;a++)open[k][a+1]+=L*d[a]/M}
 console.log(`${keep.length} triangles, ${nx}x${ny}x${nz} = ${N} probes, open sky`,open.map(o=>o.map(v=>+v.toFixed(3)).join()).join(' | '));
 const cur=sab(Float32Array,N*12),next=sab(Float32Array,N*12),ok=sab(Uint8Array,N),job=sab(Int32Array,1),nw=Math.max(1,Math.min(os.cpus().length,Math.floor(+A.workers||os.cpus().length-4)));for(let i=0;i<N;i++)for(let k=0;k<3;k++)cur.set(open[k].map(v=>v*.4),i*12+k*4);
 const W=[...Array(nw)].map(()=>new Worker(new URL(import.meta.url),{workerData:{pos,surf,lamps:S.lamps,lux:S.lux,names:S.names,sky:S.sky,sun:S.sun,sunE:S.sunE,ground,min,nx,ny,nz,step,cur,next,ok,job}}));
 const fill=()=>{ // give probes buried in walls or soil the average of their valid neighbours, so surfaces never pick up black
  let v=Uint8Array.from(ok),left=0;for(let it=0;it<4;it++){const w=v.slice();for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=x+nx*(y+ny*z);if(v[i])continue;const s=new Float64Array(12);let n=0;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const j=X+nx*(Y+ny*Z);if(!v[j])continue;const q=1/(a*a+b*b+c*c);n+=q;for(let k=0;k<12;k++)s[k]+=next[j*12+k]*q}if(n){for(let k=0;k<12;k++)next[i*12+k]=s[k]/n;w[i]=1}}v=w}
  for(let i=0;i<N;i++)if(!v[i]){left++;next.fill(0,i*12,i*12+12)}return left};
 for(let pass=0;pass<3;pass++){const t=Date.now();job[0]=0;await Promise.all(W.map(w=>new Promise((r,e)=>{w.once('message',r);w.once('error',e);w.postMessage({pass,rays:pass<2?rays/2:rays*2})})));const inv=N-ok.reduce((a,b)=>a+b,0),left=fill();cur.set(next);console.log(`pass ${pass+1}/3: ${((Date.now()-t)/1000).toFixed(1)} s, ${inv} buried probes, ${left} unused`)}
 W.forEach(w=>w.terminate());
 const out=new Uint16Array(N*12);for(let z=0;z<nz;z++)for(let c=0;c<3;c++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=x+nx*(y+ny*z),o=(x+nx*(y+c*ny+3*ny*z))*4;for(let k=0;k<4;k++)out[o+k]=(THREE.DataUtils.toHalfFloat(cur[i*12+c*4+k])+4)&0xfff8} // 7-bit mantissa packs far better
 const gz=zlib.gzipSync(Buffer.concat([Buffer.from(JSON.stringify({nx,ny,nz,min,step,sky:open.map(o=>o.map(v=>+v.toFixed(4)))})+'\n'),Buffer.from(out.buffer)]),{level:9});const output=path.join(root,S.out),tmp=output+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,gz);fs.renameSync(tmp,output);console.log(`${S.out} ${(gz.length/1e6).toFixed(1)} MB in ${((Date.now()-t0)/1000).toFixed(0)} s`);
}else{
 const {pos,surf,lamps,lux,names,sky,sun,sunE,ground,min,nx,ny,nz,step,cur,next,ok,job}=workerData;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(pos),3));const bvh=new MeshBVH(g,{indirect:true}),alb=names.map(n=>ALB[n]||DEF);
 const ray=new THREE.Ray(),S=new THREE.Vector3(...sun),n=new THREE.Vector3(),h=new THREE.Vector3(),smp=new Float64Array(12),hit=(o,d,m)=>{ray.origin.copy(o);ray.direction.copy(d);return bvh.raycastFirst(ray,THREE.DoubleSide,0,m)};
 const E=(o,n)=>{const R=Math.max(smp[o],1e-5),l=Math.hypot(smp[o+1],smp[o+2],smp[o+3]),k=Math.min(l/R,.98),q=.5+.5*(smp[o+1]*n.x+smp[o+2]*n.y+smp[o+3]*n.z)/Math.max(l,1e-6),p=1+2*k,a=(1-k)/(1+k);return Math.PI*R*(a+(1-a)*(p+1)*Math.pow(Math.max(q,1e-4),p))};
 const sample=p=>{smp.fill(0);const X=Math.min(nx-1.001,Math.max(0,(p.x-min[0])/step)),Y=Math.min(ny-1.001,Math.max(0,(p.y-min[1])/step)),Z=Math.min(nz-1.001,Math.max(0,(p.z-min[2])/step)),x=X|0,y=Y|0,z=Z|0,a=X-x,b=Y-y,c=Z-z;for(let m=0;m<8;m++){const w=(m&1?a:1-a)*(m&2?b:1-b)*(m&4?c:1-c);if(w<1e-4)continue;const i=(x+(m&1)+nx*(y+(m>>1&1)+ny*(z+(m>>2))))*12;for(let k=0;k<12;k++)smp[k]+=cur[i+k]*w}};
 const o=new THREE.Vector3(),d=new THREE.Vector3(),DN=new THREE.Vector3(0,-1,0);
 // Keep ray rotation local to each probe so a worker-count change does not touch every binary.
 function jitter(i,k){
  let v=i^Math.imul(k+1,0x9e3779b9);
  v=Math.imul(v^(v>>>16),0x7feb352d);
  v=Math.imul(v^(v>>>15),0x846ca68b);
  return ((v^(v>>>16))>>>0)/4294967296;
 }
 parentPort.on('message',({pass,rays})=>{const plane=nx*ny;for(let z;(z=Atomics.add(job,0,1))<nz;)for(let q=0;q<plane;q++){const i=z*plane+q,x=q%nx,y=q/nx|0;o.set(min[0]+x*step,min[1]+y*step,min[2]+z*step);const R=[0,0,0,0,0,0,0,0,0,0,0,0];next.fill(0,i*12,i*12+12);
   if(!hit(o,DN,300)){ok[i]=0;continue}                             // nothing below: under the terrain
   let seen=0;const r0=jitter(i,pass*2),r1=jitter(i,pass*2+1)*6.2831853;
   for(let s=0;s<rays;s++){const v=1-2*((s+r0)/rays),r=Math.sqrt(Math.max(0,1-v*v)),f=r1+s*2.39996323;d.set(Math.cos(f)*r,v,Math.sin(f)*r);const H=hit(o,d,400);let L;
    if(!H){if(d.y>0){const u=Math.atan2(d.x,-d.z)/6.2831853,sx=Math.floor((u-Math.floor(u))*64)%64,sy=Math.min(31,Math.floor(Math.sqrt(Math.asin(Math.min(1,d.y))/1.5707963)*32)),j=(sy*64+sx)*3;L=[sky[j],sky[j+1],sky[j+2]];seen++}else L=ground}
    else{n.copy(H.face.normal);if(n.dot(d)>0)n.negate();const A=alb[surf[H.faceIndex]]||DEF,nl=n.dot(S);h.copy(H.point).addScaledVector(n,.03);const lit=nl>0&&!hit(h,S,500)?nl:0;if(lit)seen++;h.addScaledVector(n,.72);sample(h);L=[0,1,2].map(k=>A[k]/Math.PI*(sunE[k]*lit+E(k*4,n)))}
    for(let k=0;k<3;k++){R[k*4]+=L[k];R[k*4+1]+=L[k]*d.x;R[k*4+2]+=L[k]*d.y;R[k*4+3]+=L[k]*d.z}}
   ok[i]=seen?1:0;for(let k=0;k<12;k++)next[i*12+k]=R[k]/rays;
   // street lamps: warm point lights straight into the probe, the bounce picks them up in the next pass
   for(const l of lamps){d.set(l[0]-o.x,l[1]-o.y,l[2]-o.z);const D=d.length();if(D>16||D<.05)continue;d.divideScalar(D);if(hit(o,d,D-.45))continue;const e=lux/(4*Math.PI)*(1-(D/16)**4)**2/(D*D+1.5);for(let k=0;k<3;k++){const L=e*[1,.62,.28][k];next[i*12+k*4]+=L;for(let a=0;a<3;a++)next[i*12+k*4+a+1]+=L*d.getComponent(a)}}}
  parentPort.postMessage(1)});
}
