import {quarryBank} from '../city/base-quarry.js';
import {bathsBase} from '../city/base-sites.js';
import {baseGrade} from '../city/base-grade.js';
import {bathsPrison} from '../city/prison-sites.js';
import {bathsGrade,prisonOverlap} from '../city/prison-clearance.js';
// Everything outside the play area but within ~340 m: cheap merged town, river, embankments, Metekhi on its rock.
import {cliffFace} from './metekhi-cliff.js';
import {dressBridge} from './metekhi-approach.js';
import {MAP} from './maps/index.js';
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch,shade} from './batch.js';
import {area,inside,hash,rng,lerp,obb,centroid,offset,polyDist,vnoise,densify} from './geo.js';
import {roof,ccw} from './buildings.js';
import {face,archBay,band} from './arch.js';
import {front,fh3} from './facade.js';
export const riverPoly=geo=>geo.water.find(w=>w.area&&w.cls==='river').pts;
const WALLS=[0xf0d6a8,0xe8bfa0,0xd9c9a4,0xcfd4cc,0xc3cfdc,0xe6d8bd,0xdba98a,0xefe4cc,0xd8b58c,0xe3c3b4,0xf4ead6,0xc9d6c0,0xe2b98a,0xd6a79a];
const ROOFS=[[L.tin,0xb0654a],[L.tin,0x9a5a44],[L.tin,0x9aa49e],[L.terracotta,0xffffff],[L.terracotta,0xe8d0c0],[L.tin,0xa87858],[L.tin,0x7f8f78],[L.terracotta,0xd8b8a0],[L.tin,0x86929a]];
const WOODS=[0x8a5a3a,0x5c7f86,0x6b8a66,0xa8623c,0x7a4a34,0x93a7a0];
export const RIVER_Y=-13.2;
const EXT=335,[AX,AZ]=MAP.farAt||[0,0],holy=b=>/church|chapel|synagogue|mosque|cathedral|monastery/i.test((b.cls||'')+' '+(b.name||''));
// What each building out there is: size, floors, style. Styles are those of facade.js.
const survey=MAP.city&&new URLSearchParams(globalThis.location?.search).get('survey')==='1';
const baths=survey&&bathsPrison(),base=survey&&bathsBase(),sites=baths&&[baths,base];
const grade=(G,x,z)=>baseGrade(base,x,z,G.heightAt(x,z));
const extended=(x,z)=>MAP.city&&z<MAP.fx.z0&&(survey||x>=MAP.fx.x0&&x<=MAP.fx.x1);
// The Full-scale frame is centred farther west but the detailed eastern
// terrain still spans the Baths to x=330. Keep mapped buildings in that
// same depth pass or the terrain masks them when background depth clears.
export const eastBank=(x,z)=>x>=140&&x<=330&&z>=-180&&z<=330;
const hotel=b=>b.id===468&&b.name==='Mercure Tbilisi Old Town'&&b.floors===8;
// Footprint 1226 covers the base of Kartlis Deda, not an apartment.
const statueBase=b=>b.id===1226&&Math.hypot(b.c[0]+515,b.c[1]-14)<4;
function specs(G,river){const out=[];for(const b of G.blds){if(statueBase(b)||extended(...b.c)||G.play(b)||(Math.abs(b.c[0]-AX)>EXT&&!(survey&&eastBank(...b.c)))||Math.abs(b.c[1]-AZ)>EXT||b.A<14||b.name==='Metekhi Church')continue;const P=ccw(b.poly);if(P.some(p=>inside(river,...p))||prisonOverlap(sites,P))continue;
  let hi=-1e9,lo=1e9;for(const p of P){const y=b.id===583?G.heightAt(...p):grade(G,...p);hi=Math.max(hi,y);lo=Math.min(lo,y)}const r=rng(b.id),rn=r(),fl=Math.min(hotel(b)?8:6,b.floors||(b.A>600?4:2+(rn>.55?1:0))),ref=lerp(lo,hi,.7),top=b.h?ref+b.h:ref+fl*(3.05+r()*.35),h=holy(b),shed=/garage|shed|kiosk|greenhouse|roof|service/.test(b.cls||''),slab=!h&&(b.A>900||b.A>420&&fl>3),q=r();
  const st=shed?4:h?1:slab?(q<.75?3:0):q<.27?2:q<.52?1:0,tone=r(),brick=!h&&!slab&&r()<.22;
  // Retain the original roofline, but extend footings into the hillside cut.
  if(baths)for(const [x,z] of P)lo=Math.min(lo,bathsGrade(baths,x,z,G.heightAt(x,z)));
  out.push({b,P,hi,lo,ref,top,nf:Math.max(1,Math.round((top-ref)/3.2)),h,st,slab,sd:1+Math.floor(r()*254),fl:brick?2:h?4:0,col:brick?0xe6c4ac:h?0xe2d2b2:slab?[0xd8ccb8,0xcfc8bc,0xd9c3a8,0xc8ccc8][tone*4|0]:WALLS[tone*WALLS.length|0],age:.15+r()*.8,want:st===3?3.1+r()*.5:2.35+r()*.75,wood:WOODS[r()*WOODS.length|0],flat:b.A>900||slab||r()<.05,roof:h?[L.shingle,0xb8a890]:ROOFS[r()*ROOFS.length|0],r})}return out}
