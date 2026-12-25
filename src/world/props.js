// Street furniture, laundry, signs and the garrison's layout around the bath square.
import {L,SIGN} from './textures.js';
import {shade} from './batch.js';
import {hash,lerp} from './geo.js';
import {flight,sign} from './arch.js';
import {kit} from './kit.js';
export function dressing(G,B,C){G.noTree=G.noTree||[];const K=kit(G,B,C),H=G.ground,PI=Math.PI;
 for(const[x,z,r]of[[-9.7,-24,PI],[-9.9,-6,PI],[-9.4,9,PI],[-8.3,25,PI],[-7.1,40.4,PI],[-20.8,-31,0],[-21,-52,0],[-20.5,-70,0],[3.2,-15.2,0],[21.6,-14.6,1.6],[40,-9.8,1.2],[58,2,1.2],[-46.6,-2,0],[-46.9,22,0],[-54.2,56.6,0],[-66.5,86,0],[-79.5,104,0],[-105,117.4,1.6],[2.6,49.2,1.6],[16.6,87.6,PI],[18.3,107,PI],[-107,40.6,0],[-134,54,0],[-138,72,0],[6,-37.6,0],[15.7,-57.6,0]]){if(G.bldAt(x,z)||G.streamDist(x,z)<2.5)continue;K.lamp(x,z,r,hash(x|0,z|0)>.25)}
 // north checkpoint
 K.hesco(-20.6,-43.6,1,0);K.hesco(-14.6,-43.6,2,0);K.jersey(-19.4,-49.2,.12);K.jersey(-15.2,-53,.1);K.boom(-20.4,-41.6,0,4.6);K.bags(-14.7,-39.4,2.6,.2);K.wire(-13,-43.4,-9.9,-42.6);K.truck(-13.9,-61.5,.05);K.flood(-21,-39.2,2.4);K.crate(-21.4,-37.2,.2);
 // square
 K.bags(-12.2,-10.6,3.4,0);K.bags(-14.9,-13,2.6,PI/2);K.bags(-19.2,-4.4,2.8,.1);K.apc(-10.9,4.6,.08);K.canopy(-16.4,6.4,2.8,4.4);K.table(-17,7.9,PI/2);K.crate(-17.9,4.8,.1);K.crate(-18.2,3.6,.5,.8);K.generator(-9.9,17.6,1.45);K.barrel(-9.7,19.5);K.barrel(-9.3,20.3,0x7a6a4a);K.flood(-9.6,12.6,-2.2);K.hesco(-15.7,18.6,2,.05);K.jersey(-10.9,26.4,.1);K.bags(-14.3,27.6,2.6,1.4);K.crate(-9.1,37.3,1.5);K.crate(-9.3,38.6,1.7,.8);K.bags(-12.9,41.2,3,.15);
 // north park
 K.crate(6.2,-28,.3);K.bags(1.6,-26.6,2.2,.1);K.jersey(-2.6,-47,.4);
 // east checkpoint
 K.hesco(34.5,-13.4,2,-.5);K.hesco(31.7,-7.2,1,-.5);K.bags(38.6,-6.4,2.8,-.6);K.jersey(47,-5.6,-.6);K.jersey(54,3.4,-.6);K.boom(32.2,-8,1.1,4.4);K.flood(28.4,-9.6,.8);K.wire(56,5.6,59.4,1);K.crate(42,-3.4,.7);
 // south bridge and Chreli path
 K.bags(1.6,54.6,2.8,.35);K.bags(-8.6,48.4,2.2,1.4);K.crate(8.8,58.2,.4);K.jersey(-.7,69.5,1.3);K.bags(13.6,89.4,2.4,.2);K.crate(14.6,97.6,1.4);K.bags(11.8,113.4,2.6,-.8);
 // Botanikuri street
 K.jersey(-41,18.6,.1);K.bags(-45.2,-3.5,2.6,.05);K.jersey(-46,46,.2);K.bags(-55.2,68,2.4,.3);K.crate(-57.6,75,.4);K.wire(-91,118.4,-90,121.6);K.bags(-76.4,107.6,2.4,.7);
 // gorge
 K.crate(-92.5,146.3,.2,.8);K.bags(-62.5,148.8,2,.2);K.crate(-31,141.4,.6,.8);
 watchTower(G,B,C,K);
 const cells=[SIGN.cafe,SIGN.wine,SIGN.bread,SIGN.street],post=[SIGN.curfew,SIGN.curfew,SIGN.granit,SIGN.resist];let s=0,p=0;for(const f of G.faces||[]){if(f.rd>5||f.len<4||f.b.c[0]<-95)continue;const h=hash(f.b.id,f.len*7|0,5),near=Math.hypot(f.b.c[0]+14,f.b.c[1]-10)<75;const u=f.len*(.2+h*.6),g=H(...f.at(u,.8));if(near&&h<.34&&s<16){sign(B,f.F,u,g+2.55,1.05,1.05,cells[s++%4],.12);continue}if(near&&h>.55&&p<26){const n=1+(h*30|0)%3;for(let k=0;k<n;k++)sign(B,f.F,Math.min(f.len-.5,u+k*.62),g+1.25+hash(k,p)*.12,.56,.56,post[(p+k)%4],.03,{board:false});p++}}
 // laundry on balconies and across lanes
 const CL=[0xe8e4dc,0xb84a3a,0x4a6a94,0xe0c070,0x7a9a80,0xd8a0a0,0xf0ece4],cloth=(a,b,n,k)=>{const q=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-.7*t*(1-t),lerp(a[2],b[2],t)];B.kind='cutout';for(let i=0;i<n;i++){const A=q((i+.12)/n),D=q((i+.82)/n),h=.5+hash(i,k)*.55,c=CL[hash(i,k,3)*CL.length|0];B.quad([A[0],A[1]-h,A[2]],[D[0],D[1]-h,D[2]],D,A,L.cloth,shade(c,.9),{wind:[.55,.55,0,0]})}B.kind='opaque';for(let i=0;i<6;i++)B.beam(q(i/6),q((i+1)/6),.015,.015,L.cloth,0x6a6256)};
 (G.balconies||[]).forEach((b,i)=>{if(i%3||b.len<4||b.len>13)return;const a=b.at(.5,1.42),c=b.at(b.len-.5,1.42);cloth([a[0],b.y+1.75,a[1]],[c[0],b.y+1.75,c[1]],Math.max(3,Math.round(b.len)),i)});
 for(const[x0,z0,x1,z1,h]of[[-24.4,64,-15.6,66,5],[-38.6,86,-31,88,4.6],[-57,70.4,-49,66,6.4],[-45.4,34,-36,33,6.6],[-23.4,52,-11,54.4,5.2],[-24.6,90,-15.2,92,4.5]]){const m=H((x0+x1)/2,(z0+z1)/2);cloth([x0,Math.max(H(x0,z0),m)+h,z0],[x1,Math.max(H(x1,z1),m)+h,z1],7,x0|0)}
 // timber poles and sagging cables
 const poles=[[-20.9,-62],[-20.9,-36],[-20.4,-9.6],[-19.4,16.2],[-13.9,45.4]].filter(p=>!G.bldAt(...p));poles.forEach(([x,z],i)=>{const y=H(x,z);B.lathe(x,y-.2,z,[[.13,0],[.09,7]],7,L.planks,0x9a8468);B.box(x,y+6.2,z,1.3,.09,.09,L.planks,0x8a745a,{skip:''});C.cyl('wood',x,y,z,.14,6,5);if(i){const[a,b]=poles[i-1],q=H(a,b);for(const o of[-.55,.55]){const P=t=>[lerp(a,x,t)+o,lerp(q,y,t)+6.35-3.2*t*(1-t),lerp(b,z,t)];for(let k=0;k<7;k++)B.beam(P(k/7),P((k+1)/7),.025,.025,L.metal,0x242220)}}});
 // pots and benches
 const pot=(x,z)=>{const y=H(x,z),U=[0,1,0];B.lathe(x,y,z,[[.16,0],[.24,.36],[.26,.4],[.2,.38]],8,L.terracotta,0xffffff);B.kind='cutout';for(let k=0;k<3;k++){const a=k*1.05,c=Math.cos(a)*.38,s=Math.sin(a)*.38;B.card([x-c,y+.32,z-s],[x+c,y+.32,z+s],[x+c,y+1,z+s],[x-c,y+1,z-s],L.leaves,0xe8f4c0,{nrm:[U,U,U,U],wind:.1})}B.kind='opaque'};
 for(const f of G.faces||[]){if(f.rd>3||f.len<3)continue;const h=hash(f.b.id,9,f.len*3|0),u=.5+h*3;if(h<.45&&u<f.len-.4){const q=f.at(u,.38);if(!G.bldAt(...q))pot(...q)}}
 const bench=(x,z,ry)=>{const y=H(x,z);B.at(x,y,z,ry,B=>{for(const u of[-.75,.75])B.box(u,0,0,.08,.42,.42,L.metal,0x3a4440);for(let i=0;i<3;i++)B.box(0,.42,-.15+i*.15,1.8,.05,.12,L.planks,0xa87c54,{skip:''});for(let i=0;i<2;i++)B.box(0,.6+i*.16,-.24,1.8,.12,.04,L.planks,0xa87c54,{skip:''})});C.box('wood',x,y,z,1.8,.46,.45,ry)};
 for(const[x,z,r]of[[5,-52,.3],[13,-59.8,3.4],[20.6,-51,1.2],[1.7,-9.2,1.6],[-128,25.4,1.6],[-126.4,31,-1.2]])if(!G.bldAt(x,z))bench(x,z,r);
 {const x=14.4,z=-54.6,y=H(x,z);B.lathe(x,y-.2,z,[[1.7,0],[1.7,.65],[1.45,.65],[1.45,.35],[0,.35]],16,L.ashlar,0xf0e4cc,{smooth:false});B.lathe(x,y,z,[[.3,0],[.2,.8],[.7,1],[.72,1.1],[0,1.05]],12,L.ashlar,0xf0e4cc);C.cyl('stone',x,y-.2,z,1.7,.8,10)}}

