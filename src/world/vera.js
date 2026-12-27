// Vera Park (maps/vera.js): what the survey does not have. Trees and lamps along the real paths, the Chess Palace, playground, fountain, fences; the closed bar, the guard hut and the hatch
// behind the bar (invented); and the shelter under it all (shelter.js), with the light, markers and maps that belong to each of the two levels.
import * as THREE from 'three';
import {L} from './textures.js';import {shade} from './batch.js';import {MAP} from './maps/index.js';import {hash,vnoise,inside,polyDist,segDist} from './geo.js';import {face} from './arch.js';import {plants} from './nature.js';import {GRASS} from './bunker.js';import {planSheet} from './bunkerplan.js';import {shelter} from './shelter.js';import {uniforms as GI} from '../cine/gi.js';import {town} from '../ui/map.js';
const PI=Math.PI,Y=GRASS,CHESS=3,BLUE=22,JOHN=26,[X0,X1,Z0,Z1]=MAP.bounds;
// the ground of the two churches is not part of the mission: an invisible line keeps the player off it
const KEEP=[[104,22],[93,22],[78,37],[62,50],[37,77],[20,96],[-2,116],[-20,134],[-28,139]];
const SWINGS=[-72,-72],FOUNT=[-71,103],HOLE=[0,4,17,21];
export function parts(){let S,ctx;
 return{custom:new Set([CHESS]),
  prepare(G,c){ctx=c;const{ix,mask}=G,fx=MAP.fx;
   for(let z=HOLE[2];z<=HOLE[3];z++)for(let x=HOLE[0];x<=HOLE[1];x++)mask[ix(x-fx.x0,z-fx.z0)]=32000; // no ground where the hatch box stands
   // ---- trees: groves by noise, never on a path, in a building or in the way of the cameras
   const sight=(x,z)=>x>-24&&x<27&&z>4&&z<33,holy=(x,z)=>x>30&&inside([...KEEP,[120,150],[120,22]],x,z),busy=(x,z,m)=>!!G.bldAt(x,z)||[[m,0],[-m,0],[0,m],[0,-m]].some(([a,b])=>G.bldAt(x+a,z+b))||G.roadDist(x,z)<1.7||Math.hypot(x-SWINGS[0],z-SWINGS[1])<13||Math.hypot(x-FOUNT[0],z-FOUNT[1])<11||x<-90&&x>-101&&z>-14&&z<7||x>66&&x<76&&z>-70&&z<-52||x>70&&z>-6&&z<18;
   const P=[],F=[],C=[],free=(x,z,r)=>![...P,...C].some(p=>Math.hypot(p[0]-x,p[1]-z)<r);
   for(const[x,z,h]of[[-26,2.5,11.5],[-48,-9,12],[8,-8,11],[-64,18,12.5],[-36,-24,12],[27,30,10.5],[-3,36,11]])P.push([x,z,h]); // the first seven are full scans
   for(const[x,z]of G.geo.trees)if(Math.abs(x)<110&&z<136&&free(x,z,3))P.push([x,z,9+hash(x|0,z|0)*3]);
   for(let i=0;i<2600&&P.length<118;i++){const x=X0+4+hash(i,71)*(X1-X0-8),z=Z0+4+hash(i,72)*(Z1-Z0-8);if(sight(x,z)||busy(x,z,3)||!free(x,z,5.4)||vnoise(x*.045,z*.045,7)<.40)continue;const cy=vnoise(x*.03+9,z*.03,8)>.63&&hash(i,73)<.7;(cy&&C.length<34?C:P).push([x,z,cy?9+hash(i,74)*5:8+hash(i,74)*5.5])}
   for(let i=0;i<300&&F.length<16;i++){const x=X0+6+hash(i,81)*(X1-X0-12),z=Z0+6+hash(i,82)*(Z1-Z0-12);if(sight(x,z)||busy(x,z,2.5)||!free(x,z,3))continue;F.push([x,z,2.4+hash(i,83)])}
   Object.assign(MAP.plants,{p:P,c:C,f:F});G.noTree=[[2,19,6],[SWINGS[0],SWINGS[1],12],[FOUNT[0],FOUNT[1],10],[-15,20.5,8],[-95.8,-.8,4.5]];void holy;
   // ---- lamps and benches beside the paths
   const lamps=[],benches=[];for(const r of G.roads){if(!/footway|pedestrian/.test(r.cls)||r.pts.length<14)continue;for(let k=6,n=0;k<r.pts.length-2;k+=11,n++){const a=r.pts[k-1],b=r.pts[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=n&1?1:-1,nx=-(b[1]-a[1])/l*s,nz=(b[0]-a[0])/l*s,x=r.pts[k][0]+nx*2.15,z=r.pts[k][1]+nz*2.15;if(x<X0+3||x>X1-3||z<Z0+3||z>Z1-3||G.roadDist(x,z)<.35||G.bldAt(x,z)||sight(x,z)||x>70&&z>-6&&z<18)continue;
     if(n%2===0){if(lamps.every(q=>Math.hypot(q[0]-x,q[1]-z)>13))lamps.push([x,z,Math.atan2(-nx,-nz)])}else if(benches.length<26&&benches.every(q=>Math.hypot(q[0]-x,q[1]-z)>12)&&free(x,z,1.6))benches.push([x,z,Math.atan2(-nx,-nz)])}}
   MAP.props.lamps=()=>lamps;MAP.props.benches=benches},
  build:[
   (G,B,C,mats,scene)=>{const g=G.heightAt,scan=G.scan;S=shelter(ctx,G,B,C,{scan,g});G.climbs.push(...S.data.climbs);
    const fill=(a,b,c,d)=>{const q=[[a,Y,d],[c,Y,d],[c,Y,b],[a,Y,b]];B.quad(...q,L.dirt,0xb8ac90,{nrm:q.map(()=>[0,1,0])});C.quad('dirt',...q)};fill(0,17,.7,21);fill(3.7,17,4,21);fill(.7,17,3.7,17.8);fill(.7,20.8,3.7,21);
    bar(G,B,C,S,scan);hatchYard(G,B,C,scan);poleOf(G,B,C);headwall(G,B,C);playground(G,B,C);fountain(G,B,C);lines(G,B,C);chess(G,B,C);domes(G,B);
    for(let i=0;i<KEEP.length-1;i++)C.walls('edge',[KEEP[i],KEEP[i+1]],-30,140)},
   (G,B,C,mats,scene)=>{for(const m of papers(G))scene.add(m)}],
  async wrap(world,o){await S.load();return surface(ctx,world,o,S)}}}

// ---- the closed bar in the middle of the park, with one soldier who likes the shade
function bar(G,B,C,S,scan){S.hut(Y,-20.8,16.2,-8.8,25.2,3.4,L.plaster,0xd8c8a4,[['w',2,3.4,0,2.2],['w',4.6,7.8,.9,2.3],['s',2,4,1,2.2],['s',7.5,9.5,1,2.2],['n',2,4,1,2.2]]);
 B.box(-22.4,Y+2.7,20.7,3,.07,8,L.cloth,0x8a4a3a,{skip:''});for(const z of[17,24.4]){B.box(-23.7,Y,z,.08,2.7,.08,L.metal,0x5a5a54,{skip:''});C.box('metal',-23.7,Y,z,.1,2.7,.1)}
 B.box(-15,Y,19.6,4.6,1.1,.6,L.planks,0x8a6a48,{skip:'b'});C.box('wood',-15,Y,19.6,4.6,1.1,.6);B.box(-15,Y+1.1,19.6,4.8,.05,.75,L.planks,0x6a4a30,{skip:''});B.box(-15,Y,16.7,4.6,2.1,.35,L.planks,0x74583c);C.box('wood',-15,Y,16.7,4.6,2.1,.35);for(let i=0;i<14;i++)B.cyl(-17+i*.31,Y+1.15+(i%3?0:.01),16.95,.035,.26,6,L.window,[0x4a6a40,0x7a4a28,0xa8a890][i%3]);
 // tables put together, chairs on top: closed since the brigade came
 for(const[x,z]of[[-18.2,22.4],[-12.4,22.8]]){scan.put('painted_wooden_table',x,Y,z,.2,.76);C.box('wood',x,Y,z,1.1,.75,.7);scan.put('plastic_monobloc_chair_01',x-.2,Y+1.55,z,1.2,.95,{rx:PI})}
 for(const[x,z,r]of[[-22.2,18.6,-1.4],[-21.9,23.2,-1.9]])scan.put('plastic_monobloc_chair_01',x,Y,z,r,1)}
function hatchYard(G,B,C,scan){for(const[x,z]of[[-1.9,15.2],[-.8,15.2]])scan.put('metal_trash_can',x,Y,z,x,1);C.box('metal',-1.35,Y,15.2,1.7,.9,.6);for(const x of[-1.5,-1.12]){C.cyl('metal',x,Y,21.6,.16,1.2,6);B.cyl(x,Y,21.6,.15,1.15,10,L.metal,0xa83a2a)}
 // low walls and hedges round the back yard and along the guards' path: what the player crawls behind
 const wall=(x,z,sx,h,sz,ry=0,lay=L.brick,c=0xd8c0a8)=>{const y=Math.min(G.heightAt(x-sx/2,z-sz/2),G.heightAt(x+sx/2,z+sz/2),G.heightAt(x,z))-.3,t=G.heightAt(x,z)+h-y;B.box(x,y,z,sx,t,sz,lay,c,{ry,ao:.7});B.box(x,y+t,z,sx+.08,.07,sz+.08,L.concrete,0xc8c0b0,{ry,skip:'b'});C.box('brick',x,y,z,sx,t+.05,sz,ry)};
 wall(-3.6,29,7,1.1,.35);wall(-10,31.5,.35,1.1,5);wall(13,28.6,6,1,.35,.3);wall(-37,1.4,10,1.2,.4,.06);wall(-58,14.5,.4,1.2,8);wall(-74,-1.5,8,1.2,.4,.1);wall(-105.4,2,.4,1.2,5);wall(16.6,20.4,.4,.9,5);
 const W=plants(G,B,C);for(const[x,z]of[[-.6,17],[-.7,18.6],[-.6,20.2],[1.6,23],[3.4,23.4],[-5.4,30],[-1.6,30.2],[8.4,26.2],[-30,3.2],[-46,2.4],[-60,18],[-80,-3.4],[18,24.5],[-26,29],[-6.6,15.2],[-7.2,14.4]])W.shrub(x,z,.8+hash(x|0,z|0)*.35)}
// the pole of the camera that turns; it reaches the height the shelter's camera has
function poleOf(G,B,C){const x=21.6,z=9.2,y=G.heightAt(x,z);B.cyl(x,y-.2,z,.07,Y+4.25-y,8,L.metal,0x8a8c80,{r1:.05});B.box(x-.2,Y+4.12,z,.45,.05,.05,L.metal,0x5a5c56,{skip:''});C.cyl('metal',x,y,z,.08,Y+4.2-y,5)}
// end of the tunnel under its bank: a wall and a grille with twenty years of rust on it, welded shut
function headwall(G,B,C){const x=94.4,y0=-9;B.box(x,y0,5.4,.6,16.4,19,L.rubble,0xcfc2ae,{ao:.6});B.box(x,y0+16.4,5.4,.9,.25,19.3,L.concrete,0xbab2a2,{skip:''});C.box('stone',x,y0,5.4,.6,16.6,19);for(const z of[4.1,6.7])B.box(x+.33,-.1,z,.1,2.7,.35,L.concrete,0xaaa294,{skip:'b'});B.box(x+.33,2.4,5.4,.12,.35,3,L.concrete,0xaaa294,{skip:''});for(let k=0;k<9;k++)B.box(x+.36,0,4.4+k*.25,.04,2.4,.04,L.metalWorn,0x7a4a34);B.kind='cutout';for(let k=0;k<5;k++){const z=-2+k*3.4;B.card([x+.36,1.6+hash(k,3)*2,z+3.2],[x+.36,1.6+hash(k,4)*2,z],[x+.36,7.4,z],[x+.36,7.4,z+3.2],L.ivy,0xe0ecc0,{wind:[.1,.1,0,0]})}B.kind='opaque'}
// swings hang straight down. Nobody is on them
function playground(G,B,C){const[cx,cz]=SWINGS,g=G.heightAt,RED=0xb8442e,BLUE_=0x3e7a94,YEL=0xd8a83a,T=(a,b,w,c)=>B.beam(a,b,w,w,L.metal,c);
 {const n=20,p=[...Array(n)].map((_,i)=>[cx+Math.cos(i/n*6.283)*10.5,cz+Math.sin(i/n*6.283)*9]);p.forEach((a,i)=>{const b=p[(i+1)%n];B.beam([a[0],g(...a)+.05,a[1]],[b[0],g(...b)+.05,b[1]],.16,.2,L.concrete,0xc0b8a8)})}
 for(const[x,z,ry,seats]of[[cx-4,cz-3.5,.3,2],[cx+4.5,cz-4.5,-.4,3]]){const w=seats*1.25,c=Math.cos(ry),s=Math.sin(ry),at=(u,y,d)=>[x+c*u+s*d,g(x,z)+y,z-s*u+c*d];for(const u of[-w,w])for(const d of[-1,1])T(at(u,2.5,0),at(u,-.2,d),.09,BLUE_);T(at(-w-.1,2.5,0),at(w+.1,2.5,0),.09,RED);C.box('metal',x,g(x,z)+2.44,z,w*2,.12,.12,ry);for(const u of[-w,w]){const p=at(u,0,0);C.box('metal',p[0],p[1],p[2],.12,2.4,1.1,ry)}
  for(let i=0;i<seats;i++){const u=(i-(seats-1)/2)*2.1,p=at(u,.48,0);for(const q of[-.24,.24])T(at(u+q,2.46,0),at(u+q,.5,0),.022,0x6a6c68);B.box(p[0],p[1],p[2],.56,.05,.24,L.planks,YEL,{ry,skip:''})}}
 {const x=cx-5,z=cz+4,y=g(x,z);for(const a of[-.5,.5])for(const b of[-.5,.5])B.box(x+a,y-.1,z+b,.08,3,.08,L.metal,RED);B.box(x,y+1.7,z,1.1,.08,1.1,L.planks,YEL,{skip:''});C.box('wood',x,y,z,1.1,1.75,1.1);B.quad([x+.5,y+1.72,z+.32],[x+3.5,y+.28,z+.32],[x+3.5,y+.28,z-.32],[x+.5,y+1.72,z-.32],L.metalWorn,0xd0d4d4);B.quad([x+.5,y+1.72,z-.32],[x+3.5,y+.28,z-.32],[x+3.5,y+.28,z+.32],[x+.5,y+1.72,z+.32],L.metal,0x8a8a86);for(const s of[-.33,.33])T([x+.5,y+1.95,z+s],[x+3.5,y+.5,z+s],.06,BLUE_);C.quad('metal',[x+.5,y+1.72,z+.35],[x+3.5,y+.28,z+.35],[x+3.5,y+.28,z-.35],[x+.5,y+1.72,z-.35]);for(let k=0;k<5;k++)B.box(x-.62-k*.09,y+1.4-k*.33,z,.05,.05,.9,L.metal,BLUE_,{skip:''})}
 {const x=cx+4,z=cz+4,y=g(x,z);for(let r=0;r<3;r++)for(let k=0;k<10;k++){const a=k/10*6.283,b=(k+1)/10*6.283,q=[1.7,1.45,.8][r],h=[.05,.95,1.6][r],P=(t,q,h)=>[x+Math.cos(t)*q,y+h,z+Math.sin(t)*q];T(P(a,q,h),P(b,q,h),.045,r&1?YEL:RED);if(r<2)T(P(a,q,h),P(a,[1.45,.8][r],[.95,1.6][r]),.045,BLUE_)}C.cyl('metal',x,y,z,1.5,1.5,8,.8)}
 {const x=cx,z=cz+5,y=g(x,z);B.box(x,y,z,.2,.55,.3,L.metal,BLUE_);B.beam([x-1.6,y+.35,z],[x+1.6,y+.8,z],.24,.06,L.planks,YEL,{caps:true});C.box('wood',x,y,z,3,.6,.25)}}
// the big fountain, off for the season
function fountain(G,B,C){const[x,z]=FOUNT,y=G.heightAt(x,z);B.lathe(x,y-.4,z,[[6.4,0],[6.4,.95],[5.9,.95],[5.9,.45],[0,.45]],40,L.ashlar,0xdccfb6,{smooth:false});B.lathe(x,y,z,[[1.1,0],[.8,.7],[2.1,1.15],[2.2,1.3],[.5,1.2],[.42,2],[1,2.3],[1.05,2.4],[0,2.35]],24,L.ashlar,0xe2d6be);for(let i=0;i<9;i++){const a=i*2.4,r=1.6+hash(i,5)*3.8;B.cyl(x+Math.cos(a)*r,y+.055,z+Math.sin(a)*r,.12+hash(i,6)*.3,.012,7,L.dirt,0x8a7a4a)}
 for(let k=0;k<16;k++){const a=k/16*6.283,b=(k+1)/16*6.283,m=(a+b)/2;C.box('stone',x+Math.cos(m)*6.15,y-.4,z+Math.sin(m)*6.15,.5,.95,2.45,-m)}C.cyl('stone',x,y-.4,z,5.9,.45,16);C.cyl('stone',x,y,z,1.1,1.3,10,2);G.coverPts.push([x-7,z,1,0],[x+7,z,-1,0],[x,z-7,0,1],[x,z+7,0,-1])}
// fences, walls and hedges of the survey; open wherever a path goes through
function lines(G,B,C){const g=G.heightAt,W=plants(G,B,C),bad=(x,z)=>G.roadDist(x,z)<.5||G.bldAt(x,z)||x>-1&&x<7&&z>14&&z<24||x>69&&x<96&&z>-6&&z<17;
 for(const{k,pts}of G.geo.lines)for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2.2)),ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
  for(let q=0;q<n;q++){const P=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],p=P(q/n),r=P((q+1)/n),m=P((q+.5)/n);if(m[0]<-140||m[0]>123||m[1]<-113||m[1]>190||bad(...m)||bad(...p)&&bad(...r))continue;const y0=g(...p),y1=g(...r),w=l/n;
   if(k==='hedge'){for(const t of[.25,.75]){const s=P((q+t)/n);W.shrub(s[0],s[1],1+hash(s[0]|0,s[1]|0)*.25)}C.box('grass',m[0],g(...m)-.2,m[1],w,1.05,.7,ry);continue}
   if(k==='fence'){const h=1.35;B.box(p[0],y0-.2,p[1],.07,h+.28,.07,L.metal,0x3e5a48);for(const o of[.16,h-.02])B.beam([p[0],y0+o,p[1]],[r[0],y1+o,r[1]],.035,.045,L.metal,0x3e5a48);B.kind='cutout';const c=[[p[0],y0+.05,p[1]],[r[0],y1+.05,r[1]],[r[0],y1+h,r[1]],[p[0],y0+h,p[1]]],u=[0,0,w*1.1,0,w*1.1,1.4,0,1.4];B.quad(...c,L.lattice,0x4a6a54,{uv:u});B.quad(c[1],c[0],c[3],c[2],L.lattice,0x4a6a54,{uv:u});B.kind='opaque';C.quad('metal#',c[0].with(1,y0-.3),c[1].with(1,y1-.3),c[2],c[3]);continue}
   const h=k==='wall'?1.9:1,y=Math.min(y0,y1)-.6,t=Math.max(y0,y1)+h-y;B.box(m[0],y,m[1],w+.06,t,.4,L.rubble,shade(0xd0c4b0,.92+hash(q,i)*.12),{ry,ao:.65});B.box(m[0],y+t,m[1],w+.1,.1,.52,L.concrete,0xbdb5a5,{ry,skip:'b'});C.box('stone',m[0],y,m[1],w+.06,t+.08,.42,ry)}}}