// Which of those can be seen from where a player can stand: rays over a 5 m grid of roof and ground heights.
function sight(G,S){const s=5,x0=AX-345,z0=AZ-345,n=139,H=new Float32Array(n*n),put=(P,y)=>{const x=P.map(p=>p[0]),z=P.map(p=>p[1]);for(let j=Math.floor((Math.min(...z)-z0)/s);j<=(Math.max(...z)-z0)/s;j++)for(let i=Math.floor((Math.min(...x)-x0)/s);i<=(Math.max(...x)-x0)/s;i++)if(i>=0&&j>=0&&i<n&&j<n&&inside(P,x0+i*s,z0+j*s))H[j*n+i]=Math.max(H[j*n+i],y)};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)H[j*n+i]=G.heightAt(x0+i*s,z0+j*s);const E=[],pts=[];
 for(let x=AX-330;x<=AX+330;x+=15)for(let z=AZ-330;z<=AZ+330;z+=15)if(G.play({id:-1,c:[x,z],poly:[[x,z]]})){pts.push([x,z]);E.push([x,G.heightAt(x,z)+2.2,z])}
 for(const b of G.blds)if(G.play(b)){const y=b.eave??G.heightAt(...b.c)+6;put(b.poly,y);pts.push(b.c);E.push([b.c[0],y+3.6,b.c[1]])}for(const q of S)put(q.P,q.top);E.sort((a,b)=>b[1]-a[1]);
 const near=(x,z)=>{let d=1e9;for(const p of pts){const e=(p[0]-x)**2+(p[1]-z)**2;if(e<d)d=e}return Math.sqrt(d)};
 // hx,hz: outward normal of a face, or null for a point on a roof
 const seen=(x,y,z,hx,hz)=>{for(const e of E){const dx=e[0]-x,dz=e[2]-z,l=Math.hypot(dx,dz);if(l<8||hx!==undefined&&dx*hx+dz*hz<l*.08)continue;const dy=(e[1]-y)/l;let ok=true;for(let t=8;t<l-7;t+=5){const i=Math.round((x+dx/l*t-x0)/s),j=Math.round((z+dz/l*t-z0)/s);if(i>=0&&j>=0&&i<n&&j<n&&H[j*n+i]>y+dy*t+.4){ok=false;break}}if(ok)return true}return false};
 return{near,seen}}
