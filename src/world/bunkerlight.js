// Light of a closed place: caged lamps baked into cine's irradiance volume at load, once with the power on and once with it off (emergency lamps and a trace of
// ambient only). Switching swaps the texture and the glowing glass, so no light is added or removed. lightAt(p): 0 dark .. 1 lit, -1 outside (daylight).
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch} from './batch.js';
import {uniforms} from '../cine/gi.js';
const COL={cage:[1,.74,.44],strip:[.86,.95,.88],red:[1,.10,.04]},STEP=.5;
export const AMBIENT=.045;                                  // about a tenth of the open sky's .46, which the grade turns into almost black: a doorway can be told from the wall at 3 m
// box: {min,max} world, max.y a little above the grass (cells above data.grass that are not indoors hold the open sky); data: from bunker(); sky: [{pos,power}] daylight coming in
export function bunkerLight(ctx,data,{min,max,grass=24.8,sky=[]}){const nx=Math.round((max.x-min.x)/STEP),ny=Math.round((max.y-min.y)/STEP),nz=Math.round((max.z-min.z)/STEP),N=nx*ny*nz,air=new Uint8Array(N),id=(i,j,k)=>(k*ny+j)*nx+i,at=(i,j,k,v)=>v.set(min.x+(i+.5)*STEP,min.y+(j+.5)*STEP,min.z+(k+.5)*STEP),tex=[],lum=[],v=new THREE.Vector3(),d=new THREE.Vector3(),h=THREE.DataUtils.toHalfFloat,U=uniforms;
 const groups=[new THREE.Group(),new THREE.Group()];let on=true,flick=0,cells=[],shown=-1,bound=true;
 const glass=(mats)=>{for(const[g,em]of[[0,1],[1,0]]){const b=new Batch({chunk:0,name:'lamps'});for(const l of data.lamps){const red=l.kind==='red',e=red?1:l.power>0?em:0,p=l.pos;if(l.kind==='strip')b.box(p.x,p.y-.035,p.z,1.2,.05,.07,L.cloth,e?0xf0fff4:0x8a9088,{em:e*.9,skip:''});else b.lathe(p.x,p.y-.08,p.z,[[.03,0],[.055,.05],[.055,.12],[.02,.17]],8,L.cloth,red?0xff2a18:e?0xffd9a0:0x8a8a80,{em:red?.7:e})}if(em)for(const[x,y,z,ry,c]of data.glow||[])b.box(x,y,z,.022,.022,.016,L.cloth,c,{ry,em:.8,skip:'b'});for(const m of b.build(null,mats,{shadow:false})){m.matrixAutoUpdate=true;groups[g].add(m)}ctx.scene.add(groups[g])}groups[1].visible=false};
 function bake(){const ph=ctx.physics;for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){at(i,j,k,v);const r=data.room(v);if(!r)continue;const q=data.rooms[r],x=v.x-data.at[0],y=v.y-data.at[1],z=v.z-data.at[2];if(x<q[0]-.05||x>q[2]+.05||z<q[1]-.05||z>q[3]+.05||y<q[4]-.05||y>q[4]+q[5])continue;air[id(i,j,k)]=1;cells.push(i,j,k)}
  // open doorways join their rooms for the soft light
  for(const o of data.doors)if(o.start==='open')for(let j=0;j<4;j++)for(let s=-1;s<=1;s++)for(let t=-1;t<=1;t++){const i=Math.floor((o.x+(o.alongX?t*.45:s*.25)-min.x)/STEP),k=Math.floor((o.z+(o.alongX?s*.25:t*.45)-min.z)/STEP),J=Math.floor((o.y+.25+j*.5-min.y)/STEP),q=id(i,J,k);if(!air[q]){air[q]=1;cells.push(i,J,k)}}
  for(const state of[0,1]){const S=new Float32Array(N*12),lights=[...data.lamps.filter(l=>l.kind==='red'||(!state&&l.power>0)).map(l=>({p:l.pos,c:COL[l.kind],k:l.power*(l.kind==='red'?7:l.kind==='strip'?11:10),R:l.kind==='red'?6:l.kind==='strip'?9.5:8.5})),...sky.map(s=>({p:s.pos,c:[.62,.78,1],k:s.power,R:s.reach||11}))];
   for(const l of lights)for(let q=0;q<cells.length;q+=3){const i=cells[q],j=cells[q+1],k=cells[q+2];at(i,j,k,v);d.subVectors(l.p,v);const r=d.length();if(r>l.R)continue;if(r>.35){const o=l.p.clone().addScaledVector(d,-.12/r);if(!ph.lineOfSight(v,o))continue}d.divideScalar(Math.max(r,.01));const w=(1-(r/l.R)**2)**2,E=l.k*w/(r*r+.45)/12.566,n=id(i,j,k)*12;for(let c=0;c<3;c++){const e=E*l.c[c];S[n+c*4]+=e;S[n+c*4+1]+=e*d.x*.92;S[n+c*4+2]+=e*d.y*.92;S[n+c*4+3]+=e*d.z*.92}}
   // light thrown back by walls: a slow diffusion through the air cells, so it goes round corners and through open doors but not through walls
   let A=new Float32Array(N*3),T=new Float32Array(N*3);const nb=[1,-1,nx,-nx,nx*ny,-nx*ny];for(let it=0;it<46;it++){for(let q=0;q<cells.length;q+=3){const n=id(cells[q],cells[q+1],cells[q+2]);for(let c=0;c<3;c++){let s=0;for(const o of nb)s+=air[n+o]?A[(n+o)*3+c]:A[n*3+c]*.72;T[n*3+c]=s/6+S[n*12+c*4]*.085}}[A,T]=[T,A]}
   const out=new Uint16Array(N*12),Y=new Float32Array(N),put=(i,j,k,n)=>{for(let c=0;c<3;c++){const o=((k*ny*3+c*ny+j)*nx+i)*4;for(let e=0;e<4;e++)out[o+e]=h(S[n*12+c*4+e])}};
   for(let q=0;q<cells.length;q+=3){const n=id(cells[q],cells[q+1],cells[q+2]);for(let c=0;c<3;c++)S[n*12+c*4]+=A[n*3+c]+AMBIENT*[.9,1,1.12][c];Y[n]=S[n*12]*.3+S[n*12+4]*.6+S[n*12+8]*.1}
   for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const n=id(i,j,k);if(!air[n]){let c=0;for(let e=0;e<12;e++)S[n*12+e]=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let g=-1;g<=1;g++){const I=i+a,J=j+b,K=k+g;if(I<0||J<0||K<0||I>=nx||J>=ny||K>=nz)continue;const m=id(I,J,K);if(!air[m])continue;c++;for(let e=0;e<12;e++)S[n*12+e]+=S[m*12+e]}if(min.y+(j+.5)*STEP>data.at[1]+grass)[U.cineSkyR,U.cineSkyG,U.cineSkyB].forEach((u,e)=>u.value.toArray(S,n*12+e*4));else if(c)for(let e=0;e<12;e++)S[n*12+e]/=c;else for(let e=0;e<3;e++)S[n*12+e*4]=AMBIENT}put(i,j,k,n)}
   const t=new THREE.Data3DTexture(out,nx,ny*3,nz);t.format=THREE.RGBAFormat;t.type=THREE.HalfFloatType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;ctx.renderer.initTexture(t);tex.push(t);lum.push(Y)}}
 const show=k=>{if(k===shown)return;shown=k;if(bound)U.cineVol.value=tex[k];groups[0].visible=k===0;groups[1].visible=k===1};
 return{glass,groups,get on(){return on},get tex(){return tex[Math.max(0,shown)]},bind(v){bound=v}, // bind(false): another light volume is in use, the world swaps them
  cells:()=>cells.length/3,
  init(){bake();U.cineVolMin.value.copy(min);U.cineVolInv.value.set(1/(nx*STEP),1/(ny*STEP),1/(nz*STEP));U.cineVolDim.value.set(nx,ny,nz);U.cineVolOn.value=1;show(0)},
  // on: lamps come back with a stutter; off: they die the same way
  power(v,quick=false){if(on===v)return;on=v;flick=quick?0:.55;if(quick)show(on?0:1)},
  reset(){on=true;flick=0;show(0)},
  update(dt){if(flick>0){flick-=dt;show(flick<=0?(on?0:1):Math.sin(flick*47)>.1?0:1)}},
  lightAt(p){if(p.y>data.at[1]+grass-.3)return-1;const i=Math.floor((p.x-min.x)/STEP),k=Math.floor((p.z-min.z)/STEP),j=Math.floor((p.y+1-min.y)/STEP);if(i<0||j<0||k<0||i>=nx||j>=ny||k>=nz)return 0;const Y=lum[on?0:1];let y=Y[id(i,j,k)];return Math.min(1,Math.max(0,(y-AMBIENT*1.5)/.12))}}}