function watchTower(G,B,C,K){const{x,z,h,y}=G.TOWER,g=G.heightAt(x,z),W=L.woodTrim,c=0x8a7456;for(const a of[-1.25,1.25])for(const b of[-1.25,1.25])B.box(x+a,g-.4,z+b,.16,h+2.6,.16,W,c);for(const s of[-1.25,1.25]){B.beam([x-1.25,g+.3,z+s],[x+1.25,y-.3,z+s],.08,.08,W,c);B.beam([x+s,g+.3,z+1.25],[x+s,y-.3,z-1.25],.08,.08,W,c)}
 B.box(x,y-.14,z,2.8,.14,2.8,L.planks,0xc0a27c,{skip:''});C.box('wood',x,y-.14,z,2.8,.14,2.8);
 const rail=(x0,z0,x1,z1)=>{const cx=(x0+x1)/2,cz=(z0+z1)/2,l=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(-(z1-z0),x1-x0);B.box(cx,y,cz,l,1,.07,L.planks,0x9a8a64,{ry});C.box('wood',cx,y,cz,l,1,.08,ry)};rail(x-1.35,z+1.35,x+1.35,z+1.35);rail(x+1.35,z-1.35,x+1.35,z+1.35);rail(x-1.35,z-1.35,x-1.35,z+1.35);rail(x+.68,z-1.35,x+1.35,z-1.35);rail(x-1.35,z-1.35,x-.68,z-1.35);
 for(const s of[1,-1]){const q=s>0?[[x-1.7,y+2.15,z+1.7],[x+1.7,y+2.15,z+1.7],[x+1.7,y+2.75,z],[x-1.7,y+2.75,z]]:[[x+1.7,y+2.15,z-1.7],[x-1.7,y+2.15,z-1.7],[x-1.7,y+2.75,z],[x+1.7,y+2.75,z]];B.quad(...q,L.tin,0xb0785c);B.quad(...[...q].reverse(),L.planks,0x6a5a44)}
 flight(B,C,[x,G.heightAt(x,z-8)+.03,z-8],[x,y,z-1.3],1.34,L.woodTrim,c,{rail:'both',solid:false,surface:'wood',treadLay:L.planks});K.bags(x+2.3,z+2.6,2.2,.1)}