// Real relief for the nearest ring. All of it is plain merged geometry aligned with the drawn windows.
const slab3=(B,F,a,b,y,h,d,lay,c)=>{B.quad(F(a,y,d),F(b,y,d),F(b,y+h,d),F(a,y+h,d),lay,c);B.quad(F(a,y+h,d),F(b,y+h,d),F(b,y+h),F(a,y+h),lay,c);B.quad(F(a,y),F(b,y),F(b,y,d),F(a,y,d),lay,shade(c,.5))};
const boxF=(B,F,a,b,y,h,d0,d1,lay,c,uv)=>{const o=uv?{uv}:{};B.quad(F(a,y,d1),F(b,y,d1),F(b,y+h,d1),F(a,y+h,d1),lay,c,o);B.quad(F(b,y,d1),F(b,y,d0),F(b,y+h,d0),F(b,y+h,d1),lay,shade(c,.9));B.quad(F(a,y,d0),F(a,y,d1),F(a,y+h,d1),F(a,y+h,d0),lay,shade(c,.9));B.quad(F(a,y+h,d1),F(b,y+h,d1),F(b,y+h,d0),F(a,y+h,d0),lay,c);B.quad(F(a,y,d0),F(b,y,d0),F(b,y,d1),F(a,y,d1),lay,shade(c,.45))};
function relief(B,q,f,i,nb,bw,shop){const F=f.F,W=front(q.sd,bw,q.st),{st,ref,top,nf,wood}=q,fh=(top-ref)/nf,ky=fh/3.2,H=(a,b)=>hash(q.b.id*7+i,a,b),trim=W.b[1]<.5?shade(q.col,1.18):[.72,.67,.57];
 const eh=st===3?.22:.34;slab3(B,F,-.12,f.len+.12,top-eh,eh,st===3?.16:.34,L.plaster,trim);if(st!==3&&q.near<90)slab3(B,F,0,f.len,top-eh-.2,.2,.16,L.plaster,trim);
 if(st<3&&W.b[2]>.3&&nf>1)slab3(B,F,0,f.len,ref+fh,.17*ky,.12,L.plaster,trim);
 if(st<3&&!(q.fl&2)&&W.b[0]>.3)for(const[a,b]of[[0,.42],[f.len-.42,f.len]])boxF(B,F,a,b,ref,top-ref-eh,0,.09,L.plaster,trim);
 if(!q.h&&q.near<90){const u=H(1)<.5?.55:f.len-.55;for(const[a,b]of[[[u,0],[u+.06,.14]],[[u+.06,.14],[u+.12,0]]])B.quad(F(a[0],q.lo,a[1]),F(b[0],q.lo,b[1]),F(b[0],top-.1,b[1]),F(a[0],top-.1,a[1]),L.tin,0x9a8e80)}
 let run=0;for(let k=0;k<nf;k++)for(let j=0;j<nb;j++){const c=(j+.5)*bw,y=ref+k*fh;
  if(shop&&k===0){if(H(j,5)>.45)continue;const a=c-W.hb+.1,b=c+W.hb-.1,yy=y+2.95*ky,cl=[0x8e3a2c,0x4c6a58,0xc9b48c][H(j,6)*3|0];B.quad(F(a,yy-.55,1.15),F(b,yy-.55,1.15),F(b,yy,.05),F(a,yy,.05),L.cloth,cl);B.quad(F(a,yy-.04,.04),F(b,yy-.04,.04),F(b,yy-.6,1.14),F(a,yy-.6,1.14),L.cloth,shade(cl,.4));B.quad(F(a,yy-.78,1.15),F(b,yy-.78,1.15),F(b,yy-.55,1.15),F(a,yy-.55,1.15),L.cloth,shade(cl,.85));continue}
  if(W.gallery(j,k)){if(st===2){slab3(B,F,c-bw/2,c+bw/2,y-.16,.2,.28,L.woodTrim,wood);boxF(B,F,c-bw/2-.07,c-bw/2+.07,y,fh,0,.12,L.woodTrim,wood);if(j===nb-1)boxF(B,F,c+bw/2-.07,c+bw/2+.07,y,fh,0,.12,L.woodTrim,wood);if(q.near<75)slab3(B,F,c-bw/2,c+bw/2,y+.9*ky,.08,.12,L.woodTrim,wood)}else boxF(B,F,c-bw/2+.06,c+bw/2-.06,y-.08,1.08*ky,0,.3,L.concrete,H(j,k+9)>.6?[0x9fb0b4,0xc2b08c,0xa88c74][H(j,k)*3|0]:q.col);continue}
  if(W.blank(j,k)){continue}const y0=y+W.y0*ky,y1=y+W.y1*ky;
  if(q.near<75){slab3(B,F,c-W.hw-.2,c+W.hw+.2,y0-.17,.12,.17,L.plaster,trim);if(W.hood)slab3(B,F,c-W.hw-.26,c+W.hw+.26,y1+W.tw,.15,.2,L.plaster,trim)} // further off the drawn ones do
  if(q.h)continue;
  if(k&&st<2&&!run&&H(j,k+20)<.16&&q.near<95){run=2;// a small balcony of its own, now and then a glazed one
   const a=c-W.hw-.55,b=c+W.hw+.55,D=.95;slab3(B,F,a,b,y-.12,.14,D,L.concrete,0xcfc2ac);if(H(j,k+30)<.3){boxF(B,F,a,b,y,2.45*ky,0,D,L.galleryWin,shade(wood,1.7),[0,0,1,0,1,1,0,1]);boxF(B,F,a-.06,b+.06,y+2.45*ky,.1,0,D+.1,L.tin,0xa87058)}
   else{B.kind='cutout';const R=(ua,da,ub,db)=>B.quad(F(ua,y,da),F(ub,y,db),F(ub,y+.95,db),F(ua,y+.95,da),L.lattice,shade(wood,1.1),{uv:[0,0,Math.max(1,Math.round(Math.abs(ub-ua)+Math.abs(db-da))),0,Math.max(1,Math.round(Math.abs(ub-ua)+Math.abs(db-da))),1,0,1]});R(a,D,b,D);R(b,D,b,0);R(a,0,a,D);B.kind='opaque';slab3(B,F,a,b,y+.93,.06,D+.02,L.woodTrim,wood);
    if(H(j,k+40)<.4)for(let t=a+.15,z=0;t<b-.5;t+=.62,z++){const cc=[0xe8e2d4,0x9db0c4,0xc08a78,0xd8cf9c,0x8a9a80][H(j*9+z,k)*5|0],l=.55+H(z,k)*.4;for(const s of[0,1]){const w=[F(t,y+1.75-l,D+.12),F(t+.5,y+1.75-l,D+.12),F(t+.5,y+1.75,D+.1),F(t,y+1.75,D+.1)];B.quad(...(s?[w[1],w[0],w[3],w[2]]:w),L.cloth,cc)}}}}
  else{if(run)run--;if(H(j,k+60)<(st===3?.13:.06)&&bw/2-W.hw>.3)boxF(B,F,c+W.hw+.12,Math.min(c+bw/2+.35,c+W.hw+.92),y0-.05,.55,.06,.38,L.plaster,0xe4e2dc)}}}