// Chess Palace, 1973: white storeys hung one over the other above a glass foyer. Drawn from its footprint and storeys, not a likeness in detail
function chess(G,B,C){const b=G.blds[CHESS],P=b.poly,hs=P.map(p=>G.heightAt(...p)),lo=Math.min(...hs)-1,y=Math.max(...hs)+.1,c=b.c,grow=(k,d=0)=>P.map(p=>{const x=p[0]-c[0],z=p[1]-c[1],l=Math.hypot(x,z);return[c[0]+x*(1+d/l)*k,c[1]+z*(1+d/l)*k]}),W=0xf0ebe0,top=y+13.4;b.eave=top;
 const ring=(Q,y0,y1,lay,col,o)=>B.prismWalls(Q,y0,y1,lay,col,o),lid=(Q,yy,up)=>B.poly(Q,yy,L.concrete,up?0xb8b2a8:0xa8a298,{up}),A=grow(1),D=grow(1,1.5);
 ring(A,lo,y,L.rubble,0xc8bca8);ring(grow(.97),y,y+3.4,L.plaster,0x8a8478);
 for(let i=0;i<P.length;i++){const q=grow(.975),f=face(q[(i+1)%q.length],q[i]),n=Math.max(1,Math.round(f.len/2.4));for(let k=0;k<n;k++){const u0=k*f.len/n+.12,u1=(k+1)*f.len/n-.12;B.quad(f.F(u0,y+.25,-.02),f.F(u1,y+.25,-.02),f.F(u1,y+3.1,-.02),f.F(u0,y+3.1,-.02),L.window,0xa0b0b4,{uv:[0,0,1,0,1,1,0,1]})}}
 for(let s=0;s<3;s++){const Q=s===1?A:D,y0=y+3.4+s*3.35,y1=y0+3.35;ring(Q,y0,y0+1.25,L.plaster,W);ring(Q.map(p=>[c[0]+(p[0]-c[0])*.985,c[1]+(p[1]-c[1])*.985]),y0+1.25,y0+2.6,L.window,0x9aa8ac,{uv:[0,0,8,0,8,1,0,1]});ring(Q,y0+2.6,y1,L.plaster,W);lid(Q,y0,false);lid(Q,y0+1.25,true);lid(Q,y1,true);lid(Q,y0+2.6,false);for(let i=0;i<Q.length;i++){const a=Q[i],e=Q[(i+1)%Q.length],n=Math.max(1,Math.round(Math.hypot(e[0]-a[0],e[1]-a[1])/3.1)),r=Math.atan2(-(e[1]-a[1]),e[0]-a[0]);for(let k=0;k<n;k++){const t=k/n;B.box(a[0]+(e[0]-a[0])*t,y0+1.25,a[1]+(e[1]-a[1])*t,.4,1.35,.3,L.plaster,W,{ry:r})}}}
 ring(D,top,top+.5,L.plaster,W);ring([...D].reverse(),top,top+.5,L.plaster,0xd8d0c4);C.walls('plaster',A,lo,top);C.walls('plaster',D,y+3.4,top);C.poly('plaster',D,y+3.4);C.poly('plaster',D,top)}
