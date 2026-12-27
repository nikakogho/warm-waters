// Light of a closed place: caged lamps baked into cine's irradiance volume at load, once with the power on and once with it off (emergency lamps and a trace of
// ambient only). Switching swaps the texture and the glowing glass, so no light is added or removed. lightAt(p): 0 dark .. 1 lit, -1 outside (daylight).
// The place is wide and flat with one tall shaft, so it has several volumes ({min,max,when(eye)}); the first whose `when` holds is the one in use.
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch} from './batch.js';
import {uniforms} from '../cine/gi.js';
const COL={cage:[1,.74,.44],strip:[.86,.95,.88],red:[1,.10,.04]},STEP=.5;
export const AMBIENT=.045;                                  // about a tenth of the open sky's .46, which the grade turns into almost black: a doorway can be told from the wall at 3 m
function volume(ctx,data,{min,max,when=()=>true},grass,sky){const nx=Math.round((max.x-min.x)/STEP),ny=Math.round((max.y-min.y)/STEP),nz=Math.round((max.z-min.z)/STEP),N=nx*ny*nz,air=new Uint8Array(N),id=(i,j,k)=>(k*ny+j)*nx+i,at=(i,j,k,v)=>v.set(min.x+(i+.5)*STEP,min.y+(j+.5)*STEP,min.z+(k+.5)*STEP),tex=[],lum=[],v=new THREE.Vector3(),d=new THREE.Vector3(),o=new THREE.Vector3(),h=THREE.DataUtils.toHalfFloat,U=uniforms,cells=[];
 function bake(){const ph=ctx.physics,A0=data.at;
  // the cells of each room, straight from the table
  for(const r in data.rooms){const q=data.rooms[r],R=(a,b,m,n)=>[Math.max(0,Math.ceil((a-m)/STEP-.5-.1)),Math.min(n-1,Math.floor((b-m)/STEP-.5+.1))],[i0,i1]=R(q[0]+A0[0],q[2]+A0[0],min.x,nx),[j0,j1]=R(q[4]+A0[1],q[4]+q[5]+A0[1],min.y,ny),[k0,k1]=R(q[1]+A0[2],q[3]+A0[2],min.z,nz);for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const n=id(i,j,k);if(!air[n]){air[n]=1;cells.push(i,j,k)}}}
  // open doorways join their rooms for the soft light
  const gap=(x,y,z,alongX,w)=>{for(let j=0;j<4;j++)for(let s=-1;s<=1;s++)for(let t=-w;t<=w+.01;t+=.45){const i=Math.floor((x+(alongX?t:s*.25)-min.x)/STEP),k=Math.floor((z+(alongX?s*.25:t)-min.z)/STEP),J=Math.floor((y+.25+j*.5-min.y)/STEP);if(i<0||J<0||k<0||i>=nx||J>=ny||k>=nz)continue;const q=id(i,J,k);if(!air[q]){air[q]=1;cells.push(i,J,k)}}};
  for(const q of data.doors)if(q.start==='open')gap(q.x,q.y,q.z,q.alongX,.45);for(const[x,y,z,ax,w]of data.gaps||[])gap(x,y,z,ax,w);
  for(const state of[0,1]){const S=new Float32Array(N*12),lights=[...data.lamps.filter(l=>l.kind==='red'||(!state&&l.power>0)).map(l=>({p:l.pos,c:COL[l.kind],k:l.power*(l.kind==='red'?7:l.kind==='strip'?11:10),R:l.kind==='red'?6:l.kind==='strip'?9.5:8.5})),...sky.map(s=>({p:s.pos,c:[.62,.78,1],k:s.power,R:s.reach||11}))];
   for(const l of lights)for(let q=0;q<cells.length;q+=3){const i=cells[q],k=cells[q+2],x=min.x+(i+.5)*STEP-l.p.x,z=min.z+(k+.5)*STEP-l.p.z;if(x*x+z*z>l.R*l.R)continue;const j=cells[q+1];at(i,j,k,v);d.subVectors(l.p,v);const r=d.length();if(r>l.R)continue;if(r>.35){o.copy(l.p).addScaledVector(d,-.12/r);if(!ph.lineOfSight(v,o))continue}d.divideScalar(Math.max(r,.01));const w=(1-(r/l.R)**2)**2,E=l.k*w/(r*r+.45)/12.566,n=id(i,j,k)*12;for(let c=0;c<3;c++){const e=E*l.c[c];S[n+c*4]+=e;S[n+c*4+1]+=e*d.x*.92;S[n+c*4+2]+=e*d.y*.92;S[n+c*4+3]+=e*d.z*.92}}
   // light thrown back by walls: a slow diffusion through the air cells, so it goes round corners and through open doors but not through walls
   let A=new Float32Array(N*3),T=new Float32Array(N*3);const nb=[1,-1,nx,-nx,nx*ny,-nx*ny];for(let it=0;it<46;it++){for(let q=0;q<cells.length;q+=3){const n=id(cells[q],cells[q+1],cells[q+2]);for(let c=0;c<3;c++){let s=0;for(const o of nb)s+=air[n+o]?A[(n+o)*3+c]:A[n*3+c]*.72;T[n*3+c]=s/6+S[n*12+c*4]*.085}}[A,T]=[T,A]}
   const out=new Uint16Array(N*12),Y=new Float32Array(N),put=(i,j,k,n)=>{for(let c=0;c<3;c++){const o=((k*ny*3+c*ny+j)*nx+i)*4;for(let e=0;e<4;e++)out[o+e]=h(S[n*12+c*4+e])}};
   for(let q=0;q<cells.length;q+=3){const n=id(cells[q],cells[q+1],cells[q+2]);for(let c=0;c<3;c++)S[n*12+c*4]+=A[n*3+c]+AMBIENT*[.9,1,1.12][c];Y[n]=S[n*12]*.3+S[n*12+4]*.6+S[n*12+8]*.1}
   // solid cells take the mean of the air beside them, so that walls sampled between cells do not go dark; the rest is dim, or open sky above the grass
   const cnt=new Uint8Array(N);for(let q=0;q<cells.length;q+=3){const i=cells[q],j=cells[q+1],k=cells[q+2],m=id(i,j,k)*12;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let g=-1;g<=1;g++){const I=i+a,J=j+b,K=k+g;if(I<0||J<0||K<0||I>=nx||J>=ny||K>=nz)continue;const n=id(I,J,K);if(air[n])continue;cnt[n]++;for(let e=0;e<12;e++)S[n*12+e]+=S[m+e]}}
   const dim=h(AMBIENT);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){const over=min.y+(j+.5)*STEP>data.at[1]+grass;for(let i=0;i<nx;i++){const n=id(i,j,k);if(!air[n]){if(over){[U.cineSkyR,U.cineSkyG,U.cineSkyB].forEach((u,e)=>u.value.toArray(S,n*12+e*4))}else if(cnt[n])for(let e=0;e<12;e++)S[n*12+e]/=cnt[n];else{for(let c=0;c<3;c++)out[((k*ny*3+c*ny+j)*nx+i)*4]=dim;continue}}put(i,j,k,n)}}
   const t=new THREE.Data3DTexture(out,nx,ny*3,nz);t.format=THREE.RGBAFormat;t.type=THREE.HalfFloatType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;ctx.renderer.initTexture(t);tex.push(t);lum.push(Y)}}
 const dim=new THREE.Vector3(nx,ny,nz),inv=new THREE.Vector3(1/(nx*STEP),1/(ny*STEP),1/(nz*STEP));
 return{when,bake,cells:()=>cells.length/3,bind(k){U.cineVol.value=tex[k];U.cineVolMin.value.copy(min);U.cineVolInv.value.copy(inv);U.cineVolDim.value.copy(dim);U.cineVolOn.value=1},
  at(p,k){const i=Math.floor((p.x-min.x)/STEP),K=Math.floor((p.z-min.z)/STEP),j=Math.floor((p.y+1-min.y)/STEP);return i<0||j<0||K<0||i>=nx||j>=ny||K>=nz?undefined:lum[k][id(i,j,K)]}}}