// Things on the roofs: chimneys, dormers, tanks, lift rooms, aerials.
function rooftop(B,G,q,y1,tier){if(q.h)return;const{b,P,r,top}=q,o=obb(P),ry=Math.atan2(-o.ax[1],o.ax[0]),at=(u,v)=>[o.c[0]+o.ax[0]*u-o.ax[1]*v,o.c[1]+o.ax[1]*u+o.ax[0]*v],flat=y1-top<.9&&q.flat,ok=(x,z)=>inside(P,x,z);
 const n=b.A<30?0:Math.min(4,1+(b.A/160|0));for(let i=0;i<n;i++){const u=((i+.3+r()*.4)/n-.5)*1.7*o.hx,v=(r()>.5?1:-1)*o.hz*(.2+r()*.3),[x,z]=at(u,v);if(!ok(x,z))continue;const s=.45+r()*.35,h=(flat?1:y1-top)+.7+r()*.7;B.box(x,top,z,s*1.5,h,s,L.brick,r()<.6?0xf0dccc:0xc8b8a8,{ry});B.box(x,top+h,z,s*1.5+.16,.12,s+.16,L.concrete,0xcabfae,{ry,skip:'b'});if(tier>1)for(const e of[-.22,.22]){const p=at(u+e,v);B.box(p[0],top+h+.12,p[1],.2,.3,.2,L.terracotta,0xd8a890,{ry})}}
 if(flat){const m=Math.min(3,1+(b.A/500|0));for(let i=0;i<m;i++){const[x,z]=at((r()-.5)*1.5*o.hx,(r()-.5)*o.hz);if(!ok(x,z))continue;if(r()<.6){const w=Math.min(3.2,o.hz*.55);B.box(x,top,z,w*(1+r()*.5),1.9+r()*.8,w,L.plaster,shade(q.col,.92),{ry,top:L.concrete})}else{const t=.8+r()*.4;B.box(x,top,z,t*1.7,1,t*1.7,L.concrete,0xb0a698,{ry});B.cyl(x,top+1,z,t,1.6,8,L.tin,r()<.5?0xc4c0b4:0xa87858)}}}
 else if(tier>1&&!flat&&o.ratio>.8&&o.hz>3.2&&r()<.55){// dormers sit on the long slope that is seen best
  const rise=y1-top,m=Math.max(1,Math.round(o.hx/4.5));for(const s of[1,-1])for(let i=0;i<m;i++){const u=((i+.5)/m-.5)*1.1*o.hx,w=.62,v0=s*(o.hz*.62),yb=top+rise*.38,yt=yb+1.05,A=(du,v,y)=>{const p=at(u+du*s,v);return[p[0],y,p[1]]},bk=s*o.hz*.12;if(!ok(...at(u,v0)))continue;
   B.quad(A(-w,v0,yb-.3),A(w,v0,yb-.3),A(w,v0,yt),A(-w,v0,yt),L.window,0xf0e6d4,{uv:[0,0,1,0,1,1,0,1]});B.quad(A(w,v0,yb-.3),A(w,bk,yb-.3),A(w,bk,yt),A(w,v0,yt),L.planks,0xa08468);B.quad(A(-w,bk,yb-.3),A(-w,v0,yb-.3),A(-w,v0,yt),A(-w,bk,yt),L.planks,0xa08468);const e=v0+s*.22,W=w+.16;B.quad(A(0,e,yt+.5),A(-W,e,yt-.06),A(-W,bk,yt-.06),A(0,bk,yt+.5),...q.roof);B.quad(A(W,e,yt-.06),A(0,e,yt+.5),A(0,bk,yt+.5),A(W,bk,yt-.06),...q.roof);B.tri(A(-w,v0,yt),A(w,v0,yt),A(0,v0,yt+.45),L.plaster,q.col)}}
 if(tier>1&&r()<.5){const[x,z]=at((r()-.5)*o.hx,0),h=y1-top+1.8+r()*1.2;if(ok(x,z)){B.box(x,top,z,.07,h,.07,L.metal,0x7a7670,{ry,skip:'bt'});for(let k=0;k<3;k++)B.box(x,top+h-.1-k*.28,z,1.1-k*.2,.05,.05,L.metal,0x7a7670,{ry,skip:'b'})}}
 if(r()<.3){const[x,z]=at((r()-.5)*o.hx,o.hz*.5*(r()<.5?1:-1));if(ok(x,z)){const y=lerp(top,y1,.6)+.9;B.at(x,y,z,2.4+r()*.8,B=>{B.quad([-.4,-.35,0],[.4,-.35,0],[.4,.35,-.25],[-.4,.35,-.25],L.plaster,0xe0ded8);B.quad([.4,-.35,0],[-.4,-.35,0],[-.4,.35,-.25],[.4,.35,-.25],L.plaster,0x9a968e)});B.box(x,y-1.4,z,.06,1.4,.06,L.metal,0x7a7670,{skip:'bt'})}}}
