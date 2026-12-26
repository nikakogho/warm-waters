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
 // the occupiers' boards at their posts: [x,z,facing,cell,width]
 const board=(x,z,ry,cell,w=1.1,y0=1.15)=>{const y=H(x,z),c=Math.cos(ry),s=Math.sin(ry);for(const u of[-w*.42,w*.42])B.box(x+c*u,y-.1,z-s*u,.07,y0+w+.1,.07,L.metal,0x7a7e74);sign(B,(u,v,d)=>[x+c*u+s*d,v,z-s*u+c*d],0,y+y0,w,w,cell,.07,{board:false});B.quad(...[[w/2,0],[-w/2,0],[-w/2,w],[w/2,w]].map(([u,v])=>[x+c*u-s*.045,y+y0+v,z-s*u-c*.045]),L.metal,0x6a6e66)};
 for(const q of[[-12.4,-45.2,PI,SIGN.ruStop],[-22.2,-40.2,PI,SIGN.ruPost],[-22.6,-34.5,PI,SIGN.ruTiflis,1.7],[-12.9,-57.4,PI,SIGN.ruKpp],[35.8,-9.2,PI/2+.5,SIGN.ruStop],[41.4,-1.6,PI/2+.5,SIGN.ruKpp],[4.1,56.2,.35,SIGN.ruStop],[-7.6,50.6,.2,SIGN.ruZone],[-13.4,5.4,PI/2,SIGN.ruHQ,1.4],[-13.2,2,PI/2,SIGN.ruTowels],[-44.6,-2.6,0,SIGN.ruStreet],[-46.6,43.4,0,SIGN.ruZone],[-89.6,117.2,1.2,SIGN.ruMines]])if(!G.bldAt(q[0],q[1])&&G.streamDist(q[0],q[1])>1.6)board(...q);
 const cells=[SIGN.cafe,SIGN.wine,SIGN.bread,SIGN.street],post=[SIGN.ruCurfew,SIGN.geOccupier,SIGN.ruGranit,SIGN.curfew,SIGN.ruHelp,SIGN.resist,SIGN.ruTowels,SIGN.geHome,SIGN.ruClosed,SIGN.ruFlag];let s=0,p=0;for(const f of G.faces||[]){if(f.rd>5||f.len<4||f.b.c[0]<-95)continue;const h=hash(f.b.id,f.len*7|0,5),near=Math.hypot(f.b.c[0]+14,f.b.c[1]-10)<75;const u=f.len*(.2+h*.6),spot=(w,y,hh,step=.2)=>{for(let k=0;k<f.len/step;k++)for(const s of[1,-1]){const v=u+s*k*step,g=H(...f.at(v,.8));if(f.clear(v-w/2,v+w/2,g+y,g+y+hh))return[v,g]}return null};if(near&&h<.34&&s<16){const q=spot(1.05,2.55,1.05);if(q)sign(B,f.F,q[0],q[1]+2.55,1.05,1.05,cells[s++%4],.12);continue}if(near&&h>.55&&p<26){let n=1+(h*30|0)%3,q=null;for(;n&&!(q=spot(n*.62,1.1,.95));)n--;for(let k=0;k<n;k++)sign(B,f.F,q[0]+(k-(n-1)/2)*.62,q[1]+1.25+hash(k,p)*.12,.56,.56,post[(p*3+k)%10],.03,{board:false});p++}}
 // laundry on balconies and across lanes
 const CL=[0xe8e4dc,0xb84a3a,0x4a6a94,0xe0c070,0x7a9a80,0xd8a0a0,0xf0ece4],cloth=(a,b,n,k)=>{const q=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-.7*t*(1-t),lerp(a[2],b[2],t)];B.kind='cutout';for(let i=0;i<n;i++){const A=q((i+.12)/n),D=q((i+.82)/n),h=.5+hash(i,k)*.55,c=CL[hash(i,k,3)*CL.length|0];B.quad([A[0],A[1]-h,A[2]],[D[0],D[1]-h,D[2]],D,A,L.cloth,shade(c,.9),{wind:[.55,.55,0,0]})}B.kind='opaque';for(let i=0;i<6;i++)B.beam(q(i/6),q((i+1)/6),.015,.015,L.cloth,0x6a6256)};
 (G.balconies||[]).forEach((b,i)=>{if(i%3||b.len<4||b.len>13)return;const a=b.at(.5,1.42),c=b.at(b.len-.5,1.42);cloth([a[0],b.y+1.75,a[1]],[c[0],b.y+1.75,c[1]],Math.max(3,Math.round(b.len)),i)});
 for(const[x0,z0,x1,z1,h]of[[-24.4,64,-15.6,66,5],[-38.6,86,-31,88,4.6],[-57,70.4,-49,66,6.4],[-45.4,34,-36,33,6.6],[-23.4,52,-11,54.4,5.2],[-24.6,90,-15.2,92,4.5]]){const m=H((x0+x1)/2,(z0+z1)/2);cloth([x0,Math.max(H(x0,z0),m)+h,z0],[x1,Math.max(H(x1,z1),m)+h,z1],7,x0|0)}
 // timber poles and sagging cables
 const poles=[[-20.9,-62],[-20.9,-36],[-20.4,-9.6],[-19.4,16.2],[-13.9,45.4]].filter(p=>!G.bldAt(...p));poles.forEach(([x,z],i)=>{const y=H(x,z);B.lathe(x,y-.2,z,[[.13,0],[.09,7]],7,L.planks,0x9a8468);B.box(x,y+6.2,z,1.3,.09,.09,L.planks,0x8a745a,{skip:''});C.cyl('wood',x,y,z,.14,6,5);if(i){const[a,b]=poles[i-1],q=H(a,b);for(const o of[-.55,.55]){const P=t=>[lerp(a,x,t)+o,lerp(q,y,t)+6.35-3.2*t*(1-t),lerp(b,z,t)];for(let k=0;k<7;k++)B.beam(P(k/7),P((k+1)/7),.025,.025,L.metal,0x242220)}}});
 // pots and benches
 const P=(...a)=>G.scan.put(...a),pot=(x,z)=>{const y=H(x,z),h=hash(x*9|0,z*9|0);if(h<.3)return P('potted_plant_02',x,y,z,h*20,.95,{range:38});if(h<.45)return P('potted_plant_01',x,y,z,h*20,.8,{range:38});P('potted_plant_02',x,y,z,h*20,.7)};
 for(const f of G.faces||[]){if(f.rd>3||f.len<3)continue;const h=hash(f.b.id,9,f.len*3|0),u=.5+h*3;if(h<.45&&u<f.len-.4&&!f.door?.(u,.35)){const q=f.at(u,.38);if(!G.bldAt(...q))pot(...q)}}
 const bench=(x,z,ry)=>{const y=H(x,z);P('painted_wooden_bench',x,y,z,ry,1.45);C.box('wood',x,y,z,1.7,.55,.6,ry)};
 clutter(G,C,K,P);
 for(const[x,z,r]of[[5,-52,.3],[13,-59.8,3.4],[20.6,-51,1.2],[1.7,-9.2,1.6],[-128,25.4,1.6],[-126.4,31,-1.2]])if(!G.bldAt(x,z))bench(x,z,r);
 {const x=14.4,z=-54.6,y=H(x,z);B.lathe(x,y-.2,z,[[1.7,0],[1.7,.65],[1.45,.65],[1.45,.35],[0,.35]],16,L.ashlar,0xf0e4cc,{smooth:false});B.lathe(x,y,z,[[.3,0],[.2,.8],[.7,1],[.72,1.1],[0,1.05]],12,L.ashlar,0xf0e4cc);C.cyl('stone',x,y-.2,z,1.7,.8,10)}}

