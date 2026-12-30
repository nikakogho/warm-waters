// Named buildings: the sulphur baths with their domes, Chreli Abano, Juma Mosque.
import {bathKerb,stairWear} from './bath-kerb.js';
import {bathsPassage} from './baths-passage.js';
import {linenHatch} from './baths-linen.js';
import {L,SIGN} from './textures.js';
import {shade} from './batch.js';
import {area,offset,inside,polyDist,hash,lerp,clamp,obb,centroid} from './geo.js';
import {face,archBay,band,bathDome,smallDome,flight,sign} from './arch.js';
import {ccw,house,wallCell,roof} from './buildings.js';
export const CUSTOM=new Set([600,603,605,620,621,623,625,1307,1343]);
const BATH5=[[6.3,-47.5],[4.5,-34.9],[4,-35],[2.6,-24.1],[1.2,-24.2],[.9,-21.6],[7.5,-21.1],[7.4,-19.6],[29.6,-17.6],[33.7,-46.4],[33.4,-44.2]];
const extent=(G,P)=>{let hi=-1e9,lo=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];for(let t=0;t<1;t+=.2){const y=G.heightAt(lerp(a[0],b[0],t),lerp(a[1],b[1],t));hi=Math.max(hi,y);lo=Math.min(lo,y)}}return[lo,hi]};
export function prepare(G){const by=id=>G.blds.find(b=>b.id===id),deck=(P,y)=>G.decks.push({in:(x,z)=>inside(P,x,z),y});
 G.by=by;const R=by(621).poly,E=by(623).poly;const yr=G.yRoyal=Math.max(3.1,G.heightAt(3,8)+2),ye=G.yErekle=Math.max(4.3,G.heightAt(2.6,34)+2);deck(R,yr);deck(E,ye);
 G.houseOpts={628:{floors:2,bal:0,flat:false},654:{floors:2,flat:true,noBal:true,ph:.36},651:{floors:2},632:{floors:2},653:{floors:2},
  // the house you can enter, at the south post: two rooms, a front door on the lane, a back door to the south
  622:{enter:{back:5,door:'inner',part:[[7.3,50.62],[13.9,50.62],4.3,1.25],put:K=>{K.table(9.1,53.5,.12);K.chair(9.1,54.5,3.1);K.chair(8.1,53.2,1.3);K.rug(9.3,53.5,0,2.2,2.6);K.stove(13.2,51.1,-Math.PI/2,2.7);K.shelf(13.2,54.2,-Math.PI/2);K.picture(9.4,1.45,50.72,0,.7,.5,0x5a7a8a);K.lamp(9.3,53.4,K.y+2.78);K.bed(13.7,47.95,0);K.cupboard(11.9,47.25,0);K.rug(10.4,48.7,Math.PI/2,1.4,2.2);K.lamp(10.5,48.7,K.y+2.78);K.picture(9.3,1.4,50.52,Math.PI,.5,.65,0x8a5a3a);K.chair(8.2,47.7,.5);K.put('wicker_basket_01',7.9,K.y,55.6,1,1.2);K.put('potted_plant_02',12.9,K.y,55.6,1,.8)}}}};
 G.TOWER={x:-22.5,z:-14.5,h:4.3};G.TOWER.y=G.heightAt(-22.5,-14.5)+4.3;G.decks.push({in:(x,z)=>Math.abs(x-G.TOWER.x)<1.4&&Math.abs(z-G.TOWER.z)<1.4,y:G.TOWER.y});
 G.spots={sniper:[6.4,41.5],roofA:[12.5,3],roofB:[25,12],roofAmmo:[24.4,-7],roofIntel:[25.3,3.5]};
 // steps down into the stream channel on the quiet side of each bridge
 G.climbs.length=0}

