// Trees, shrubs, hide zones, vines, gorge boulders and the Leghvtakhevi waterfall.
import * as THREE from 'three';
import {L} from './textures.js';
import {shade} from './batch.js';
import {rng,hash,vnoise,lerp} from './geo.js';
import {MAP} from './maps/index.js';
// every plant and rock builder; also used by the sandbox (src/stubs/gym.js)
export function plants(G,B,C,R=rng(5)){const H=G.ground;
 const P=(...a)=>G.scan.put(...a),nz3=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},X3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // one painted twig: from base b along d, l long, w wide, normals bent away from the crown centre
 const spray=(b,d,l,w,ce,lay,col,wind)=>{const a=R()*6.283,rv=nz3(X3(d,[Math.cos(a),Math.sin(a)*.6,Math.sin(a*1.7)])),p=(u,v)=>[b[0]+d[0]*l*v+rv[0]*w*u,b[1]+d[1]*l*v+rv[1]*w*u,b[2]+d[2]*l*v+rv[2]*w*u],q=[p(-.5,0),p(.5,0),p(.5,1),p(-.5,1)];B.card(...q,lay,col,{nrm:q.map(v=>nz3([v[0]-ce[0],(v[1]-ce[1])*.9+.3*l,v[2]-ce[2]])),wind:[wind*.35,wind*.35,wind,wind]})};
 // crown: sprays start on an inner shell and reach outwards; lower and inner ones are darker
 const crown=(x,y,z,rx,ry,n,l,lay,c,w)=>{
  // Interleave the silhouette and infill along the same spiral. Preserve the
  // random stream so changing detail never shifts later plants or colliders.
  const tree=lay===L.plane||lay===L.fig,ce=[x,y-ry*.25,z];
  const seed=hash(x*11|0,z*11|0)*6.283;
  for(let i=0;i<n;i++){
   const v=1-2*(i+.5)/n,a=i*2.39996+R()*.5,q=Math.sqrt(Math.max(0,1-v*v)),k=.25+.62*Math.sqrt(R());
   const lobe=tree?1+.11*Math.sin(3*a+seed+v*2)+.045*Math.cos(7*a-seed):1;
   const lump=.82+.36*vnoise(a*1.3,v*3,x|0);
   const b=[x+Math.cos(a)*q*rx*k*lobe,y+v*ry*k,z+Math.sin(a)*q*rx*k*lobe];
   const d=nz3([Math.cos(a)*q+(R()-.5)*1.1,v*.8+.1+(R()-.5)*.9,Math.sin(a)*q+(R()-.5)*1.1]);
   const infill=tree&&i%2===1,scale=tree?(infill?.87:1.14):1;
   const tint=tree?(.92+.13*Math.sin(seed+a*2+v))*(infill?.87:1.07):1;
   const prior=B.lod;if(infill&&!prior)B.lod=1;
   spray(b,d,l*lump*(.8+R()*.4)*scale,l*.95*scale,ce,lay,shade(c,tint*(.60+.42*(v*.5+.5))*(.72+.5*k)*(.9+R()*.2)),w);
   B.lod=prior;
  }
 };
 const limbs=(x,y,z,h,r,n,t,c)=>{for(let i=0;i<n;i++){const a=i*2.4+R(),m=[x+Math.cos(a)*r*.35,y+h*(.52+R()*.1),z+Math.sin(a)*r*.35];B.beam([x,y+h*(.26+.05*i/n),z],m,t,t,L.bark,c);B.beam(m,[x+Math.cos(a+.3)*r*.8,y+h*(.72+R()*.14),z+Math.sin(a+.3)*r*.8],t*.6,t*.6,L.bark,c)}};
 const plane=(x,z,h,col=0xe6eecc)=>{const y=H(x,z),r=h*.4;B.kind='opaque';B.lathe(x,y-.4,z,[[.36,0],[.24,.7],[.19,h*.35],[.10,h*.72]],9,L.bark,0xd8ccb0);limbs(x,y,z,h,r,5,.13,0xcabd9e);B.kind='cutout';crown(x,y+h*.70,z,r,h*.31,170,h*.15,L.plane,col,.5);B.kind='opaque';C.cyl('wood',x,y-.3,z,.3,3,6)};
 const fig=(x,z,h)=>{const y=H(x,z);B.kind='opaque';limbs(x,y-h*.24,z,h,h*.5,4,.11,0xb8ad98);B.kind='cutout';crown(x,y+h*.58,z,h*.58,h*.42,95,h*.22,L.fig,0xf0f8c8,.4);B.kind='opaque'};
 const cypress=(x,z,h)=>{
  const y=H(x,z);
  B.kind='opaque';
  B.lathe(x,y-.3,z,[[.17,0],[.12,1.4]],7,L.bark,0xa89880);
  // A recessed, mottled green core behind the sprays. The old black cloth
  // appeared between edge-on cards when approaching the courtyard fountain.
  B.lathe(x,y+.68,z,[[.105,0],[h*.036,h*.18],[h*.031,h*.54],[.024,h*.82]],
   7,L.grass,0x8eb9bc,{ao:[.63,.86,.94,1],rep:3});
  B.kind='cutout';
  // Wrap overlapping fans around the column instead of slicing through
  // the core. Keep precisely two draws per fan from the shared scene RNG.
  const n=46;
  for(let i=0;i<n;i++){
   const tone=R(),jitter=R()-.5,t=Math.max(0,i-3)/(n-4);
   const a=i*2.39996+jitter*.34,c=Math.cos(a),s=Math.sin(a);
   const taper=1-.69*t*t,w=h*(.056+tone*.012)*taper;
   const low=y+.55+h*(.8*t+jitter*.012),high=low+h*(.18+.035*tone);
   const r=h*(.022+.026*Math.min(1,t*6))*taper;
   const tip=h*(.075+jitter*.023)*(1-.94*t*t);
   const edge=(side,top)=>{
    const u=w*(side*(top?.95:.72)+(top?jitter*.55:0)),v=top?tip:r;
    return [x+c*v-s*u,top?high:low,z+s*v+c*u]
   };
   const normal=(k,up)=>nz3([c-s*k,up,s+c*k]);
   B.card(edge(1,false),edge(-1,false),edge(-1,true),edge(1,true),L.cypressSpray,
    shade(0xd7edb9,.83+.26*t+.19*tone),{
     nrm:[normal(.6,.27),normal(-.6,.27),normal(-.65,.84),normal(.65,.84)],
     ao:[.58,.58,1,1],wind:[.063,.063,.18,.18]})
  }
  B.kind='opaque';
  C.cyl('wood',x,y-.3,z,.35,3,6)
 };
 const shrub=(x,z,s,lay=L.shrubLeaf,c=0xdce8b8)=>{const y=H(x,z);if(s>.75&&hash(x*7|0,z*7|0)<.2)return P('searsia_lucida',x,y-.05,z,hash(z*3|0,x*3|0)*6.28,s*.62,{range:130});B.kind='cutout';crown(x,y+s*.42,z,s*.85,s*.5,34,s*.48,lay,c,.25);B.kind='opaque'};
 const tuft=(x,z,h,c)=>{const y=H(x,z),q=hash(x*11|0,z*11|0);B.kind='cutout';for(let k=0;k<2;k++){const a=R()*3.14,w=(.55+R()*.35)*Math.min(1,.5+h*.6),cx=Math.cos(a)*w,cz=Math.sin(a)*w,U=[0,1,0];B.card([x-cx,y-.06,z-cz],[x+cx,y-.06,z+cz],[x+cx,y+h,z+cz],[x-cx,y+h,z-cz],q<.1&&h>.4?L.weeds:q>.97?L.flowers:L.blades,c,{nrm:[U,U,U,U],wind:[0,0,.6,.6]})}B.kind='opaque';
  for(let k=0;k<2;k++){const a=R()*6.283,d=.15+R()*.4,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;P('grass_medium_02',px,H(px,pz)-.02,pz,a*3,(1.1+R()*.6)*Math.min(1.7,.7+h),{piece:'02_'+'cde'[R()*3|0],range:38,shadow:false})}};
 const rock=(x,y,z,r)=>{const h=hash(x*13|0,z*13|0),k=['08','09','12','13','10','11','07'][h*7|0];P('rock_moss_set_02',x,y-r*.35,z,h*40,r*1.05,{piece:'rock'+k,range:200,sy:1.25})};
 return{plane,fig,cypress,shrub,tuft,rock,P}}