// everyday things against house walls, and a few covered cars; deterministic, never in front of doors on the tight lanes
function clutter(G,C,K,P){const H=G.ground,M=[[-118.7,21.2],[-9.5,14],[-12.2,-13],[-19.6,-24],[-15.3,46],[-18.6,-1.5],[-8.2,41.5],[-49.3,63.5],[-18.4,14.6],[5.8,60.5],[-45.6,32],[1,-24.8],[-11,-26],[-9.8,33],[24,-9.4],[-19.2,-51],[-8,57],[-16.9,6.4],[-44.8,44.4],[12.6,99.2],[-16.5,31.5],[-16.5,35.5],[.5,-31.5]];
 const free=(x,z,r)=>!G.bldAt(x,z)&&G.streamDist(x,z)>2.6&&!M.some(m=>Math.hypot(m[0]-x,m[1]-z)<r);let cars=0;
 for(const f of G.faces||[]){if(f.len<2.4||f.rd>9)continue;const a=f.F(0,0,0),b=f.F(0,0,1),nx=b[0]-a[0],nz=b[2]-a[2],ry=Math.atan2(nx,nz),q=hash(f.b.id,f.len*13|0,41),at=(u,d,fn,r=1.2)=>{if(f.door?.(u,.75))return;const p=f.at(u,d);if(free(p[0],p[1],r))fn(p[0],H(p[0],p[1]),p[1])};
  if(f.len>6&&f.rd<4&&cars<7&&q>.86){const u=f.len*.5,p=f.at(u,1.35);let ok=free(...p,5);for(const du of[-2.4,0,2.4])for(const d of[1.4,2.6,5,6.2])ok&&=!G.bldAt(...f.at(u+du,d));const h=[-2,2].map(d=>H(...f.at(u+d,1.35)));if(ok&&Math.abs(h[0]-h[1])<.5){P('covered_car',p[0],Math.min(...h)-.02,p[1],ry+Math.PI/2,1,{range:220,rx:0});C.box('metal',p[0],Math.min(...h),p[1],1.75,1.3,4.2,ry+Math.PI/2);K.cover2(p[0],p[1],4,ry,1.6);cars++;continue}}
  if(q<.16)at(.6+q*4,.42,(x,y,z)=>{P('trashbag',x,y,z,q*40,1);P('trashbag',x+nz*.5,H(x+nz*.5,z-nx*.5),z-nx*.5,q*90,.85)});
  else if(q<.28)at(f.len-.7,.45,(x,y,z)=>{P('metal_trash_can',x,y,z,ry,1,{piece:q<.22?'rust':'left'});C.cyl('metal',x,y,z,.33,.9,6)});
  else if(q<.38)at(.6,.3,(x,y,z)=>{P('utility_box_01',x,y,z,ry,1);C.box('metal',x,y,z,.52,1.1,.43,ry)});
  else if(q<.48)at(f.len*.7,.45,(x,y,z)=>{P(q<.43?'painted_wooden_chair_01':'plastic_monobloc_chair_01',x,y,z,ry+(q*50%1-.5),1);P('wicker_basket_01',x+nz*.6,H(x+nz*.6,z-nx*.6),z-nx*.6,q*70,1.2)});
  else if(q<.58)at(f.len*.4,.42,(x,y,z)=>{P('wine_barrel_01',x,y,z,q*60,1);C.cyl('wood',x,y,z,.37,.87,7);P('wooden_bucket_01',x+nz*.65,H(x+nz*.65,z-nx*.65),z-nx*.65,q*30,.7)});
  else if(q<.66)at(f.len*.6,.4,(x,y,z)=>{P('wooden_crate_01',x,y,z,ry,1.1);P('watering_can_metal_01',x+nz*.7,H(x+nz*.7,z-nx*.7),z-nx*.7,q*50,1)});
  if(f.eave-f.base>5&&hash(f.b.id,f.len*7|0,77)<.3){const u=f.len*(.25+q*.5),g=H(...f.at(u,.4)),yy=g+3.0+q*.5,p=f.F(u,yy,.24);if(f.clear(u-.5,u+.5,yy-.1,yy+.75))P('exterior_aircon_unit',p[0],p[1],p[2],ry,.95,{piece:q>.5?'rusted':'unit$',range:80})}}}