// Low brick bath house: arcaded walls, walkable terrace roof, packed domes
function bath(G,B,C,P,y,{seed=1,sizes=[2.7,1.9,1.25],gap=1.5,keep=[],door,sig,kerb=.42,lay=L.brick,col=0xf2dccb,gaps=[]}={}){P=ccw(P);const[lo]=extent(G,P);
 for(let i=0;i<P.length;i++){const f=face(P[i],P[(i+1)%P.length]);if(f.len<.3)continue;const{F,len,at}=f,g0=Math.min(G.heightAt(...at(0,.5)),G.heightAt(...at(len,.5)),G.heightAt(...at(len/2,.5)))-.5,party=G.bldAt(...at(len/2,.8));const n=party?0:Math.floor(len/3.1),h=y-(g0+.5);
  if(n&&h>1.7){const w=len/n;for(let k=0;k<n;k++){const u=k*w,gy=G.heightAt(...at(u+w/2,.5)),isD=door&&door[0]===i&&door[1]===k,top=y-gy;const ww=isD?1.35:Math.min(1.7,w*.55),sp=gy+Math.max(.5,top-.55-ww*.5);archBay(B,F,u,u+w,g0,y,{w:ww,b:isD?gy:gy+.35,spring:sp,k:1.0,d:isD?.5:.22,lay,col,back:isD?L.door:hash(i*7+k,seed)>.55?L.window:L.brick,backCol:isD?0x9ab0a8:hash(i*7+k,seed)>.55?0xffffff:shade(col,.72),backUV:isD||hash(i*7+k,seed)>.55,trim:L.brick,trimCol:0xffe8d6,tw:.2,n:4})}}else B.quad(F(0,g0),F(len,g0),F(len,y),F(0,y),lay,col,{ao:[.6,.6,1,1]});
  band(B,F,0,len,y-.2,.2,.1,L.brick,0xffe6d2);C.quad('brick',F(0,g0),F(len,g0),F(len,y),F(0,y));
  const open=gaps.filter(q=>q.i===i);const parts=[];let u=0;for(const o of open){parts.push([u,o.a]);u=o.b}parts.push([u,len]);if(!party)for(const[a,b]of parts){if(b-a<.1)continue;const q=(d0,d1,ya,yb,r)=>{const v=[F(a,ya,d0),F(b,ya,d0),F(b,yb,d1),F(a,yb,d1)];if(r)v.reverse();B.quad(...v,L.brick,0xf4dccb)};q(.05,.05,y,y+kerb);q(-.3,-.3,y,y+kerb,1);B.quad(F(a,y+kerb,.08),F(b,y+kerb,.08),F(b,y+kerb,-.33),F(a,y+kerb,-.33),L.ashlar,0xf4ead8);C.quad('brick',F(a,y,0),F(b,y,0),F(b,y+kerb,0),F(a,y+kerb,0));C.quad('brick',F(a,y+kerb,0),F(b,y+kerb,0),F(b,y+kerb,-.3),F(a,y+kerb,-.3));C.quad('brick',F(a,y,-.3),F(b,y,-.3),F(b,y+kerb,-.3),F(a,y+kerb,-.3))}
  if(sig&&sig.i===i)sign(B,F,sig.u,y+(sig.dy??-.1),sig.w||2.2,sig.w||2.2,sig.cell,.16)}
 B.poly(P,y,L.pavers,0xe8cdb8);C.poly('brick',P,y);G.decks.push({in:(x,z)=>inside(P,x,z),y});
 const xs=P.map(p=>p[0]),zs=P.map(p=>p[1]),D=[];for(const r of sizes)for(let z=Math.min(...zs);z<Math.max(...zs);z+=.6)for(let x=Math.min(...xs);x<Math.max(...xs);x+=.6){if(!inside(P,x,z)||polyDist(P,x,z)<r*1.1+1.35||D.some(d=>Math.hypot(d[0]-x,d[1]-z)<(d[2]+r)*1.1+gap)||keep.some(k=>Math.hypot(k[0]-x,k[1]-z)<r*1.1+(k[2]||1.2)))continue;D.push([x,z,r])}
 D.forEach((d,i)=>bathDome(B,C,d[0],y,d[1],d[2],i+seed));(G.domes||(G.domes=[])).push(...D.map(d=>[...d,y]));return D}

