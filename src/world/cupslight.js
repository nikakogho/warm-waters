// Light of the courtyard house: every lamp is worked out once at load (what it reaches, and what the walls throw back), so any of them can be put out later: the irradiance volume of cine/gi.js is
// the open sky plus the lamps that burn. lamps: [{id,pos,power,col,R,on}]. lightAt(p): 0 night .. 1 beside a lamp.
import * as THREE from 'three';
import {uniforms as U} from '../cine/gi.js';
const STEP=.5,SKY=[[.0243,.002,.005,.001],[.0290,.002,.006,.001],[.0460,.003,.010,.001]],UP=[[0,1,0],[.8,1,0],[-.8,1,0],[0,1,.8],[0,1,-.8]],BOUNCE=16;
export function lampLight(ctx,lamps,{min,max}){const nx=Math.round((max.x-min.x)/STEP),ny=Math.round((max.y-min.y)/STEP),nz=Math.round((max.z-min.z)/STEP),N=nx*ny*nz,id=(i,j,k)=>(k*ny+j)*nx+i,v=new THREE.Vector3(),d=new THREE.Vector3(),o=new THREE.Vector3(),half=THREE.DataUtils.toHalfFloat;
 const S=new Float32Array(N*12),Y=new Float32Array(N),out=new Uint16Array(N*12),by=new Map(lamps.map(l=>[l.id,{l,cells:null,on:false}])),at=(i,j,k,q)=>q.set(min.x+(i+.5)*STEP,min.y+(j+.5)*STEP,min.z+(k+.5)*STEP);let tex=null;
 const put=n=>{const i=n%nx,j=(n/nx|0)%ny,k=n/(nx*ny)|0;for(let c=0;c<3;c++){const q=((k*ny*3+c*ny+j)*nx+i)*4;for(let e=0;e<4;e++)out[q+e]=half(S[n*12+c*4+e])}Y[n]=S[n*12]*.3+S[n*12+4]*.6+S[n*12+8]*.1};
 function bake(){const ph=ctx.physics,H=[0,1,2].map(()=>new Uint8Array(N)),dir=new THREE.Vector3(); // H: is the way to the next cell along x, y, z open?
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){at(i,j,k,v);const n=id(i,j,k);for(let a=0;a<3;a++)H[a][n]=ph.raycast(v,dir.set(+(a===0),+(a===1),+(a===2)),STEP)?0:1}
  // how much of the sky a place sees, on every second cell
  for(let k=0;k<nz;k+=2)for(let j=0;j<ny;j+=2)for(let i=0;i<nx;i+=2){at(i,j,k,v);let s=0;for(const q of UP)if(!ph.raycast(v,dir.set(...q),30))s+=.2;for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let g=0;g<2;g++)if(i+a<nx&&j+b<ny&&k+g<nz){const n=id(i+a,j+b,k+g)*12;for(let c=0;c<3;c++)for(let e=0;e<4;e++)S[n+c*4+e]=SKY[c][e]*s}}
  for(const q of by.values()){const l=q.l,R=l.R||8,lo=['x','y','z'].map((a,i)=>Math.max(0,Math.floor((l.pos[a]-R-min[a])/STEP))),hi=['x','y','z'].map((a,i)=>Math.min([nx,ny,nz][i]-1,Math.floor((l.pos[a]+R-min[a])/STEP))),w=hi.map((h,i)=>h-lo[i]+1),M=w[0]*w[1]*w[2],D=new Float32Array(M*4),ix=(i,j,k)=>(k*w[1]+j)*w[0]+i,glob=new Uint32Array(M);
   for(let k=0;k<w[2];k++)for(let j=0;j<w[1];j++)for(let i=0;i<w[0];i++){const m=ix(i,j,k);glob[m]=id(i+lo[0],j+lo[1],k+lo[2]);at(i+lo[0],j+lo[1],k+lo[2],v);d.subVectors(l.pos,v);const r=d.length();if(r>R)continue;d.divideScalar(Math.max(r,.01));if(r>.35&&!ph.lineOfSight(v,o.copy(l.pos).addScaledVector(d,-.12)))continue;let f=1;if(l.dir){f=-d.dot(l.dir);f=f>l.cos?1:0}const E=f*10*l.power*(1-(r/R)**2)**2/(r*r+.45)/12.566;D[m*4]=E;D[m*4+1]=E*d.x*.92;D[m*4+2]=E*d.y*.92;D[m*4+3]=E*d.z*.92}
   let A=new Float32Array(M),T=new Float32Array(M);for(let t=0;t<BOUNCE;t++){for(let k=0;k<w[2];k++)for(let j=0;j<w[1];j++)for(let i=0;i<w[0];i++){const m=ix(i,j,k),n=glob[m],b=A[m]*.7;let s=0;
     s+=i+1<w[0]&&H[0][n]?A[m+1]:b;s+=i>0&&H[0][n-1]?A[m-1]:b;s+=j+1<w[1]&&H[1][n]?A[m+w[0]]:b;s+=j>0&&H[1][n-nx]?A[m-w[0]]:b;s+=k+1<w[2]&&H[2][n]?A[m+w[0]*w[1]]:b;s+=k>0&&H[2][n-nx*ny]?A[m-w[0]*w[1]]:b;T[m]=s/6+D[m*4]*.10}[A,T]=[T,A]}
   const idx=[],val=[];for(let m=0;m<M;m++)if(D[m*4]+A[m]>2e-4){idx.push(glob[m]);val.push(D[m*4]+A[m],D[m*4+1],D[m*4+2],D[m*4+3])}q.cells=Uint32Array.from(idx);q.val=Float32Array.from(val)}}
 const add=(q,s)=>{const c=q.l.col;for(let i=0;i<q.cells.length;i++){const n=q.cells[i];for(let a=0;a<3;a++)for(let e=0;e<4;e++)S[n*12+a*4+e]+=s*c[a]*q.val[i*4+e];put(n)}if(tex)tex.needsUpdate=true};
 return{get ready(){return!!tex},on:k=>by.get(k)?.on,
  init(){bake();for(let n=0;n<N;n++)put(n);tex=new THREE.Data3DTexture(out,nx,ny*3,nz);tex.format=THREE.RGBAFormat;tex.type=THREE.HalfFloatType;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.wrapS=tex.wrapT=tex.wrapR=THREE.ClampToEdgeWrapping;tex.unpackAlignment=1;tex.needsUpdate=true;
   U.cineVol.value=tex;U.cineVolMin.value.copy(min);U.cineVolInv.value.set(1/(nx*STEP),1/(ny*STEP),1/(nz*STEP));U.cineVolDim.value.set(nx,ny,nz);U.cineSkyR.value.fromArray(SKY[0]);U.cineSkyG.value.fromArray(SKY[1]);U.cineSkyB.value.fromArray(SKY[2]);U.cineVolOn.value=1},
  set(k,on){const q=by.get(k);if(!q||q.on===on||!q.cells)return false;q.on=on;add(q,on?1:-1);return true},
  lightAt(p){const i=Math.floor((p.x-min.x)/STEP),j=Math.floor((p.y+1-min.y)/STEP),k=Math.floor((p.z-min.z)/STEP);if(!tex||i<0||j<0||k<0||i>=nx||j>=ny||k>=nz)return .1;return Math.min(1,Math.max(0,(Y[id(i,j,k)]-.06)/.16))}}}