function watchTower(G,B,C,K){const{x,z,h,y}=G.TOWER,g=G.heightAt(x,z),W=L.woodTrim,c=0x8a7456;for(const a of[-1.25,1.25])for(const b of[-1.25,1.25])B.box(x+a,g-.4,z+b,.16,h+2.6,.16,W,c);for(const s of[-1.25,1.25]){B.beam([x-1.25,g+.3,z+s],[x+1.25,y-.3,z+s],.08,.08,W,c);B.beam([x+s,g+.3,z+1.25],[x+s,y-.3,z-1.25],.08,.08,W,c)}
 B.box(x,y-.14,z,2.8,.14,2.8,L.planks,0xc0a27c,{skip:''});C.box('wood',x,y-.14,z,2.8,.14,2.8);
 const rail=(x0,z0,x1,z1)=>{const cx=(x0+x1)/2,cz=(z0+z1)/2,l=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(-(z1-z0),x1-x0);B.box(cx,y,cz,l,1,.07,L.planks,0x9a8a64,{ry});C.box('wood',cx,y,cz,l,1,.08,ry)};rail(x-1.35,z+1.35,x+1.35,z+1.35);rail(x+1.35,z-1.35,x+1.35,z+1.35);rail(x-1.35,z-1.35,x-1.35,z+1.35);rail(x+.68,z-1.35,x+1.35,z-1.35);rail(x-1.35,z-1.35,x-.68,z-1.35);
 for(const s of[1,-1]){const q=s>0?[[x-1.7,y+2.15,z+1.7],[x+1.7,y+2.15,z+1.7],[x+1.7,y+2.75,z],[x-1.7,y+2.75,z]]:[[x+1.7,y+2.15,z-1.7],[x-1.7,y+2.15,z-1.7],[x-1.7,y+2.75,z],[x+1.7,y+2.75,z]];B.quad(...q,L.tin,0xb0785c);B.quad(...[...q].reverse(),L.planks,0x6a5a44)}
 flight(B,C,[x,G.heightAt(x,z-8)+.03,z-8],[x,y,z-1.3],1.34,L.woodTrim,c,{rail:'both',solid:false,surface:'wood',treadLay:L.planks});K.bags(x+2.3,z+2.6,2.2,.1)}