function chreli(G,B,C){const b=G.by(625),P=ccw(b.poly),S=[5.6,91.7],N=[-5.1,58.9],W=[-15.5,62.1],f=face(S,N),g=y=>y;const gy=Math.min(...[2,10,17,25,33].map(u=>G.heightAt(...f.at(u,1)))),y0=gy-.6,ym=G.heightAt(...f.at(17,1.2)),yT=ym+6.6,yR=ym+5.6,T=L.tileBlue,TB=L.tileBand;b.eave=yR;
 // plain brick body
 for(let i=0;i<P.length;i++){const e=face(P[i],P[(i+1)%P.length]);if(e.len<.2)continue;const mid=e.at(e.len/2);const main=Math.hypot(P[i][0]-S[0],P[i][1]-S[1])<.3||Math.hypot(P[i][0]-N[0],P[i][1]-N[1])<.3;C.quad('brick',e.F(0,y0-3),e.F(e.len,y0-3),e.F(e.len,yT),e.F(0,yT));if(main)continue;const n=Math.floor(e.len/3.2),base=Math.min(G.heightAt(...e.at(0,.5)),G.heightAt(...e.at(e.len,.5)))-.6;if(!n)B.quad(e.F(0,base),e.F(e.len,base),e.F(e.len,yR),e.F(0,yR),L.brick,0xf0dac8,{ao:[.6,.6,1,1]});for(let k=0;k<n;k++){const w=e.len/n,gg=G.heightAt(...e.at((k+.5)*w,.6));archBay(B,e.F,k*w,(k+1)*w,base,yR,{w:1.3,b:Math.min(gg+1.5,yR-2.4),spring:Math.min(gg+3.2,yR-1.4),k:1.3,d:.25,lay:L.brick,col:0xf0dac8,back:L.window,trim:T,trimCol:0xffffff,tw:.22,n:4})}band(B,e.F,0,e.len,yR-.3,.3,.14,TB,0xffffff,{uvTile:1.2});band(B,e.F,0,e.len,yR,.5,.05,L.brick,0xf0dac8)}
 B.poly(P,yR,L.pavers,0xe0c8b4);C.poly('brick',P,yR);
 const merlon=(F,u0,u1,y,s=.62)=>{const n=Math.max(1,Math.round((u1-u0)/s)),w=(u1-u0)/n;for(let i=0;i<n;i++){const a=u0+i*w+.05,c=a+w-.1,m=(a+c)/2;for(const[d,r]of[[.02,0],[-.18,1]]){const lo=[F(a,y,d),F(c,y,d),F(c,y+.38,d),F(a,y+.38,d)],hi=[F(a,y+.38,d),F(c,y+.38,d),F(m,y+.8,d),F(m,y+.8,d)];if(r){lo.reverse();hi.splice(0,4,F(c,y+.38,d),F(a,y+.38,d),F(m,y+.8,d),F(m,y+.8,d))}const o={uv:[.05,.05,.35,.05,.35,.3,.05,.3]};B.quad(...lo,T,0xffffff,o);B.quad(...hi,T,0xffffff,{uv:[.05,.3,.35,.3,.2,.45,.2,.45]})}}};
 // tiled wing: pointed niches with a tile tympanum and window
 const wing=(F,u0,u1,n,at)=>{const w=(u1-u0)/n;for(let k=0;k<n;k++){const a=u0+k*w,c=a+w,m=(a+c)/2;archBay(B,F,a,c,ym+.9,yT-.9,{w:w*.66,b:ym+1.05,spring:ym+3.5,k:1.35,d:.5,lay:T,uvm:1.6,back:k%2?L.tileBlue:L.brick,backCol:k%2?0xe8f4f4:0xffe6d0,backUV:false,rev:TB,trim:TB,trimCol:0xffffff,tw:.2,n:7});
   archBay(B,(u,y,d=0)=>F(u,y,d-.32),m-w*.26,m+w*.26,ym+1.05,ym+3.7,{w:w*.34,b:ym+1.5,spring:ym+2.7,k:1.2,d:.12,lay:L.plaster,col:0xe4d8c0,back:L.window,backCol:0xffffff,trim:TB,tw:.1,n:4});
   band(B,F,a-.14,a+.14,ym+.9,yT-1.8-ym,.1,TB,0xffffff)}band(B,F,u1-.14,u1+.0,ym+.9,yT-1.8-ym,.1,TB);
  B.quad(F(u0,y0),F(u1,y0),F(u1,ym+.9),F(u0,ym+.9),L.ashlar,0xe8d8c0,{ao:[.6,.6,1,1]});band(B,F,u0,u1,ym+.78,.16,.1,L.ashlar,0xf4e8d4);band(B,F,u0,u1,yT-.9,.75,.08,TB,0xffffff,{uvTile:1.5});band(B,F,u0,u1,yT-.15,.15,.18,L.ashlar,0xf4e8d4);merlon(F,u0,u1,yT);B.quad(F(u1,yR,-.2),F(u0,yR,-.2),F(u0,yT,-.2),F(u1,yT,-.2),L.brick,0xe8d0c0);B.quad(F(u0,yT,.0),F(u1,yT,0),F(u1,yT,-.2),F(u0,yT,-.2),L.ashlar,0xffffff)};
 const c=17.2,hw=3.9,F=f.F;wing(F,0,c-hw,3);wing(F,c+hw,f.len,3);{const e=face(N,W);wing(e.F,0,e.len,3)}
 // pishtaq: tall framed portal with a deep pointed iwan
 const yP=ym+9.8,d=.75,G2=(u,y,q=0)=>F(u,y,q+d);archBay(B,G2,c-hw,c+hw,y0,yP,{w:4.9,b:ym+.05,spring:ym+4.4,k:1.32,d:2.4,lay:T,uvm:1.6,back:null,rev:T,revCol:0xffffff,trim:TB,tw:.34,n:10});
 for(const s of[-1,1]){const u=c+s*hw,q=[F(u,y0,0),F(u,y0,d),F(u,yP,d),F(u,yP,0)];if(s>0)q.reverse();B.quad(...q,T,0xffffff);band(B,G2,s<0?c-hw:c+hw-.5,s<0?c-hw+.5:c+hw,ym+1,yP-ym-1.9,.08,TB,0xffffff)}
 band(B,G2,c-hw,c+hw,y0,ym-y0+.95,.06,L.ashlar,0xf0e2cc);band(B,G2,c-hw,c+hw,yP-.95,.8,.1,TB,0xffffff,{uvTile:1.6});band(B,G2,c-hw,c+hw,yP-.15,.18,.2,L.ashlar,0xf4e8d4);merlon(G2,c-hw,c+hw,yP+.03);B.quad(F(c+hw,yR,-.3),F(c-hw,yR,-.3),F(c-hw,yP,-.3),F(c+hw,yP,-.3),L.brick,0xe8d0c0);B.quad(G2(c-hw,yP),G2(c+hw,yP),F(c+hw,yP,-.3),F(c-hw,yP,-.3),L.ashlar,0xffffff);for(const s of[-1,1]){const q=[F(c+s*hw,yR,-.3),F(c+s*hw,yR,.2),F(c+s*hw,yP,.2),F(c+s*hw,yP,-.3)];if(s>0)q.reverse();B.quad(...q,T,0xffffff)}
 // iwan back wall with door, honeycomb hood hinted by stepped tile arches
 const G3=(u,y,q=0)=>F(u,y,q-1.62);archBay(B,G3,c-2.6,c+2.6,ym-.2,yP-1,{w:1.7,b:ym,spring:ym+2.3,k:1.25,d:.3,lay:T,uvm:1.6,back:L.door,backCol:0x9fc4c0,rev:TB,trim:TB,tw:.26,n:6});for(let i=0;i<3;i++)archBay(B,(u,y,q=0)=>F(u,y,q-.4-i*.4),c-2.45,c+2.45,ym+4.4,ym+8.2,{w:4.5-i*.5,b:ym+4.4,spring:ym+4.4-i*.1,k:1.3,d:.4,lay:i%2?TB:T,uvm:1.2,back:null,n:8});B.quad(F(c-2.45,ym+.03,d),F(c+2.45,ym+.03,d),F(c+2.45,ym+.03,-1.7),F(c-2.45,ym+.03,-1.7),L.pavers,0xffffff);sign(B,F,c,ym+3.75,1.15,1.15,SIGN.chreli,-1.5,{board:false});
 // slender tiled towers
 const tower=(u,q,r,h,y)=>{const p=F(u,0,q);B.lathe(p[0],y,p[2],[[r*1.25,0],[r*1.25,1.1],[r,1.25],[r,h*.42]],10,L.tileBlue,0xffffff);B.lathe(p[0],y+h*.42,p[2],[[r*1.12,0],[r*1.12,.5],[r*.94,.52],[r*.94,h*.36]],10,TB,0xffffff);B.lathe(p[0],y+h*.78,p[2],[[r*.94,0],[r*1.45,.25],[r*1.45,.5]],10,L.ashlar,0xf4e8d4);for(let i=0;i<6;i++){const a=i/6*6.283;B.box(p[0]+Math.cos(a)*r*1.1,y+h*.78+.5,p[2]+Math.sin(a)*r*1.1,.12,.9,.12,L.tileBand,0xffffff,{ry:-a,skip:'bt'})}B.lathe(p[0],y+h*.78+1.4,p[2],[[r*1.4,0],[r*1.4,.14]],10,L.ashlar,0xf4e8d4);smallDome(B,p[0],y+h*.78+1.5,p[2],r*1.12,r*1.7,L.tileBlue,0x9fe0e4,10)};
 tower(c-hw-.1,.75,.5,12.6,ym-.3);tower(c+hw+.1,.75,.5,12.6,ym-.3);tower(.2,.1,.42,8.6,ym-.3);tower(f.len-.1,.1,.42,8.6,ym-.3);{const e=face(N,W),p=e.F(e.len,0,0);B.lathe(p[0],ym-.6,p[2],[[.5,0],[.5,8.2]],10,L.brick,0xf0dac8);smallDome(B,p[0],ym+7.6,p[2],.55,.8,L.tileBlue,0x9fe0e4,10)}
 {const a=f.at(c-hw,d),e=f.at(c-2.5,d),h=f.at(c+2.5,d),i=f.at(c+hw,d);C.quad('brick',F(c-hw,y0,d),F(c-2.45,y0,d),F(c-2.45,yP,d),F(c-hw,yP,d));C.quad('brick',F(c+2.45,y0,d),F(c+hw,y0,d),F(c+hw,yP,d),F(c+2.45,yP,d));for(const s of[-1,1])C.quad('brick',F(c+s*hw,y0,0),F(c+s*hw,y0,d),F(c+s*hw,yP,d),F(c+s*hw,yP,0))}
 // roof domes
 for(const[x,z,r]of[[-10,66.5,2.3],[-7.4,74.5,2.6],[-5,83.5,2.6],[-2.6,92.5,2.7],[-2.2,101.5,2.4],[-7.5,97,1.7],[-9.2,82,1.3],[-1.9,77.4,1.1]])if(inside(P,x,z))bathDome(B,C,x,yR,z,r,(x*3|0)&7)}