// vols: [{min,max (world; max.y a little above the grass where the hatch is),when}]; data: from bunker(); sky: [{pos,power}] daylight coming in
export function bunkerLight(ctx,data,{vols,grass=24.8,sky=[]}){const V=vols.map(q=>volume(ctx,data,q,grass,sky)),groups=[new THREE.Group(),new THREE.Group()],root=new THREE.Group();let on=true,flick=0,shown=-1,bound=true,now=null;root.name='lamps';root.add(...groups);
 // glass: one mesh per room, handed to the culling
 const glass=(mats,cull)=>{for(const[g,em]of[[0,1],[1,0]]){const by=new Map(),of=r=>{let b=by.get(r);if(!b)by.set(r,b=new Batch({chunk:0,name:'lamps'}));return b};for(const l of data.lamps){const b=of(l.room),red=l.kind==='red',e=red?1:l.power>0?em:0,p=l.pos;if(l.kind==='strip')b.box(p.x,p.y-.035,p.z,1.2,.05,.07,L.cloth,e?0xf0fff4:0x8a9088,{em:e*.9,skip:'',ry:l.ry});else b.lathe(p.x,p.y-.08,p.z,[[.03,0],[.055,.05],[.055,.12],[.02,.17]],8,L.cloth,red?0xff2a18:e?0xffd9a0:0x8a8a80,{em:red?.7:e})}if(em)for(const[x,y,z,ry,c]of data.glow||[])of(data.room(new THREE.Vector3(x,y,z)))?.box(x,y,z,.022,.022,.016,L.cloth,c,{ry,em:.8,skip:'b'});
   for(const[r,b]of by)for(const m of b.build(null,mats,{shadow:false})){m.matrixAutoUpdate=true;groups[g].add(m);cull?.add(r,v=>{m.visible=v})}}groups[1].visible=false;ctx.scene.add(root)};
 const use=()=>{if(bound&&now)now.bind(Math.max(0,shown))},show=k=>{if(k===shown)return;shown=k;use();groups[0].visible=k===0;groups[1].visible=k===1};
 return{glass,groups,root,get on(){return on},cells:()=>V.reduce((n,q)=>n+q.cells(),0),
  bind(v){bound=v;use()}, // bind(false): another light volume is in use, the world puts its own back
  init(){for(const q of V)q.bake();now=V[0];show(0)},
  // on: lamps come back with a stutter; off: they die the same way
  power(v,quick=false){if(on===v)return;on=v;flick=quick?0:.55;if(quick)show(on?0:1)},
  reset(){on=true;flick=0;show(0)},
  update(dt){const q=V.find(q=>q.when(ctx.camera.position))||V[0];if(q!==now){now=q;use()}if(flick>0){flick-=dt;show(flick<=0?(on?0:1):Math.sin(flick*47)>.1?0:1)}},
  lightAt(p){if(p.y>data.at[1]+grass-.3)return-1;const y=(V.find(q=>q.when(p))||V[0]).at(p,on?0:1);return y===undefined?0:Math.min(1,Math.max(0,(y-AMBIENT*1.5)/.12))}}}