// Exposed downhill storeys on the Institute. Use the same 5 m triangles
// as terrain.js so the window rows stop where the bank meets each bay.
export function instituteFloors(site,coarse,f,nb,ref){
 const height=u=>{
  const [x,z]=f.at(u),a=5*Math.floor(x/5),b=5*Math.floor(z/5);
  const h=(x,z)=>bathsGrade(site,x,z,coarse(x,z));
  const s=(x-a)/5,t=(z-b)/5;
  return (1-Math.max(s,t))*h(a,b)+Math.min(s,t)*h(a+5,b+5)+
    (s>t?(s-t)*h(a+5,b):(t-s)*h(a,b+5));
 };
 const cols=[];
 for(let j=0;j<nb;j++){
  const step=f.len/nb,grade=Math.max(height((j+.25)*step),height((j+.75)*step));
  const count=Math.max(0,Math.floor((ref-grade)/3.2));
  if(cols.at(-1)?.count===count)cols.at(-1).end=j+1;
  else cols.push({start:j,end:j+1,count});
 }
 return cols;
}
function instituteBase(B,WB,G,f,q,nb,bq){
 const {F,len}=f,{lo,ref}=q;
 const wall=shade(q.col,.82),stone=0xc7b293;
 for(const {start,end,count} of instituteFloors(baths,G.coarse,f,nb,ref)){
  const a=start*len/nb,b=end*len/nb,y=ref-count*3.2;
  B.quad(F(a,lo-1),F(b,lo-1),F(b,y),F(a,y),L.ashlar,stone,{ao:[.6,.6,.95,.95]});
  if(!count)continue;
  WB.quad(F(a,y),F(b,y),F(b,ref),F(a,ref),8*count,wall,
   {uv:[start,0,end,0,end,count,start,count],em:(q.sd+.5)/255,wind:(bq+.5)/255,age:q.age});
  slab3(B,F,a,b,y-.3,.3,.16,L.concrete,stone);
 }
 slab3(B,F,0,len,ref-.28,.29,.32,L.ashlar,0xe2d7c4);
}
// The long downhill face of mapped footprint 583 sits on up to 8 m of
// exposed rubble. Suggest basement bays and a projecting stone course.
// All relief stays on the existing visual batch, beyond the playable edge.
function mirzaTrim(B,f,q){
 const {F,len}=f,{ref,top,lo}=q;
 if(f.nz>-.5)return;
 slab3(B,F,0,len,ref-.48,.49,.55,L.ashlar,0xe1cead);
 slab3(B,F,0,len,top-.33,.4,.46,L.tin,0x786453);
 if(len<18)return;
 const bays=Math.round(len/6.6),step=len/bays;
 for(let i=0;i<=bays;i++){
  const x=i*step;
  boxF(B,F,Math.max(x-.48,0),Math.min(x+.48,len),lo-1,ref-lo+.52,0,.44,L.ashlar,0xc9ac8c);
  if(i===bays)break;
  const a=x+step*.5-1.1;
  B.card(F(a,ref-3.4,.12),F(a+2.2,ref-3.4,.12),F(a+2.2,ref-1.8,.12),F(a,ref-1.8,.12),L.window,0x746e68);
  slab3(B,F,a-.25,a+2.45,ref-3.65,.27,.25,L.ashlar,0xcbb69c)
 }
}
// The existing cobbled road projects almost edge-on from the baths.
// Continue its downhill shoulder into the slope rather than floating a rail.
function mirzaEdge(B,a,b){
 const point=([x,y,z],dy)=>[x,y+dy,z];
 B.quad(point(a,-3),point(a,.65),point(b,.65),point(b,-3),L.rubble,0xcda986,{ao:[.55,1,1,.55]});
 B.beam(point(a,.72),point(b,.72),.45,.2,L.ashlar,0xecd5b4)
}
// The mapped eight-storey hotel is central to the overlook. Draw its
// long elevations in bays, carrying the lintel around all four sides.
function hotelTrim(B,f,nb,ref,top){
 const F=f.F,fh=(top-ref)/8;
 slab3(B,F,0,f.len,top-.32,.35,.38,L.tin,0x77685d);
 slab3(B,F,0,f.len,top-fh-.18,.24,.28,L.plaster,0xe6d7bf);
 if(f.len<24)return;
 for(let j=3;j<nb-1;j+=3){
  const x=f.len*j/nb;
  boxF(B,F,x-.29,x+.29,ref+fh,top-ref-2*fh-.18,0,.29,L.ashlar,0xc6b4a1)
 }
}
export function far(G,mats,scene){const B=new Batch({chunk:175,name:'far-'}),WB=new Batch({chunk:230,name:'far-wall-'}),river=riverPoly(G.geo),Y=G.coarse;let n=0;
 {const S=specs(G,river),see=sight(G,S),info=G.farInfo={buildings:S.length,relief:0};
  for(const q of S){const{b,P,ref,top,lo,nf}=q;q.near=survey&&eastBank(...b.c)?Infinity:see.near(...b.c);const roofSeen=q.near<230&&see.seen(b.c[0],top+1,b.c[1]),tier=q.near<130&&roofSeen?2:roofSeen?1:0;let any=false;
   for(let i=0;i<P.length;i++){const f=face(P[i],P[(i+1)%P.length]);if(!(f.len>.3))continue;const F=f.F,mid=f.at(f.len/2,.8),party=!!G.bldAt(...mid)||f.len<9&&!q.h&&hash(b.id,i,2)<.10,st=f.len<1.7||party?4:q.st,nb=Math.max(1,Math.round(f.len/q.want)),bw=Math.min(9.9,f.len/nb),bq=Math.floor(bw*25.5+.5),shop=!q.h&&st<3&&b.A>60&&f.len>5&&hash(b.id,4)<.45&&G.geo.roads.length>0&&hash(b.id,i,5)<.6;
    if(baths&&b.id===1352&&Math.hypot(b.c[0]+126.3,b.c[1]-275.73)<1)instituteBase(B,WB,G,f,q,nb,bq);
    else B.quad(F(0,lo-1),F(f.len,lo-1),F(f.len,ref),F(0,ref),L.rubble,0xd8c8b4,{ao:[.6,.6,.9,.9]});
    WB.quad(F(0,ref),F(f.len,ref),F(f.len,top),F(0,top),st+8*nf,shade(q.col,.95+hash(b.id,i,7)*.1),{uv:[0,0,nb,0,nb,nf,0,nf],em:(q.sd+.5)/255,wind:(bq+.5)/255,streak:((shop?1:0)+q.fl+.5)/255,age:q.age});
    if(b.id===583&&Math.hypot(b.c[0]-27.54,b.c[1]-220.88)<1)mirzaTrim(B,f,q);
    if(hotel(b))hotelTrim(B,f,nb,ref,top);
    if(q.near<120&&st!==4&&f.len>2.2&&see.seen(...(p=>[p[0],top-1,p[1]])(f.at(f.len/2,.5)),f.nx,f.nz)){relief(B,q,f,i,nb,bq/25.5,shop);info.relief++;any=true}}
   // The Transfiguration church roof spans the recesses in its cross-shaped walls.
   const y1=roof(B,null,P,top,q.flat?[L.concrete,0xc8bca8]:q.roof,{seed:b.id,soffit:any||(b.id===538&&q.h),wall:q.col,flat:q.flat,over:.5});if(tier||hotel(b))rooftop(B,G,q,y1,tier||1);n++}}
 // river surface
 {const p=river.filter(q=>Math.abs(q[0])<430&&Math.abs(q[1])<430),s=new THREE.ShapeGeometry(new THREE.Shape(river.map(q=>new THREE.Vector2(q[0],-q[1]))));s.rotateX(-Math.PI/2);const a=s.attributes.position,u=s.attributes.uv;for(let i=0;i<a.count;i++){a.setY(i,RIVER_Y);u.setXY(i,a.getX(i)*.1-a.getZ(i)*.05,-a.getX(i)*.05)}const m=new THREE.Mesh(s,mats.water({quay:survey,scale:.35,flow:.018,amp:1.5,foam:.92,far:'420.,40.',deep:'vec3(.048,.066,.046)'}));m.name='w:river';m.receiveShadow=false;scene.add(m);G.riverMesh=m}
 // embankment wall on the town side, rock on the Metekhi side
 {const D=densify([...river,river[0]],7),sg=area(river)>0?1:-1;for(let i=0;i<D.length-1;i++){const a=D[i],b=D[i+1];if(Math.abs(a[0]-AX)>345||Math.abs(a[1]-AZ)>345)continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;const ox=(b[1]-a[1])/l*sg,oz=-(b[0]-a[0])/l*sg;const north=(a[0]>-60&&a[1]<-181&&a[0]<(survey?260:110)&&a[1]>-290);const g=p=>Math.max(Y(p[0]+ox*7,p[1]+oz*7),-9.5)+.4,ya=g(a),yb=g(b),q=[a,b];if(north||G.quay&&a[0]>=-50&&a[0]<130&&a[1]>=-181&&a[1]<-120)continue;const A=[a[0],-18,a[1]],Bb=[b[0],-18,b[1]],T=[b[0],yb,b[1]],S=[a[0],ya,a[1]],o={ao:[.55,.55,1,1]};const v=sg>0?[A,Bb,T,S]:[Bb,A,S,T];const lean=1.2;for(const w of v)if(w[1]>-17){w[0]+=ox*lean;w[2]+=oz*lean}B.quad(...v,L.ashlar,0xd8c8ae,o);const e=[S,T,[b[0]+ox*9,yb-.3,b[1]+oz*9],[a[0]+ox*9,ya-.3,a[1]+oz*9]];if(sg<0)B.quad(e[1],e[0],e[3],e[2],L.pavers,0xffffff);else B.quad(...e,L.pavers,0xffffff);B.beam([S[0],ya+.5,S[2]],[T[0],yb+.5,T[2]],.5,1,L.ashlar,0xe8dcc4)}}
 if(!MAP.elsewhere){metekhi(G,B,river);bridge(G,B)}
 // avenue strips
 for(const r of G.geo.roads){if(!['trunk','primary','secondary','residential'].includes(r.cls)||r.pts.every(p=>Math.abs(p[0]-AX)>340||Math.abs(p[1]-AZ)>340))continue;const hw=r.cls==='residential'?3:6.5,D=densify(r.pts,8);let pv=null;for(let i=0;i<D.length;i++){const a=D[Math.max(0,i-1)],b=D[Math.min(D.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*hw,nz=(b[0]-a[0])/l*hw,p=D[i];if(Math.abs(p[0])>340||Math.abs(p[1])>340||extended(...p)||G.inFine(...p)||inside(river,...p)){pv=null;continue}const y=(x,z)=>bathsGrade(baths,x,z,grade(G,x,z))+.22,L0=[p[0]+nx,Math.max(y(p[0]+nx,p[1]+nz),y(...p)-.3),p[1]+nz],R0=[p[0]-nx,Math.max(y(p[0]-nx,p[1]-nz),y(...p)-.3),p[1]-nz];if(pv&&!prisonOverlap(sites,[pv[0],L0,R0,pv[1]],2)){
    B.quad(pv[0],L0,R0,pv[1],r.cls==='residential'?L.cobble:L.asphalt,0xffffff,{});
    if(r.name==='Mirza Shapi Street'&&p[0]>=-31&&p[0]<=38&&p[1]>175&&p[1]<225)mirzaEdge(B,pv[1],R0)
   }
   pv=[L0,R0]}}
 B.kind='cutout';const R=rng(77);for(let i=0;i<620;i++){const x=AX+(R()-.5)*660,z=AZ+(R()-.5)*660;if(extended(x,z)||G.inFine(x,z)||inside(river,x,z)||G.bldAt(x,z))continue;if(polyDist(river,x,z)<6)continue;const hill=z>150||x<-200;if(!hill&&R()<.55)continue;const y=bathsGrade(baths,x,z,grade(G,x,z)),cy=R()<.35,h=cy?8+R()*5:5+R()*4,w=cy?1.6:h*.95;for(let k=0;k<2;k++){const a=k*1.57+R(),c=Math.cos(a)*w,s=Math.sin(a)*w,tint=shade(0xe8f0d8,.8+R()*.3);if(baths&&prisonOverlap(sites,[[x-c,z-s],[x+c,z+s]]))continue;B.quad([x-c,y-.3,z-s],[x+c,y-.3,z+s],[x+c,y+h,z+s],[x-c,y+h,z-s],cy?L.cypress:L.leaves,tint,{uv:[0,0,1,0,1,1,0,1]})}}B.kind='opaque';
 if(base)quarryBank(B,G,base);
 G.farTris=B.tris()+WB.tris();B.build(scene,mats,{shadow:false});for(const m of WB.build(scene,mats,{shadow:false}))m.material=mats.farWall}

function bridge(G,B){// Metekhi bridge: broad concrete arch span over the river, from the mapped roads
 const a=[-84,-236],b=[-22,-272],f=face(a,b),y=-3.2;
 if(survey)dressBridge(G,B,f,y);
 B.quad(f.F(-14,y,9),f.F(f.len+14,y,9),f.F(f.len+14,y,-9),f.F(-14,y,-9),L.asphalt,0xffffff);for(const s of[9,-9]){const F=(u,yy,d=0)=>s>0?f.F(u,yy,s+d):f.F(f.len-u,yy,s-d);const n=16;for(let i=0;i<n;i++){const u=t=>-6+(f.len+12)*t/n,h=t=>y-1.2-(survey?3.25:6.5)*Math.pow(Math.abs(t/n*2-1),2.2);B.quad(F(u(i),h(i)),F(u(i+1),h(i+1)),F(u(i+1),y),F(u(i),y),L.concrete,0xe8dfcf);B.quad(F(u(i+1),h(i+1)),F(u(i),h(i)),F(u(i),h(i),-18),F(u(i+1),h(i+1),-18),L.concrete,0x8a8478)}band(B,F,-14,f.len+14,y,.95,.05,L.ashlar,0xf0e6d4)}}

// Cross-in-square stone church, apses towards local +x, about 24 m to the cross. `s` scales it.
export function oldChurch(B,x,y,z,ry,s=1){
 const A=L.ashlar,c0=0xd9c6a4,c1=0xeadcc0;B.at(x,y,z,ry,B=>{const near=B.M;if(s!==1)B.M=(a,b,c)=>near(a*s,b*s,c*s);const w=(p,q,h,n,win=1)=>{const f=face(p,q),bw=f.len/n;for(let k=0;k<n;k++)archBay(B,f.F,k*bw,(k+1)*bw,-1,h,{w:win&&k===(n>>1)?1:bw*.62,b:win&&k===(n>>1)?h*.42:.8,spring:h*.66,k:1,d:.22,lay:A,col:c0,back:win&&k===(n>>1)?L.window:A,backCol:win&&k===(n>>1)?0xffffff:shade(c0,.86),backUV:!!(win&&k===(n>>1)),trim:A,trimCol:c1,tw:.2,n:4});band(B,f.F,0,f.len,h-.3,.35,.25,A,c1)};
  const X=9.2,Z=7.6,h=8.2,H=11,hw=3.6;w([-X,Z],[X,Z],h,5);w([X,-Z],[-X,-Z],h,5);w([-X,-Z],[-X,Z],h,3);w([X,Z],[X,-Z],h,3);for(let j=-1;j<=1;j++){const r=j?1.9:2.6,zc=j*4.9;for(let k=0;k<5;k++){const a0=-1.57+k/5*3.1416,a1=a0+.6283,p=[X+Math.cos(a1)*r,zc+Math.sin(a1)*r],q=[X+Math.cos(a0)*r,zc+Math.sin(a0)*r],f=face(p,q);B.quad(f.F(0,-1),f.F(f.len,-1),f.F(f.len,h-1),f.F(0,h-1),A,k%2?c0:c1);B.quad([p[0],h-1,p[1]],[q[0],h-1,q[1]],[X,h+.8,zc],[X,h+.8,zc],L.shingle,0xb8a890)}}
  const gable=(ax)=>{const e=ax?X:Z,P=(u,y,v)=>ax?[v,y,u]:[u,y,v];for(const s of[1,-1]){const p=ax?[s*(e+.4),s*hw]:[-s*hw,s*(e+.4)],q=ax?[s*(e+.4),-s*hw]:[s*hw,s*(e+.4)],f=face(p,q);archBay(B,f.F,0,f.len,0,H,{w:1.1,b:4,spring:7.6,k:1,d:.3,lay:A,col:c0,back:L.window,trim:A,trimCol:c1,tw:.35,n:5});B.tri(f.F(0,H),f.F(f.len,H),f.F(f.len/2,H+2.6),A,c0);for(const t of[1,-1]){const a=f.F(t>0?f.len:0,h-1,0),b=f.F(t>0?f.len:0,h-1,-e),c=f.F(t>0?f.len:0,H,-e),d=f.F(t>0?f.len:0,H,0);t>0?B.quad(a,b,c,d,A,c0):B.quad(b,a,d,c,A,c0);const r0=f.F(t>0?f.len+.5:-.5,H-.2,.5),r1=f.F(t>0?f.len+.5:-.5,H-.2,-e),r2=f.F(f.len/2,H+2.6,-e),r3=f.F(f.len/2,H+2.6,.5);t>0?B.quad(r0,r1,r2,r3,L.shingle,0xb8a890):B.quad(r1,r0,r3,r2,L.shingle,0xb8a890)}}};gable(true);gable(false);
  B.quad([-X-.4,h,Z+.4],[X+.4,h,Z+.4],[X,h+1.9,hw],[-X,h+1.9,hw],L.shingle,0xb8a890);B.quad([X+.4,h,-Z-.4],[-X-.4,h,-Z-.4],[-X,h+1.9,-hw],[X,h+1.9,-hw],L.shingle,0xb8a890);
  const r=3.1,n=12,yb=H+1.4;B.box(0,H-1,0,6.6,2.6,6.6,A,c0);for(let k=0;k<n;k++){const a0=k/n*6.283,a1=(k+1)/n*6.283,p=[Math.cos(a1)*r,Math.sin(a1)*r],q=[Math.cos(a0)*r,Math.sin(a0)*r],f=face(p,q);archBay(B,f.F,0,f.len,yb,yb+6,{w:.65,b:yb+1.6,spring:yb+4.4,k:1,d:.2,lay:A,col:c0,back:k%3?A:L.window,backCol:k%3?shade(c0,.85):0xffffff,trim:A,trimCol:c1,tw:.2,n:4});band(B,f.F,0,f.len,yb+5.7,.35,.22,A,c1);const R2=r+.4,Q=(a,q2,y)=>[Math.cos(a)*q2,y,Math.sin(a)*q2];B.quad(Q(a1,R2,yb+6),Q(a0,R2,yb+6),Q(a0,.1,yb+11),Q(a1,.1,yb+11),L.shingle,shade(0xb8a890,k%2?1:.92))}B.box(0,yb+11,0,.12,1.7,.12,L.metal,0xe0b860);B.box(0,yb+11.9,0,.9,.12,.12,L.metal,0xe0b860,{skip:''});B.M=near})}

function metekhi(G,B,river){const Y=(x,z)=>G.coarse(x,z),top=2.2;const poly=[[-24,-238],[-14,-222],[-2,-207],[8,-201],[24,-200],[44,-200],[70,-199],[100,-200],[112,-206],[104,-222],[70,-236],[40,-250],[0,-256],[-18,-250]];
 // layered cliff under the church, overhanging the river
 const D=densify(poly,3.2);const ring=(k,p,i)=>{const c=[36,-226],dx=p[0]-c[0],dz=p[1]-c[1],l=Math.hypot(dx,dz),nn=(vnoise(p[0]*.21+k*3,p[1]*.21,k)-.5)*4.2+(vnoise(p[0]*.6,p[1]*.6+k*7,9)-.5)*1.8,o=[3.6,2.4,2.8,1.2,.6,-.6][k]+nn*(k===5?.4:1);return[p[0]+dx/l*o,[-17,-12.5,-9,-5,-1,top][k]+(k&&k<5?nn*.35:0),p[1]+dz/l*o]};const cw=area(poly)>0;
 if(survey)cliffFace(B,D.map(p=>{const r=ring(5,p);return[r[0],r[2]]}),river);
 else for(let i=0;i<D.length-1;i++)for(let k=0;k<5;k++){const a=ring(k,D[i]),b=ring(k,D[i+1]),c=ring(k+1,D[i+1]),d=ring(k+1,D[i]);const o={ao:[.7+.06*k,.7+.06*k,.76+.05*k,.76+.05*k]};cw?B.quad(b,a,d,c,L.rock,0xf0dcc0,o):B.quad(a,b,c,d,L.rock,0xf0dcc0,o)}
 B.poly(D.map(p=>{const r=ring(5,p);return[r[0],r[2]]}),top,L.grass,0xe8e4c8);
 // low wall along the edge
 for(let i=0;i<D.length-1;i++){const a=ring(5,D[i]),b=ring(5,D[i+1]);if(a[2]<-228)continue;B.beam([a[0],top+.5,a[2]],[b[0],top+.5,b[2]],.6,1.1,L.rubble,0xe8d8bc)}
 // church of the Assumption: cross-in-square, faceted apses to the east, drum and cone
 oldChurch(B,33,top,-220,-.07);
 // King Vakhtang on horseback beside the church, simplified silhouette
 B.at(6,top,-214,.9,B=>{const m=L.metal,c=0x5a6a5e;B.box(0,0,0,3.4,3.6,2,L.ashlar,0xcdbb9a);B.box(0,5.4,0,2.7,1.1,.9,m,c,{skip:''});for(const[x,z]of[[1.1,.28],[1.1,-.28],[-1.1,.28],[-1.1,-.28]])B.beam([x,5.5,z],[x+(x>0&&z>0?.35:0),3.6,z],.24,.26,m,c);B.beam([1.2,6.1,0],[1.95,7.3,0],.42,.6,m,c,{caps:1});B.beam([1.8,7.3,0],[2.5,6.95,0],.32,.36,m,c,{caps:1});B.beam([-1.3,6.2,0],[-1.9,5,0],.2,.24,m,c,{caps:1});B.beam([0,6.3,0],[0,7.7,0],.5,.7,m,c,{caps:1});B.lathe(0,7.7,0,[[.16,0],[.27,.2],[.24,.45],[0,.6]],8,m,c);B.beam([.1,7.5,.3],[.9,8.7,.4],.18,.18,m,c,{caps:1})})}