function mosque(G,B,C){const b=G.by(1343),P=ccw(b.poly),[lo,hi]=extent(G,P),yg=lerp(lo,hi,.6),top=yg+8.2;b.eave=top;const br=0xf0c8b4,lt=0xffe4cc;
 for(let i=0;i<P.length;i++){const f=face(P[i],P[(i+1)%P.length]);if(f.len<.2)continue;const{F,len}=f,base=Math.min(G.heightAt(...f.at(0,.5)),G.heightAt(...f.at(len,.5)),G.heightAt(...f.at(len/2,.5)))-.6,n=len>3?Math.max(1,Math.round(len/3.4)):0;C.quad('brick',F(0,base),F(len,base),F(len,top),F(0,top));
  if(!n)B.quad(F(0,base),F(len,base),F(len,top),F(0,top),L.brick,br,{ao:[.6,.6,1,1]});for(let k=0;k<n;k++){const w=len/n,a=k*w,e=a+w,gg=G.heightAt(...f.at(a+w/2,.6)),mid=Math.max(yg+1,gg+.2);archBay(B,F,a,e,mid+2.2,top,{w:1.35,b:mid+2.7,spring:mid+4.9,k:1.45,d:.3,lay:L.brick,col:br,back:L.window,trim:L.brick,trimCol:lt,tw:.26,n:5});archBay(B,F,a,e,base,mid+2.2,{w:1.0,b:mid+.4,spring:mid+1.4,k:1.2,d:.25,lay:L.brick,col:br,back:L.window,trim:L.brick,trimCol:lt,tw:.18,n:4});band(B,F,a-.18,a+.18,base,top-base,.12,L.brick,lt)}
  band(B,F,0,len,yg+3.15,.22,.1,L.brick,lt);band(B,F,0,len,top-.75,.12,.08,L.brick,lt);for(let u=.2;u<len-.1;u+=.42)B.box(...f.F(u,0,.06).filter((_,q)=>q===0),top-.6,f.F(u,0,.06)[2],.2,.28,.12,L.brick,lt,{ry:f.ry});band(B,F,0,len,top-.3,.3,.22,L.brick,lt)}
 roof(B,C,P,top,[L.tin,0x8a9a94],{seed:4,over:.5});
 // octagonal minaret beside the street
 const x=-59.6,z=95.6,y0=G.heightAt(x,z)-1,oc=(y,pr,l=L.brick,c=br,o={})=>B.lathe(x,y,z,pr,8,l,c,{a0:Math.PI/8,a1:Math.PI*2+Math.PI/8,smooth:false,...o});const Y=yg-1;B.box(x,y0,z,4.6,Y+3.4-y0,4.6,L.brick,br,{ao:.7});B.box(x,Y+3.4,z,4.9,.3,4.9,L.brick,lt);oc(Y+3.7,[[2.05,0],[2.05,.5],[1.8,.6],[1.72,6.2]]);oc(Y+9.7,[[1.95,0],[1.95,.3]],L.brick,lt);oc(Y+10,[[1.68,0],[1.62,4.6]]);oc(Y+13.0,[[1.7,0],[1.7,.7]],L.tileBand,0xffffff);
 for(let k=0;k<8;k++){const a=(k+.5)/8*6.283+Math.PI/8-.39+.39,ca=Math.cos(a),sa=Math.sin(a);for(const[h0,hh,rr]of[[Y+5,4,1.72],[Y+10.7,1.9,1.58]]){const p=(u,y,d=0)=>[x+ca*(rr*.93+.06+d)-sa*-u,y,z+sa*(rr*.93+.06+d)+ca*-u];archBay(B,p,-.5,.5,h0,h0+hh,{w:.56,b:h0+.3,spring:h0+hh-.7,k:1.4,d:.12,lay:L.brick,col:lt,back:L.brick,backCol:shade(br,.6),n:4,backUV:false})}}
 oc(Y+14.6,[[1.62,0],[2.35,.55],[2.35,.75]],L.brick,lt);B.lathe(x,Y+15.35,z,[[2.3,0],[0,.02]],8,L.pavers,0xffffff,{a0:Math.PI/8,a1:Math.PI*2+Math.PI/8});B.kind='cutout';oc(Y+15.35,[[2.25,0],[2.25,.95]],L.lattice,0x9c7a5a,{uv:true});B.kind='opaque';for(let k=0;k<8;k++){const a=k/8*6.283+Math.PI/8;B.box(x+Math.cos(a)*1.65,Y+15.35,z+Math.sin(a)*1.65,.24,2.5,.24,L.brick,lt,{ry:-a})}oc(Y+15.35,[[.8,0],[.8,2.5]],L.brick,br);oc(Y+17.8,[[1.7,0],[2.2,.2],[2.2,.42]],L.brick,lt);smallDome(B,x,Y+18.2,z,1.75,2.0,L.tin,0x9ab0aa,12);C.cyl('brick',x,y0,z,2.2,20,8,1.7)}