export function nature(G,B,C,mats,scene){const H=G.ground,R=rng(5),{plane,fig,cypress,shrub,tuft,rock,P}=plants(G,B,C,R),HIDES=MAP.hides,PL=MAP.plants,[X0,X1,Z0,Z1]=MAP.scatter;G.hides.push(...HIDES);
 for(const[x,z,w,d]of HIDES){const n=Math.round(w*d*1.15);for(let i=0;i<n;i++){const px=x+(R()-.5)*w,pz=z+(R()-.5)*d;if(G.bldAt(px,pz)||G.streamDist(px,pz)<2.2)continue;tuft(px,pz,1.05+R()*.5,shade(0xe8e0a8,.75+R()*.35))}for(let i=0;i<w*d/9;i++){const px=x+(R()-.5)*w*.8,pz=z+(R()-.5)*d*.8;if(!G.bldAt(px,pz))shrub(px,pz,.8+R()*.4)}}
 const clear=(x,z,m)=>{if(G.bldAt(x,z)||G.roadDist(x,z)<m||G.streamDist(x,z)<3.6)return false;for(const[a,b]of[[m,0],[-m,0],[0,m],[0,-m]])if(G.bldAt(x+a,z+b))return false;return!(G.noTree||[]).some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2])};
 // fixed positions: trunks have colliders. The first seven street trees are full scans.
 PL.p.forEach(([x,z,h],i)=>{if(G.bldAt(x,z))return;if(i<7){P('jacaranda_tree',x,H(x,z)-.05,z,i*1.7,h/19,{range:400});C.cyl('wood',x,H(x,z)-.3,z,.3,3,6)}else plane(x,z,h,shade(0xe6eecc,.85+hash(i,3)*.25))});
 for(const[x,z,h]of PL.f)fig(x,z,h);for(const[x,z,h]of PL.c)cypress(x,z,h);
 let s=0;for(let i=0;i<5200&&s<620;i++){const x=lerp(X0,X1,R()),z=lerp(Z0,Z1,R());if(!clear(x,z,.7))continue;const dn=vnoise(x*.09,z*.09,3);if(dn<.42)continue;if(R()<.35)shrub(x,z,.4+R()*.6);else{tuft(x,z,.35+R()*.5,shade(0xe0d898,.75+R()*.4));tuft(x+R(),z+R(),.3+R()*.4,shade(0xe0d898,.75+R()*.4))}s++}
 // boulders
 cliffs(G,B);
 for(const p of G.stream){if(!p.gorge)continue;for(const sd of[-1,1]){const q=hash(p.x*9|0,p.z*7|0,sd+3);if(q<.24){const d=1.9+q*4,x=p.x-p.tz*d*sd,z=p.z+p.tx*d*sd;if(G.bridges.some(b=>Math.hypot(b.x-x,b.z-z)<2.6)||G.roadDist(x,z)<.1)continue;rock(x,H(x,z)+.1,z,.28+q*2.1)}if(q>.72){const d=7.2+q*1.6,x=p.x-p.tz*d*sd,z=p.z+p.tx*d*sd;if(q<.86||G.roadDist(x,z)<1.6||G.bldAt(x,z))continue;fig(x+.4,z,2.4)}}}
 // waterfall: lip at the bend, plunge pool below
 if(G.stream.length){const i=G.stream.findIndex(p=>p.y<15&&p.x>-156),a=G.stream[i-2],b=G.stream[Math.min(i+2,G.stream.length-1)],top=a.y+.15,bot=b.y+.1,cx=a.x,cz=a.z,tx=b.tx,tz=b.tz,p=[],u=[],I=[],n=9,m=7;G.falls={x:b.x,z:b.z,top,bot};for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){const t=j/n,w=(k/m-.5)*(1.8+t*1.8),o=Math.sqrt(t)*2.1+.2*Math.sin(k*2.1+j);p.push(cx+tx*o-tz*w,top-(top-bot)*Math.pow(t,1.35),cz+tz*o+tx*w);u.push(k*.35,t*8)}for(let j=0;j<n;j++)for(let k=0;k<m;k++){const q=j*(m+1)+k;I.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();const w=new THREE.Mesh(g,mats.water({alpha:1,fall:true,amp:1.2,side:THREE.DoubleSide}));w.name='w:falls';scene.add(w);
  for(let k=0;k<16;k++){const an=k/16*6.283,r=3.4+hash(k,4)*1.4;const x=b.x+Math.cos(an)*r,z=b.z+Math.sin(an)*r;if(G.streamDist(x,z)>1.4)rock(x,H(x,z)+.1,z,.6+hash(k,5)*1)}}
 // vines and creepers on house walls
 B.kind='cutout';for(const f of G.faces||[]){const q=hash(f.b.id,f.len*10|0,17);if(q>.24||f.len<3||f.rd>18||f.want)continue;const w=Math.min(f.len-.2,2.2+q*8),u0=hash(f.b.id,3)*(f.len-w),h=(f.eave-f.base)*(.5+q*2),g=H(...f.at(u0+w/2,.3));if(f.door?.(u0+w/2,w/2))continue;for(let k=0;k<2;k++)B.card(f.F(u0+k*.5,g-.1,.09+k*.1),f.F(u0+w-k*.4,g-.1,.09+k*.1),f.F(u0+w-k*.3,Math.min(f.eave-.2,g+h-k*.7),.12+k*.14),f.F(u0+k*.2,Math.min(f.eave-.2,g+h-k*.7),.12+k*.14),q<.12?L.grape:L.ivy,shade(0xe6f0c4,.8+k*.2),{uv:[0,0,w/2.6,0,w/2.6,h/2.6,0,h/2.6],wind:[0,0,.12,.12]})}
 B.kind='opaque'}

