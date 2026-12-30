import {bathsBase} from '../city/base-sites.js';
import {baseGrade} from '../city/base-grade.js';
import {bathsPrison} from '../city/prison-sites.js';
import {bathsGrade} from '../city/prison-clearance.js';
// Ground meshes: 1 m play area with splat weights, 5 m surroundings, stream water, channel walls, bridges, steps.
import {abanoVerge} from './abano-verge.js';
import {bathsJunction} from './baths-junction.js';
import {buildQuay} from './quay.js';
import * as THREE from 'three';
import {FX,smooth,clamp,lerp,vnoise,inside} from './geo.js';
import {MAP} from './maps/index.js';
import {L} from './textures.js';
import {shade} from './batch.js';
export function terrain(G,mats,scene,B,C,river){const{H,nx,nz,ix}=G,cols=[],survey=MAP.city&&new URLSearchParams(globalThis.location?.search).get('survey')==='1';
 const base=survey&&bathsBase();
 if(base)for(let z=166;z<=FX.z1;z++)for(let x=75;x<115;x++){
  const k=ix(x-FX.x0,z-FX.z0);H[k]=baseGrade(base,x,z,H[k]);
 }
 const quay=survey&&river?(G.quay=buildQuay(G,B,C,river,FX)):null;
 if(quay){bathsJunction(G,B);abanoVerge(G,B)}
 const wA=new Uint8Array(nx*nz*4),wB=new Uint8Array(nx*nz*4),nor=new Float32Array(nx*nz*3),ao=new Float32Array(nx*nz).fill(1);
 const green=G.green=G.green||[];
 // concavity AO + contact shade near walls
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=ix(i,j),h=H[q];let s=0,n=0,w=0;for(const[a,b]of[[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,2],[2,-2],[-2,-2]]){const ii=clamp(i+a,0,nx-1),jj=clamp(j+b,0,nz-1);s+=Math.max(-1,H[ix(ii,jj)]-h);n++}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(G.mask[ix(clamp(i+a,0,nx-1),clamp(j+b,0,nz-1))]>=0)w=1;ao[q]=clamp(1-Math.max(0,s/n)*.16-w*.2,.42,1);
  const dx=H[ix(Math.min(i+1,nx-1),j)]-H[ix(Math.max(i-1,0),j)],dz=H[ix(i,Math.min(j+1,nz-1))]-H[ix(i,Math.max(j-1,0))],l=Math.hypot(dx,2,dz);nor[q*3]=-dx/l;nor[q*3+1]=2/l;nor[q*3+2]=-dz/l;
  const x=FX.x0+i,z=FX.z0+j,slope=1-nor[q*3+1],n1=vnoise(x*.22,z*.22,1),n2=vnoise(x*.07,z*.07,2),d=G.sd[q],on=1-smooth(-.2,.9+n1*.6,d);
  const W=[0,0,0,0,0,0,0];const rock=smooth(.24,.42,slope+n1*.08);const town=MAP.town(x,z,d),gr=town?smooth(3.5,8,d)*.9:smooth(.8,3,d);
  const sIdx=G.nidx[q],gorge=sIdx>=0&&G.stream[sIdx].gorge&&G.near[q]<8;
  let grass=clamp((gr+n2*.7-.35)*1.4)*(gorge?.5:1),dirt=1-grass;if(gorge){W[6]+=.55*(1-grass)*(1-rock);dirt*=.9}
  W[4]=grass*(1-rock)*(1-on);W[3]+=dirt*(1-rock)*(1-on);W[5]=rock*(1-on*.75);W[6]*=(1-on);
  if(on>0){const k=G.surf[q];if(k===1)W[0]+=on;else if(k===2){W[1]+=on*(MAP.rough(x,z)?.35:1);if(MAP.rough(x,z))W[6]+=on*.65}else if(k===3)W[2]+=on;else{W[6]+=on*.5;W[3]+=on*.5}}
  if(!town&&d>.5&&MAP.hill(x,z))W[6]+=.25*n1*(1-rock);
  let t=0;for(const v of W)t+=v;for(let k=0;k<4;k++)wA[q*4+k]=clamp(W[k]/t)*255;for(let k=0;k<3;k++)wB[q*4+k]=clamp(W[k+4]/t)*255;
  const st=sIdx>=0?G.near[q]:99;wB[q*4+3]=255*(st<9?smooth(gorge?4:2.8,1.5,st)*.9:0)}
 const step=55;for(let cj=0;cj*step<nz-1;cj++)for(let ci=0;ci*step<nx-1;ci++){const x0=ci*step,z0=cj*step,x1=Math.min(x0+step,nx-1),z1=Math.min(z0+step,nz-1),w=x1-x0+1,h=z1-z0+1;const p=new Float32Array(w*h*3),n=new Int8Array(w*h*3),a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4),c=new Uint8Array(w*h*3),I=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=ix(x0+i,z0+j),k=j*w+i;p[k*3]=FX.x0+x0+i;p[k*3+1]=H[q];p[k*3+2]=FX.z0+z0+j;for(let r=0;r<3;r++){n[k*3+r]=nor[q*3+r]*127;c[k*3+r]=ao[q]*255}for(let r=0;r<4;r++){a[k*4+r]=wA[q*4+r];b[k*4+r]=wB[q*4+r]}
   if(i<w-1&&j<h-1){if(quay&&FX.z0+z0+j<quay.cuts[FX.x0+x0+i-quay.start])continue;const q1=q+1,q2=q+nx,q3=q+nx+1,M=G.mask;if(M[q]>=0&&M[q1]>=0&&M[q2]>=0&&M[q3]>=0&&!G.keepGround?.has(M[q]))continue;I.push(k,k+w,k+w+1,k,k+w+1,k+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));g.setAttribute('color',new THREE.BufferAttribute(c,3,true));g.setAttribute('wa',new THREE.BufferAttribute(a,4,true));g.setAttribute('wb',new THREE.BufferAttribute(b,4,true));g.setIndex(I);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mats.terrain);m.receiveShadow=true;m.castShadow=G.stream.some(s=>s.gorge&&s.x>p[0]-20&&s.x<p[0]+step+20&&s.z>p[2]-20&&s.z<p[2]+step+20);m.name='w:ground';scene.add(m);
  // colliders split by surface so footsteps differ
  const S={};for(let k=0;k<I.length;k+=3){const v=I[k]*4;const s=b[v+1]>150?'stone':b[v]>130?'grass':a[v]+a[v+1]+a[v+2]>120?'stone':'dirt';(S[s]||(S[s]=[])).push(I[k],I[k+1],I[k+2])}
  for(const s in S){const g2=new THREE.BufferGeometry();g2.setAttribute('position',g.attributes.position);g2.setIndex(S[s]);const m2=new THREE.Mesh(g2);m2.userData.surface=s;cols.push(m2)}
  if(quay&&p[2]<=-120&&p[0]+w>=quay.start)quay.pave(p,a,b)
 }
 // surroundings, 5 m grid with a hole for the play area; river bed sunk
 {const site=survey&&bathsPrison(),s=5,[ax,bx,az,bz]=MAP.far,X0=ax-15,Z0=az-15,n=(bx-ax+30)/s+1,m=(bz-az+30+(base?45:0))/s+1,p=[],nn=[],c=[],a=[],b=[],I=[],Y=(x,z)=>{let y=baseGrade(base,x,z,bathsGrade(site,x,z,G.coarse(x,z)));if(river&&inside(river,x,z))y=Math.min(y,-17);return y};
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const x=X0+i*s,z=Z0+j*s,y=Y(x,z),dx=Y(x+s,z)-Y(x-s,z),dz=Y(x,z+s)-Y(x,z-s),l=Math.hypot(dx,2*s,dz),sl=1-2*s/l,n1=vnoise(x*.06,z*.06,4);p.push(x,y,z);nn.push(-dx/l*127,2*s/l*127,-dz/l*127);const k=.8+.2*n1;c.push(k*255,k*255,k*255);const rock=smooth(.2,.36,sl+n1*.06),hill=MAP.hill(x,z)?1:.35,g=(1-rock)*clamp(hill*.6+n1*.6);a.push(0,0,0,(1-rock-g)*255);b.push(g*255,rock*255,0,0);
   // At the survey's east edge one row runs from dry land directly to
   // the sunken bed. Leave those seven cells to the continuous backdrop
   // bank instead of drawing an isolated fin over the distant river.
   if(base&&z>=bz+15&&(x< -15||x>=235))continue;
   if(survey&&river&&z===FX.z0&&x>=310&&x<345)continue;
   if(i<n-1&&j<m-1&&!(MAP.city&&z<FX.z0&&(survey||x>=FX.x0&&x+s<=FX.x1))&&!(x>=FX.x0&&x+s<=FX.x1&&z>=FX.z0&&z+s<=FX.z1)){const k=j*n+i;I.push(k,k+n,k+n+1,k,k+n+1,k+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(nn),3,true));g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(c),3,true));g.setAttribute('wa',new THREE.BufferAttribute(new Uint8Array(a),4,true));g.setAttribute('wb',new THREE.BufferAttribute(new Uint8Array(b),4,true));g.setIndex(I);g.computeBoundingSphere();const M=new THREE.Mesh(g,mats.terrain);M.receiveShadow=true;M.name='w:far-ground';scene.add(M)}
 return cols}