// Long street balcony with an outside timber stair on the square's west side (rooftop watch over the square)
function squareStair(G,B,C){}
export function landmarks(G,B,C){const R=ccw(G.by(621).poly),E=ccw(G.by(623).poly),edge=(P,x,z)=>{let bi=0,bd=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=Math.hypot(m[0]-x,m[1]-z);if(d<bd){bd=d;bi=i}}return bi};
 // Royal Bath: stairs on the west wall and from the south alley
 const wr=edge(R,4.5,9.3),fr=face(R[wr],R[(wr+1)%R.length]);const ur=z=>{let b=0,bd=1e9;for(let u=0;u<fr.len;u+=.1){const d=Math.abs(fr.at(u)[1]-z);if(d<bd){bd=d;b=u}}return b};const u1=ur(4.6),u0=ur(10.6);
 bath(G,B,C,R,G.yRoyal,{seed:3,sizes:[2.9,2.1,1.2],keep:[[12,-9.7,1.6],[4.4,3.8,2.2],[...G.spots.roofA,1.3],[...G.spots.roofB,1.2],[...G.spots.roofAmmo,1.2],[...G.spots.roofIntel,1.2],[20,17,2]],door:[edge(R,16,-11),2],gaps:[{i:wr,a:Math.min(u1-.2,ur(3.4)),b:Math.max(u1,ur(3.4))+.1}],sig:{i:edge(R,16,-11),u:10,cell:SIGN.royal,w:1.9,dy:-.6}});
 {const p=fr.at(u0,.75),q=fr.at(u1,.75),r=fr.at(ur(3.3),.75);flight(B,C,[p[0],G.heightAt(...p),p[1]],[q[0],G.yRoyal,q[1]],1.4,L.brick,0xf0dccb,{rail:'l',treadLay:L.pavers});B.box((q[0]+r[0])/2,G.yRoyal-2.6,(q[1]+r[1])/2,1.4,2.6,1.6,L.brick,0xf0dccb,{ry:0});C.box('brick',(q[0]+r[0])/2-.02,G.yRoyal-2.6,(q[1]+r[1])/2-.05,1.46,2.6,1.6)}
 // Erekle: stair in the alley between the two baths (map shows the lane here)
 const we=edge(E,10,23.2),fe=face(E[we],E[(we+1)%E.length]);bath(G,B,C,E,G.yErekle,{seed:6,sizes:[2.9,1.9,1.2],keep:[[...G.spots.sniper,1.6],[4.8,24,2.2],[4.6,33,1.2]],door:[edge(E,3.5,35),4],gaps:[{i:edge(E,3.5,35),a:.05,b:1.75}].map(g=>{const i=g.i,f=face(E[i],E[(i+1)%E.length]);const near=f.at(0)[1]<30;return near?g:{i,a:f.len-1.75,b:f.len-.05}}),sig:{i:edge(E,3.5,35),u:9,cell:SIGN.erekle,w:1.9,dy:-.5}});
 {const i=edge(E,3.5,35),f=face(E[i],E[(i+1)%E.length]),rev=f.at(0)[1]>30,U=v=>rev?f.len-v:v,p=f.at(U(8.2),.75),q=f.at(U(1.8),.75),r=f.at(U(.9),.75);flight(B,C,[p[0],G.heightAt(...p),p[1]],[q[0],G.yErekle,q[1]],1.4,L.brick,0xf0dccb,{rail:rev?'r':'r',treadLay:L.pavers});B.box(r[0],G.yErekle-3,r[1],1.4,3,1.9,L.brick,0xf0dccb,{ry:0});C.box('brick',r[0]-.02,G.yErekle-3,r[1],1.46,3,1.9)}
 {const P=BATH5,[lo,hi]=extent(G,P.slice(0,10));bath(G,B,C,P.slice(0,10),Math.max(hi+1.1,G.heightAt(15,-16)+2.6),{seed:2,sizes:[3.3,2.4,1.4],keep:[[4.7,-29.3,1.5]],door:[edge(ccw(P.slice(0,10)),18,-18.6),3],sig:{i:edge(ccw(P.slice(0,10)),18,-18.6),u:6,cell:SIGN.no5,w:2.1,dy:-.4}});
  if(G.quay){linenHatch(G,B,P[9],P[0]);bathsPassage(G,B)}
  house(G,B,C,{...G.by(620),poly:[[36.8,-91.7],[33.3,-67.6],[27.1,-68.5],[25.1,-60.2],[22.1,-44.7],[33.7,-46.4],[35.7,-56.1],[47.3,-54.2],[46.8,-50.9],[53,-49.9],[54.9,-67],[56.9,-66.9],[57.6,-74.7],[60.7,-74.4],[61.7,-88.8]],id:9620,A:900,r:40},{floors:1,brick:true,flat:true,noBal:true})}
 for(const[id,s]of[[603,5],[605,8]]){const P=G.by(id).poly,[lo,hi]=extent(G,P);bath(G,B,C,P,Math.max(hi+.4,lo+2.6),{seed:s,sizes:[2.7,1.8,1.2]})}
 {const b=G.by(600),P=b.poly,[lo,hi]=extent(G,P);bath(G,B,C,P,hi+2.7,{seed:1,sizes:[2.6,1.4],door:[edge(ccw(P),42,-1),1],sig:{i:edge(ccw(P),42,-1),u:9,cell:SIGN.sulfur,w:2,dy:-.5}})}
 chreli(G,B,C);mosque(G,B,C);
 // roof landing under the zipline, with an outside stair to Botanikuri street
 {const b=G.by(654),P=ccw(b.poly),i=edge(P,-36.4,-28.6),f=face(P[i],P[(i+1)%P.length]),south=f.at(0)[1]>f.at(f.len)[1],U=v=>south?v:f.len-v;const run=Math.min(f.len-1.6,(b.eave-G.heightAt(...f.at(U(.2),.8)))/.66),p=f.at(U(.2),.8),q=f.at(U(.2+run),.8),r=f.at(U(.9+run),.8);
  bathKerb(B,P,i,b.eave,r);
  const bottom=[p[0],G.heightAt(...p)+.05,p[1]],top=[q[0],b.eave+.3,q[1]];
  stairWear(B,bottom,top);
  flight(B,C,bottom,top,1.35,L.woodTrim,0x7d5c40,{rail:south?'l':'r',solid:false,surface:'wood',treadLay:L.planks});B.box(r[0],b.eave+.18,r[1],1.5,.12,1.6,L.planks,0xb89a78,{skip:''});C.box('wood',r[0],b.eave+.18,r[1],1.5,.12,1.6);for(const z of[-.7,.7])B.box(r[0]-.65,b.eave-7,r[1]+z,.12,7.2,.12,L.woodTrim,0x7d5c40);G.decks.push({in:(x,z)=>inside(P,x,z),y:b.eave})}}