// what tells the two churches from houses, seen from the park; nothing of the mission is there
function domes(G,B){const c=G.blds[BLUE]?.name==='Blue Monastery'?G.blds[BLUE].c:null,d=(x,y,z,r,h,k,col)=>{B.lathe(x,y,z,[[r,0],[r,h],[r*1.12,h],[r*1.12,h+.3]],12,L.ashlar,0xe0d2b6,{smooth:false});for(let i=0;i<8;i++){const a=i/8*6.283;B.box(x+Math.cos(a)*r,y+h*.22,z+Math.sin(a)*r,.12,h*.6,.42,L.window,0x384450,{ry:-a})}B.lathe(x,y+h+.3,z,[[r*1.15,0],[0,k]],12,L.shingle,col,{smooth:false});B.box(x,y+h+k,z,.1,1.3,.1,L.metal,0xc8a850);B.box(x,y+h+k+.75,z,.6,.1,.1,L.metal,0xc8a850)};
 if(c)d(c[0],G.heightAt(...c)+14,c[1],2.8,4.5,5,0x6fa9b4);const j=G.blds.find(b=>b.cls==='church'&&b.poly.length>40);if(j)d(j.c[0],G.heightAt(...j.c)+20,j.c[1],3,5,5.4,0xb8a88c)}