// Gorge walls: bedded, displaced rock faces in front of the smooth heightfield, so the canyon reads as cut stone.
function cliffs(G,B){const S=G.stream.filter(p=>p.gorge),R=18;for(const sd of[-1,1]){const runs=[[]];for(let k=0;k<S.length;k++){const p=S[k],ox=-p.tz*sd,oz=p.tx*sd,h=d=>G.heightAt(p.x+ox*d,p.z+oz*d),rd=d=>G.roadDist(p.x+ox*d,p.z+oz*d);let d0=0,rim=0;for(let d=2.6;d<16;d+=.5){if(!d0&&h(d+1)-h(d)>1.1&&rd(d)>.3)d0=d;if(d0&&(h(d+1)-h(d)<.5||rd(d+1)<.3)&&d>d0+1){rim=d;break}}
  const cur=runs[runs.length-1];if(!d0||!rim||h(rim)-h(d0)<2.6){if(cur.length)runs.push([]);continue}
  const y0=h(d0)-.4,y1=h(rim)+.12,col=[];let d=d0;for(let r=0;r<=R;r++){const y=lerp(y0,y1,r/R);while(d<rim&&h(d)<y)d+=.08;const bx=p.x+ox*d,bz=p.z+oz*d,t=y+bx*.08+vnoise(bx*.2,bz*.2,4)*1.6,bed=Math.pow(Math.abs(((t/1.7)%1+1)%1*2-1),.6),n=vnoise(bx*.33+3,bz*.33+y*.12,21)*1.3+vnoise((bx-bz)*.9,y*1.3,22)*.45+bed*.4;const o=r===R?-.35:.05+n*.62*Math.min(1,r/3+.25);col.push([bx-ox*o,y,bz-oz*o])}
  const last=cur[cur.length-1];if(last&&Math.hypot(col[0][0]-last[0][0],col[0][2]-last[0][2])>5)runs.push([col]);else cur.push(col)}
 for(const q of runs){if(q.length<2)continue;const N=q.map((c,k)=>c.map((v,r)=>{const a=q[Math.max(0,k-1)][r],b=q[Math.min(q.length-1,k+1)][r],e=c[Math.max(0,r-1)],f=c[Math.min(R,r+1)],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[f[0]-e[0],f[1]-e[1],f[2]-e[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=(Math.hypot(...n)||1)*(sd>0?-1:1);return n.map(z=>z/l)}));
  const ao=(k,r)=>(.62+.38*r/R)*(.86+.2*vnoise(q[k][r][0]*.5,q[k][r][1]*.9,8)),uv=v=>[(v[0]+v[2])/5,v[1]/5];for(let k=1;k<q.length;k++)for(let r=0;r<R;r++){const I=sd>0?[[k,r],[k-1,r],[k-1,r+1],[k,r+1]]:[[k-1,r],[k,r],[k,r+1],[k-1,r+1]],P=I.map(([a,b])=>q[a][b]);B.quad(...P,L.rock,0xe8dccc,{ao:I.map(([a,b])=>ao(a,b)),nrm:I.map(([a,b])=>N[a][b]),uv:P.flatMap(uv)})}}}}