export function streamAndBridges(G,mats,scene,B,C){const S=G.stream,H=G.heightAt;if(!S.length){G.flights=[];return}
 // water ribbon
 {const p=[],u=[],I=[];let d=0;S.forEach((s,k)=>{if(k)d+=Math.hypot(s.x-S[k-1].x,s.z-S[k-1].z);const w=s.gorge?2.6:s.x<-150?2.2:2.7,y=s.y+(s.gorge?.16:.13);p.push(s.x-s.tz*w,y,s.z+s.tx*w,s.x+s.tz*w,y,s.z-s.tx*w);u.push(0,d,w*2,d);if(k&&!(S[k-1].y-s.y>.8)){const a=(k-1)*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let k=0;k<I.length;k+=3)[I[k],I[k+1]]=[I[k+1],I[k]];g.setIndex(I);g.computeVertexNormals()}
  {const N=g.attributes.normal;for(let k=0;k<N.count;k++)if(!(Math.abs(N.getX(k))+Math.abs(N.getY(k))+Math.abs(N.getZ(k))>1e-4))N.setXYZ(k,0,1,0)} // unused strip vertices have no faces: zero normals made NaN pixels
  const m=new THREE.Mesh(g,mats.water({alpha:1,depth:true,scale:.2,flow:.22,amp:2.4,foam:.80,foamK:.5}));m.name='w:stream';m.receiveShadow=true;scene.add(m)}
 // masonry channel walls through town: .52 m parapet, dropped to deck level where bridges cross
 const CH=G.CH,KB=.52,vis=S.filter(s=>!s.gorge&&s.x>-150&&s.z<112),atBridge=(x,z)=>G.bridges.find(b=>!b.gorge&&Math.abs((x-b.x)*-b.dz+(z-b.z)*b.dx)<b.half+.16&&Math.abs((x-b.x)*b.dx+(z-b.z)*b.dz)<4.8);
 // arc-length access so bridge mouths and stair gaps cut the parapet exactly where they start
 const arc=[0];for(let k=1;k<vis.length;k++)arc.push(arc[k-1]+Math.hypot(vis[k].x-vis[k-1].x,vis[k].z-vis[k-1].z));const total=arc[arc.length-1];
 const at=l=>{let k=1;while(k<arc.length-1&&arc[k]<l)k++;const a=vis[k-1],b=vis[k],t=clamp((l-arc[k-1])/(arc[k]-arc[k-1])),o={};for(const q of['x','y','z','tx','tz'])o[q]=lerp(a[q],b[q],t);return o};
 const top=(l,sd)=>{const s=at(l);return Math.max(s.y+.9,H(s.x-s.tz*sd*4.3,s.z+s.tx*sd*4.3)+.02)},CW=1.4;
 // stairs out of the channel every ~25 m: [z at the foot, bank]
 const flights=[];for(const[z,sd]of[[100,-1],[79,1],[63,1],[36,1],[19,1],[-4,1],[-31,-1],[-49,-1],[-58,-1]]){let k=0;vis.forEach((s,q)=>{if(Math.abs(s.z-z)<Math.abs(vis[k].z-z))k=q});const l0=arc[k],y0=vis[k].y-.3;let l1=l0+3;for(let q=0;q<12;q++)l1=l0+(top(l1,sd)-y0)*1.65;if(l1+1.6<total)flights.push({sd,l0,l1,l2:l1+1.6,y0})}
 for(const sd of[-1,1]){const state=l=>{const s=at(l),ox=-s.tz*sd,oz=s.tx*sd;return atBridge(s.x+ox*CH,s.z+oz*CH)?'b':flights.some(f=>f.sd===sd&&l>f.l1-.05&&l<f.l2)?'g':'w'};
  const Ls=[];for(let k=0;k<arc.length;k++){Ls.push(arc[k]);if(k<arc.length-1)for(let l=arc[k];l<arc[k+1];l+=.2){const m=Math.min(l+.2,arc[k+1]);if(state(l)!==state(m)){let a=l,b=m;const s0=state(l);for(let q=0;q<7;q++){const c=(a+b)/2;state(c)===s0?a=c:b=c}if(a>arc[k])Ls.push(a);if(b<arc[k+1])Ls.push(b)}}}
  let prev=null;for(const l of Ls){const s=at(l),ox=-s.tz*sd,oz=s.tx*sd,st=state(l),br=st==='b'&&atBridge(s.x+ox*CH,s.z+oz*CH),cur={l,x:s.x,z:s.z,ox,oz,b:s.y-.3,st,t:br?Math.max(br.y-.3,s.y+.4):top(l,sd)};
   if(prev){if(!br&&prev.st!=='b')cur.t=lerp(prev.t,cur.t,Math.min(1,(l-prev.l)*.6));const P=(q,d,y)=>[q.x+q.ox*d,y,q.z+q.oz*d],A=prev,D=cur,wall=A.st==='w'&&D.st==='w',mouth=A.st==='b'||D.st==='b',k0=wall?KB:0,ta=mouth&&A.st!=='b'?D.t:A.t,td=mouth&&D.st!=='b'?A.t:D.t;
    const Q=(a,b,c,d,l,cc,o)=>sd>0?B.quad(b,a,d,c,l,cc,o&&{...o,ao:o.ao&&[o.ao[1],o.ao[0],o.ao[3],o.ao[2]]}):B.quad(a,b,c,d,l,cc,o),both=(srf,a,b,c,d,l,cc,o)=>{Q(a,b,c,d,l,cc,o);C.quad(srf,a,b,c,d)},gd=q=>H(q.x+q.ox*4.3,q.z+q.oz*4.3)+.02;
    both('stone',P(A,CH,A.b),P(D,CH,D.b),P(D,CH,td+k0),P(A,CH,ta+k0),L.rubble,0xe8dcc8,{ao:[.45,.45,1,1]});
    if(wall){both('stone',P(A,CH-.05,ta+k0),P(D,CH-.05,td+k0),P(D,CH+.45,td+k0),P(A,CH+.45,ta+k0),L.pavers,0xffffff);both('stone',P(D,CH+.45,td-.1),P(A,CH+.45,ta-.1),P(A,CH+.45,ta+k0),P(D,CH+.45,td+k0),L.rubble,0xe8dcc8)}
    if(!mouth){const d0=wall?CH+.45:CH;both('stone',P(A,d0,ta),P(D,d0,td),P(D,4.3,gd(D)),P(A,4.3,gd(A)),L.pavers,0xe8e0d4);
     // landing level with the bank, hung on the channel side of the gap
     if(!wall&&A.st==='g'&&D.st==='g'){both('stone',P(A,CH-CW,ta),P(D,CH-CW,td),P(D,CH,td),P(A,CH,ta),L.pavers,0xe8e0d4);both('stone',P(A,CH-CW,A.b),P(D,CH-CW,D.b),P(D,CH-CW,td),P(A,CH-CW,ta),L.rubble,0xe0d4c0,{ao:[.5,.5,1,1]});for(const f of flights)if(f.sd===sd&&l>f.l1&&l<=f.l2)f.yt??=ta;const f=flights.find(f=>f.sd===sd&&l>f.l1&&l<=f.l2);if(f)f.end=D}}}prev=cur}
  for(const f of flights){if(f.sd!==sd||f.yt===undefined)continue;const n=Math.max(4,Math.ceil((f.yt-f.y0)/.19)),pt=(l,d,y)=>{const s=at(l);return[s.x-s.tz*sd*d,y,s.z+s.tx*sd*d]},i0=CH-CW,q4=(a,b,c,d,l,cc)=>sd>0?B.quad(b,a,d,c,l,cc):B.quad(a,b,c,d,l,cc);
   for(let k=0;k<n;k++){const a=lerp(f.l0,f.l1,k/n),b=lerp(f.l0,f.l1,(k+1)/n),ya=lerp(f.y0,f.yt,k/n),yb=lerp(f.y0,f.yt,(k+1)/n);q4(pt(a,i0,yb),pt(b,i0,yb),pt(b,CH,yb),pt(a,CH,yb),L.pavers,k%2?0xe8e0d4:0xd8ccb8);B.quad(pt(a,sd>0?i0:CH,ya),pt(a,sd>0?CH:i0,ya),pt(a,sd>0?CH:i0,yb),pt(a,sd>0?i0:CH,yb),L.ashlar,0xc8bca8);const bed=l=>at(l).y-.3;q4(pt(a,i0,bed(a)),pt(b,i0,bed(b)),pt(b,i0,yb),pt(a,i0,yb),L.rubble,0xe0d4c0);C.quad('stone',pt(a,i0,ya),pt(b,i0,yb),pt(b,CH,yb),pt(a,CH,ya));C.quad('stone',pt(a,i0,bed(a)),pt(b,i0,bed(b)),pt(b,i0,yb),pt(a,i0,ya))}
   if(f.end){const s=f.l2-.02,e=f.end;q4(pt(s,i0,e.b),pt(s,CH,e.b),pt(s,CH,e.t),pt(s,i0,e.t),L.rubble,0xe0d4c0);B.quad(pt(s,sd>0?CH:i0,e.b),pt(s,sd>0?i0:CH,e.b),pt(s,sd>0?i0:CH,e.t),pt(s,sd>0?CH:i0,e.t),L.rubble,0xe0d4c0);C.quad('stone',pt(s,i0,e.b),pt(s,CH,e.b),pt(s,CH,e.t),pt(s,i0,e.t))}}}
 G.flights=flights.map(f=>{const a=at(f.l0-.6),b=at(f.l1+.8),o=(s,d,y)=>[s.x-s.tz*f.sd*d,y,s.z+s.tx*f.sd*d];return{foot:o(a,CH-.7,a.y-.2),top:o(b,3.1,f.yt??0)}});
 for(const b of G.bridges){const hw=b.half+.15,wide=b.half>2,hl=(b.gorge?2.9:4.4)/Math.max(.6,b.sin)+(wide?1:0),ry=Math.atan2(-b.dz,b.dx),ya=H(b.x-b.dx*hl,b.z-b.dz*hl)+.03,yb=H(b.x+b.dx*hl,b.z+b.dz*hl)+.03,th=.24;
  B.at(b.x,0,b.z,ry,B=>{const ym=wide?Math.max((ya+yb)/2,b.bed+2.35):Math.max((ya+yb)/2+.12,b.bed+(b.gorge?.6:2.3)),lay=wide?L.cobble:L.planks,c=wide?0xffffff:0xc9a882,X=[-hl,-hl*.62,hl*.62,hl],Y=[ya,ym,ym,yb];for(let k=0;k<3;k++){const[x0,x1,y0,y1]=[X[k],X[k+1],Y[k],Y[k+1]];B.quad([x0,y0,hw],[x1,y1,hw],[x1,y1,-hw],[x0,y0,-hw],lay,c,wide?{}:{uv:[0,x0/1.6,0,x1/1.6,2*hw/1.6,x1/1.6,2*hw/1.6,x0/1.6]});for(const s of[1,-1]){const q=[[x0,y0-th,hw*s],[x1,y1-th,hw*s],[x1,y1,hw*s],[x0,y0,hw*s]];if(s<0)q.reverse();B.quad(...q,wide?L.ashlar:L.woodTrim,wide?0xffffff:0x8a6a4c)}B.quad([x0,y0-th,-hw],[x1,y1-th,-hw],[x1,y1-th,hw],[x0,y0-th,hw],wide?L.brick:L.planks,0x8a7a6a,{ao:[.6,.6,.6,.6]});
     const co=Math.cos(ry),si=Math.sin(ry),W=(x,y,z)=>[b.x+x*co+z*si,y,b.z-x*si+z*co];C.quad(wide?'stone':'wood',W(x0,y0,hw),W(x1,y1,hw),W(x1,y1,-hw),W(x0,y0,-hw));
     for(const s of[1,-1]){const z=hw*s;if(wide){if(b.cls!=='steps'){B.box((x0+x1)/2,Math.min(y0,y1)-.1,z,x1-x0,.95,.3,L.ashlar,0xffffff);C.quad('stone',W(x0,y0,z),W(x1,y1,z),W(x1,y1+.85,z),W(x0,y0+.85,z))}}else{B.beam([x0,y0+1,z],[x1,y1+1,z],.08,.07,L.woodTrim,0x7d5c40);B.beam([x0,y0+.55,z],[x1,y1+.55,z],.05,.05,L.woodTrim,0x7d5c40);const n=Math.max(1,Math.round((x1-x0)/1.4));for(let i=0;i<=n;i++){const t=i/n;B.box(lerp(x0,x1,t),lerp(y0,y1,t)-.2,z,.09,1.24,.09,L.woodTrim,0x7d5c40)}C.quad('wood',W(x0,y0,z),W(x1,y1,z),W(x1,y1+1,z),W(x0,y0+1,z))}}}});b.deck=Math.max((ya+yb)/2,b.bed+2.3)}}

// On the linen flight the path banks across the slope. A box exposes
// dark, triangular wall ends on one bank and hangs clear on the other.
// Splay the shoulders down to the ramp, preserving the five visible faces.
function bankedTread(G,B,x,y,z,ry,run,half,color){
 const cs=Math.cos(ry),sn=Math.sin(ry);
 const pt=(u,v,h)=>[x+u*cs+v*sn,h,z-u*sn+v*cs];
 function side(v){
  const a=pt(-run,v,0),b=pt(run,v,0),mid=pt(0,v,0);
  const ground=p=>G.heightAt(p[0],p[2]);
  a[1]=b[1]=Math.min(y-.18,ground(a)-.08,ground(b)-.08,ground(mid)-.08);
  const lip=v-Math.sign(v)*.23;
  return [a,b,pt(-run,lip,y),pt(run,lip,y)]
 }
 const [a,b,c,d]=side(half),[e,f,g,h]=side(-half);
 const stone=(p,q,r,s)=>B.quad(p,q,r,s,L.concrete,color);
 stone(c,d,h,g);
 stone(a,b,d,c);stone(f,e,g,h);
 stone(b,f,h,d);stone(e,a,c,g)
}

// Visible treads over the smooth ramps where the map has steps
export function steps(G,B){
 for(const r of G.roads){
  if(r.cls!=='steps')continue;
  for(let k=1;k<r.pts.length;k++){
   const a=r.pts[k-1],b=r.pts[k],d=Math.hypot(b[0]-a[0],b[1]-a[1]),dy=r.ys[k]-r.ys[k-1];
   if(d<.05||Math.abs(dy)/d<.06)continue;
   const n=Math.max(2,Math.round(Math.max(d/.42,Math.abs(dy)/.17))),ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
   for(let i=0;i<n;i++){
    const t=(i+.5)/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t),y=G.heightAt(x,z);
    if(G.bldAt(x,z))continue;
    const color=shade((r.id+(k>>2))%4?0xd8c8ae:0xc8b494,.8+.2*((i+k)%2));
    if(r.id===325&&z>18.5)bankedTread(G,B,x,y+.04,z,ry,d/(2*n)+.01,r.half,color);
    else if(r.id===551&&x> -47.1&&x< -43.4){
     // Keep the north side of the washhouse steps along the cage.
     // Trim only the side cutting through its floor and door threshold.
     const inset=.68;
     B.box(x-inset*Math.sin(ry),y-.32,z-inset*Math.cos(ry),d/n+.02,.36,2*(r.half-inset),L.concrete,color,{ry,skip:'b'})
    }else B.box(x,y-.32,z,d/n+.02,.36,r.half*2,L.concrete,color,{ry,skip:'b'})
   }
  }
 }
}