// ---- printed paper: the notice at the gates and the board by the bar
const SER='"Noto Serif Georgian","Noto Serif",serif',SAN='"Noto Sans Georgian","Noto Sans",sans-serif';
function papers(G){const out=[],put=(w,h,px,x,y,z,ry,fn)=>{const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px);const g=c.getContext('2d');fn(g,c.width,c.height);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.9}));m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;m.name='paper';out.push(m)},wood=new THREE.MeshStandardMaterial({color:0x5c4630,roughness:.85}),box=(x,y,z,sx,sy,sz,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),wood);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;m.name='paper';out.push(m)};
 const text=(g,t,x,y,s,f=SAN,w=600,al='center')=>{g.font=`${w} ${s}px ${f}`;g.textAlign=al;g.fillText(t,x,y)};
 const stand=(x,z,ry,w,h,px,fn)=>{const y=G.heightAt(x,z),c=Math.cos(ry),s=Math.sin(ry);for(const u of[-w/2,w/2])box(x+c*u,y+1.05,z-s*u,.08,2.2,.08,ry);box(x,y+1.45,z,w,h,.05,ry);put(w-.08,h-.08,px,x+s*.031,y+1.45,z+c*.031,ry,fn)};
 // the park is closed "for the lawns"
 const shut=(g,W,H)=>{g.fillStyle='#e9e4d4';g.fillRect(0,0,W,H);g.strokeStyle='#8e1d22';g.lineWidth=W*.02;g.strokeRect(W*.03,W*.03,W*.94,H-W*.06);g.fillStyle='#8e1d22';text(g,'ПАРК ЗАКРЫТ',W/2,H*.27,W*.115,SAN,800);g.fillStyle='#26241e';text(g,'Берегите газоны.',W/2,H*.42,W*.07);text(g,'პარკი დახურულია.',W/2,H*.62,W*.08,SAN,700);text(g,'გაუფრთხილდით გაზონებს.',W/2,H*.76,W*.058);text(g,'Комендатура',W*.92,H*.9,W*.042,SAN,500,'right')};
 for(const[x,z,ry]of[[-45.6,-97,PI],[39.6,71.5,-.8],[76.4,-44,PI/2],[-104.6,-23,PI/2],[-66.8,121,0]])stand(x,z,ry,1.3,.95,420,shut);
 stand(-26.6,9.8,.35,1.7,1.15,520,(g,W,H)=>{g.fillStyle='#8c6b45';g.fillRect(0,0,W,H);for(let i=0;i<500;i++){g.fillStyle=`rgba(40,24,8,${hash(i,1)*.2})`;g.fillRect(hash(i,2)*W,hash(i,3)*H,3,2)}
  const sheet=(x,y,w,h,r,bg,fn)=>{g.save();g.translate(x*W,y*H);g.rotate(r);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(4,5,w*W,h*H);g.fillStyle=bg;g.fillRect(0,0,w*W,h*H);g.fillStyle='#24221c';fn(w*W,h*H);g.fillStyle='#a8342a';g.beginPath();g.arc(w*W/2,8,6,0,7);g.fill();g.restore()},rows=(w,y0,y1,n)=>{g.fillStyle='rgba(30,28,24,.55)';for(let i=0;i<n;i++)g.fillRect(w*.1,y0+(y1-y0)*i/n,w*(.62+.2*hash(i,n)),3)};
  sheet(.04,.07,.3,.84,-.012,'#eee9da',(w,h)=>{text(g,'4-я БРИГАДА «ГРАНИТ»',w/2,h*.1,w*.062);text(g,'ПРОДЛЕНИЕ № 78',w/2,h*.21,w*.098,SER,700);text(g,'გაგრძელება № 78',w/2,h*.3,w*.082,SER,600);text(g,'на 14 (четырнадцать) дней,',w/2,h*.41,w*.056,SER,500);text(g,'при необходимости',w/2,h*.47,w*.056,SER,500);rows(w,h*.56,h*.78,6);g.strokeStyle='#2b4a8a';g.lineWidth=4;g.beginPath();g.arc(w*.72,h*.87,w*.1,0,7);g.stroke();g.beginPath();g.moveTo(w*.3,h*.88);for(let i=0;i<9;i++)g.lineTo(w*(.32+i*.04),h*(.87+(i%2?-.02:.015)));g.stroke()});
  sheet(.38,.06,.27,.36,.02,'#e6e0c8',(w,h)=>{text(g,'ГАЗОН',w/2,h*.28,w*.14,SAN,800);text(g,'не ходить. не лежать.',w/2,h*.48,w*.07);rows(w,h*.62,h*.9,3)});
  sheet(.39,.5,.25,.42,-.03,'#f0ecde',(w,h)=>{text(g,'დაიკარგა კატა',w/2,h*.17,w*.1,SAN,700);g.fillStyle='#6a5a4a';g.beginPath();g.ellipse(w/2,h*.5,w*.2,h*.14,0,0,7);g.arc(w*.68,h*.36,w*.09,0,7);g.fill();g.fillStyle='#24221c';text(g,'რუხი, ჯიუტი',w/2,h*.76,w*.08);text(g,'ტელ. არ მუშაობს',w/2,h*.89,w*.07)});
  sheet(.69,.08,.27,.8,.015,'#ece6d4',(w,h)=>{text(g,'ШАХМАТЫ',w/2,h*.12,w*.12,SAN,800);text(g,'ჭადრაკი',w/2,h*.21,w*.11,SAN,700);const s=w*.085;for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.fillStyle=(i+j)%2?'#5a4632':'#e8dcc0';g.fillRect(w*.16+i*s,h*.28+j*s,s,s)}g.fillStyle='#24221c';text(g,'ყოველ ხუთშაბათს, 18:00',w/2,h*.74,w*.07);g.fillStyle='#a3231c';text(g,'ОТМЕНЕНО',w/2,h*.88,w*.13,SAN,800)})});
 // over the bar door
 put(3.4,.62,260,-20.95,Y+3.02,20.6,-PI/2,(g,W,H)=>{g.fillStyle='#27403a';g.fillRect(0,0,W,H);g.fillStyle='#e8d6a4';text(g,'ბარი „ჩრდილი“',W/2,H*.66,H*.5,SER,700)});
 return out}

// ---- the finished world, seen as two levels: the park (sector 0) and the shelter (sector 1)
function surface(ctx,W,{G,mats},S){const V=(x,z,y=W.heightAt(x,z))=>new THREE.Vector3(x,y,z),b=(x,z,y=0)=>V(x,z,y),M=W.markers,{data,D}=S,g=W.heightAt;D.finish(mats);
 const deep=p=>{if(p.x>-1&&p.x<4&&p.z>16.5&&p.z<21.5)return Y-p.y;return p.y<g(p.x,p.z)-.3?Y-p.y:0}; // metres below the hatch for whoever is under the ground, else 0
 const under=()=>Math.min(1,Math.max(0,(deep(ctx.camera.position)-.2)/2.6));
 const E=(id,x,z,tx,tz)=>S.spawn(id,'rifleman',x,z,tx,tz,0);M.enemySpawns.push(...S.below.filter(e=>e.id!=='officer'),E('corner1',-26.2,19.5,-27.4,18.6),E('corner2',-27.6,19.7,-26.4,19.4)); // in the map room sits a man who will not fight (story/veraplay.js)M.reinforcementSpawns.push({pos:b(30.5,5.4),yaw:PI/2},{pos:b(33.5,5.4),yaw:PI/2});M.alarms=[...M.alarms,...S.markers.alarms.filter(a=>a.id!=='alarmHut')];M.cover=[...M.cover,...data.cover];
 Object.assign(M,{cameras:S.markers.cameras,watch:S.markers.watch,power:S.markers.power,rounds:[{who:['walk1','walk2'],path:[[9.2,13.2],[-6.8,11.2],[-41,8.9],[-88,6],[-101,-8]].map(p=>V(...p)),pause:8,speed:1.35,look:V(4,19.2)}]});
 // everything built so far is above ground; from the first landing of the shaft down none of it can be seen, so none of it is drawn
 const PARK=new THREE.Group();PARK.name='park';PARK.matrixAutoUpdate=false;PARK.add(...ctx.scene.children.filter(o=>!o.isLight&&!o.isCamera&&!/^(door:|b:|hatch)/.test(o.name)));ctx.scene.add(PARK);
 const hooks={desk:null,map:null},N=S.open(mats,{boxes:S.markers.alarms.filter(a=>a.id!=='alarmHut'),desk:k=>hooks.desk?.(k),onMap:()=>hooks.map?.()});
 // two light volumes: the park's own, baked, and the shelter's, worked out at load. Only one is bound, by where the camera is
 let vol=null;const K=['cineVol','cineVolMin','cineVolInv','cineVolDim','cineVolOn'],take=()=>Object.fromEntries(K.map(k=>[k,GI[k].value?.clone&&k!=='cineVol'?GI[k].value.clone():GI[k].value])),give=s=>{for(const k of K)GI[k].value?.copy&&k!=='cineVol'?GI[k].value.copy(s[k]):GI[k].value=s[k]};let park=null,below=null;
 const swap=on=>{if(vol===on)return;vol=on;N.light.bind(on);if(on){below.cineVol=N.light.tex;give(below)}else give(park)};
 const r0=W.reset,u0=W.update,b0=W.beforeNav,s0=W.snapshot,t0=W.restore,at=[-4,18],half=150,plain=town({...G.geo,green:[{area:1,pts:[[-112,-102],[48,-102],[98,-70],[98,20],[36,72],[-28,139],[-112,139]]}]},half,...at);
 Object.assign(W,{hooks,mats,navSkip:['water','ceiling'],navAreas:[V(-63,-40),b(-30,19)],sector:p=>deep(p)>1.5?1:0,shun:data.shun,beforeNav:()=>{b0?.();D.prep()},under,lightAt:p=>deep(p)>.5?N.light.lightAt(p):-1,powered:()=>N.light.on,ambience:N.ambience,bunker:N.api,shelter:N,edgeText:'The brigade has fenced this side off',
  sheets:[{title:MAP.title,half,at,view:{x:-4,z:18,w:264,h:200},keys:['holy','step'],labels:[['Bar',-14.8,21],['Guard hut',-95.8,-5.5],['Playground',-72,-72],['Fountain',-71,103],['Chess Palace',-14,69],['Dog run',35,24]],when:p=>deep(p)<1.5,draw(c,X,Z,k){plain(c,X,Z,k);c.fillStyle='#b9684a';for(const[a,z,d,e]of[[-97.8,-2.8,4,4],[-20.8,16.2,12,9]])c.fillRect(X(a),Z(z),d*k,e*k)}},
   planSheet(p=>deep(p)>=1.5,()=>N.mapped)],
  init(){park=take();N.init();below=take();vol=true;swap(false)},
  snapshot:()=>({...s0(),...N.snapshot()}),restore(s){t0(s);N.restore(s)},
  reset(){r0();N.reset()},
  update(dt,raw){const top=PARK.visible=deep(ctx.camera.position)<12;if(ctx.cine?.bg)ctx.cine.bg.visible=top;u0(dt,raw);swap(under()>.02);N.update(dt,raw,under())},
  lateUpdate(dt,raw){N.lateUpdate(dt,raw)}});
 return W}
