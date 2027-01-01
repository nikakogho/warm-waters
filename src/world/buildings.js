// Old Tbilisi houses from the real footprints: recessed windows, carved timber balconies, glazed galleries, tin and tile roofs.
import {home} from './homes.js';
import {L} from './textures.js';
import {shade} from './batch.js';
import {archBay} from './arch.js';import {interior,shell,WALL} from './interior.js';
import {area,centroid,obb,offset,hash,rng,lerp,smooth,clamp,inside} from './geo.js';
const WALLS=[0xf0d6a8,0xe8bfa0,0xd9c9a4,0xbfd0c4,0xc3cfdc,0xe6d8bd,0xdba98a,0xefe4cc,0xd8b58c,0xb9c9b0,0xe3c3b4,0xcdb7a0,0xe6c890,0xcf9f8a,0x9fb8b4,0xf2ead8,0xd6cba0,0xb8c4d6,0xd09a5c,0xe9cdbf];
const DOORS=[0x3f6b66,0x2f5a78,0x5a3a26,0x7a4a2a,0x3e5a3a,0x6a3a32,0x4a4f58,0x9a7040,0x6a7f8c];
const TRIMS=[0x8a5a3a,0x5c7f86,0x6b8a66,0xa8623c,0x7a4a34,0x93a7a0,0xb08a58,0x4f6e7a];
const ROOFS=[[L.tin,0xb0654a],[L.tin,0x9a5a44],[L.tin,0x8f9a94],[L.tin,0x7f8f78],[L.tin,0xb8a690],[L.terracotta,0xffffff],[L.terracotta,0xe8d0c0],[L.tin,0xa87858]];
const ccw=P=>area(P)>0?[...P].reverse():P;
export {ccw};

export function roof(B,C,P,eave,[lay,col],{over=.45,seed=0,flat=false,soffit=true,wall=0xe0d0b8,rise=.45}={}){const o=obb(P),d=B.kind;
 if(!flat&&o.ratio>.8){const[ax,az]=o.ax,hx=o.hx+over,hz=o.hz+over,h=Math.min(2.6,o.hz*rise+.25),gable=hash(seed,8)>.62&&o.hx<9,rx=gable?hx:Math.max(.05,hx-hz*.95);const W=(u,v,y)=>[o.c[0]+ax*u-az*v,y,o.c[1]+az*u+ax*v];
  const y0=eave-.08,y1=eave+h,A=W(-hx,hz,y0),b=W(hx,hz,y0),c=W(hx,-hz,y0),e=W(-hx,-hz,y0),R=W(-rx,0,y1),S=W(rx,0,y1);const uv=(l0,l1,off,s)=>[0,0,l0/2.4,0,(off+l1)/2.4,s/2.4,off/2.4,s/2.4],sl=Math.hypot(hz,h);
  B.quad(A,b,S,R,lay,col,{uv:uv(2*hx,2*rx,hx-rx,sl)});B.quad(c,e,R,S,lay,col,{uv:uv(2*hx,2*rx,hx-rx,sl)});
  if(gable){const g=(x,s)=>{const p=W(x,s*o.hz,eave-.05),q=W(x,-s*o.hz,eave-.05),t=W(x,0,y1-.12);B.tri(p,q,t,L.plaster,wall)};g(o.hx,1);g(-o.hx,-1)}else{B.quad(b,c,S,S,lay,col,{uv:uv(2*hz,0,hz,sl)});B.quad(e,A,R,R,lay,col,{uv:uv(2*hz,0,hz,sl)})}
  if(soffit){B.quad(A,e,c,b,L.planks,0x6a4c36,{ao:[.8,.8,.8,.8]});for(const[p,q]of[[A,b],[b,c],[c,e],[e,A]]){const dn=v=>[v[0],v[1]-.16,v[2]];B.quad(dn(p),dn(q),[q[0],q[1]+.03,q[2]],[p[0],p[1]+.03,p[2]],L.woodTrim,0x7a5a44)}B.beam(R,S,.22,.14,lay,shade(col,.8))}
  if(C){C.quad('metal',A,b,S,R);C.quad('metal',c,e,R,S);if(!gable){C.tri('metal',b,c,S);C.tri('metal',e,A,R)}else{C.tri('plaster',b,c,S);C.tri('plaster',e,A,R)}}return y1}
 const out=offset(P,over);let inn=null,dd=0;if(!flat)for(const d of[2.4,1.7,1.1]){const q=offset(P,-d);let ok=Math.sign(area(q))===Math.sign(area(P))&&Math.abs(area(q))>4;for(let i=0;ok&&i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],c=q[i],e=q[(i+1)%P.length];if((b[0]-a[0])*(e[0]-c[0])+(b[1]-a[1])*(e[1]-c[1])<=0)ok=false;else if(!inside(P,...c))ok=false}if(ok){inn=q;dd=d;break}}
 if(inn){const y0=eave-.08,y1=eave+(dd+over)*.5;for(let i=0;i<P.length;i++){const j=(i+1)%P.length,a=out[i],b=out[j],c=inn[j],e=inn[i],A=[a[0],y0,a[1]],Bb=[b[0],y0,b[1]],Cc=[c[0],y1,c[1]],E=[e[0],y1,e[1]];B.quad(A,Bb,Cc,E,lay,col,{u0:0,v0:0});C?.quad('metal',A,Bb,Cc,E);if(soffit)B.quad([a[0],y0-.16,a[1]],[b[0],y0-.16,b[1]],[b[0],y0+.03,b[1]],[a[0],y0+.03,a[1]],L.woodTrim,0x7a5a44)}B.poly(inn,y1,lay,shade(col,.92));C?.poly('metal',inn,y1);if(soffit)B.poly(out,y0,L.planks,0x5a4030,{up:false});return y1}
 // flat roof behind a parapet
 const ph=B.parapet??.7;B.poly(P,eave,L.concrete,0xcfc4b2);C?.poly('stone',P,eave);const q=offset(P,-.28);let ok=Math.sign(area(q))===Math.sign(area(P));for(let i=0;i<P.length;i++){const j=(i+1)%P.length,a=P[i],b=P[j],c=q[j],e=q[i],y=eave+ph;B.quad([a[0],eave,a[1]],[b[0],eave,b[1]],[b[0],y,b[1]],[a[0],y,a[1]],L.plaster,wall);if(ok){B.quad([a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]],[e[0],y,e[1]],L.concrete,0xe6dccb);B.quad([c[0],eave,c[1]],[e[0],eave,e[1]],[e[0],y,e[1]],[c[0],y,c[1]],L.plaster,wall)}C?.quad('stone',[a[0],eave,a[1]],[b[0],eave,b[1]],[b[0],y,b[1]],[a[0],y,a[1]])}return eave+ph}

// Match the painted joinery in material.js and textures.js. Only the near
// 22 m render cells carry these profiles. No new collision or shadow meshes.
function joinery(B,F,{c,w,b,t,d=.17,pane=0,layer,tc=0xffffff,trim=0xe8dcc6}){
 const l=c-w/2,r=c+w/2,h=t-b;
 // Three exposed faces with chamfered edges. Set each rail back a little
 // from the stiles so their front faces never overlap.
 const rail=(x0,x1,y0,y1,z,vertical,paint)=>{
  const v=vertical?.009:0,u=vertical?0:.009;
  const a=F(x0+v,y0+u,z),e=F(x1-v,y0+u,z),f=F(x1-v,y1-u,z),g=F(x0+v,y1-u,z);
  B.quad(a,e,f,g,L.woodTrim,paint);
  if(vertical){
   B.quad(F(x0,y0,-d),a,g,F(x0,y1,-d),L.woodTrim,shade(paint,.69));
   B.quad(e,F(x1,y0,-d),F(x1,y1,-d),f,L.woodTrim,shade(paint,.69))
  }else{
   B.quad(F(x0,y0,-d),F(x1,y0,-d),e,a,L.woodTrim,shade(paint,.54));
   B.quad(g,f,F(x1,y1,-d),F(x0,y1,-d),L.woodTrim,paint)
  }
 };
 if(layer===L.glass){
  const x=l+w*(pane===2?.36:.5);
  rail(x-.026,x+.026,b,t,.048-d,true,tc);
  for(const v of pane===1?[.36,.68]:pane===2?[]:[.7]){
   const y=b+h*v;
   rail(l,r,y-.028,y+.028,.032-d,false,tc)
  }
  return
 }
 // Paired panel leaves. Follow the UV centres of the six painted insets,
 // the meeting stile and the brass grip on the left leaf.
 for(const s of [-1,1]){
  const x=c+s*w*.24;
  for(const [y,hh] of [[.19,.13],[.5,.08],[.8,.12]]){
   const corners=(dx,dy,z)=>[F(x-dx,b+h*y-dy,z),F(x+dx,b+h*y-dy,z),
    F(x+dx,b+h*y+dy,z),F(x-dx,b+h*y+dy,z)];
   const outer=corners(w*.155,h*hh,.004-d),inner=corners(w*.128,h*hh-.035,.039-d);
   const lip=corners(w*.115,h*hh-.052,.002-d);
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    B.quad(outer[j],outer[k],inner[k],inner[j],L.woodTrim,shade(tc,[.55,.9,1.24,.75][j]));
    B.quad(inner[j],inner[k],lip[k],lip[j],L.woodTrim,shade(tc,.53))
   }
  }
  const x0=s<0?l:r-.067;
  rail(x0,x0+.067,b,t,.093-d,true,trim)
 }
 rail(c-.021,c+.021,b,t,.045-d,true,tc);
 const grip=c-.06*w,y=b+.47*h;
 B.beam(F(grip,y,-d),F(grip,y,.084-d),.037,.037,L.metal,0xd2ab62);
 B.beam(F(grip-.13,y,.084-d),F(grip+.028,y,.084-d),.042,.032,L.metal,0xe5b674)
}
// One wall face with real openings. a→b runs left to right seen from outside.
export function wallCell(B,F,u0,u1,y0,y1,lay,col,ao,win){const q=(ua,ub,ya,yb)=>{if(ub-ua<.01||yb-ya<.01)return;B.quad(F(ua,ya),F(ub,ya),F(ub,yb),F(ua,yb),lay,col,{ao:[ao(ua,ya),ao(ub,ya),ao(ub,yb),ao(ua,yb)]})};
 if(!win)return q(u0,u1,y0,y1);const{c,w,b,t,d=.17,layer=L.window,tc=0xffffff,trim=0xe8dcc6,em=0,sill=true,shut,tl=L.woodTrim,ws=0,pane=0,id=0,grille,boards,box,open=false}=win,l=c-w/2,r=c+w/2;q(u0,l,y0,y1);q(r,u1,y0,y1);q(l,r,y0,b);q(l,r,t,y1);
 const s=.62;if(!open)B.quad(F(l,b,-d),F(r,b,-d),F(r,t,-d),F(l,t,-d),layer,tc,{uv:layer===L.glass?[id,0,id+1,0,id+1,1,id,1]:[0,0,1,0,1,1,0,1],streak:layer===L.glass?pane/8:0,em,ao:[.9,.9,.6,.6]});const dt=B.detail;B.quad(F(l,b),F(l,b,-d),F(l,t,-d),F(l,t),lay,shade(col,s));B.quad(F(r,b,-d),F(r,b),F(r,t),F(r,t,-d),lay,shade(col,s));B.quad(F(l,t,-d),F(r,t,-d),F(r,t),F(l,t),lay,shade(col,s*.6));B.quad(F(l,b),F(r,b),F(r,b,-d),F(l,b,-d),lay,shade(col,.9));
 if(win.street&&!open&&!win.closed&&!boards&&!grille&&(layer===L.glass||layer===L.door))B.with(2,()=>joinery(B,F,win));
 const bx=(ua,ub,ya,yb,e)=>{B.quad(F(ua,ya,e),F(ub,ya,e),F(ub,yb,e),F(ua,yb,e),tl,trim);B.quad(F(ua,yb,e),F(ub,yb,e),F(ub,yb),F(ua,yb),tl,trim);B.quad(F(ua,ya),F(ub,ya),F(ub,ya,e),F(ua,ya,e),tl,shade(trim,.5))};
 B.detail=true;if(ws!==4)bx(l-.12,r+.12,t,t+(ws===1?.12:.16),.07);if(ws===1||ws===3)for(const[p,e]of[[l-.12,l],[r,r+.12]]){if(shut)continue;B.quad(F(p,b,.05),F(e,b,.05),F(e,t,.05),F(p,t,.05),tl,trim);B.quad(F(p,b,0),F(p,b,.05),F(p,t,.05),F(p,t,0),tl,shade(trim,.7));B.quad(F(e,b,.05),F(e,b,0),F(e,t,0),F(e,t,.05),tl,shade(trim,.7))}
 if(ws===3)bx(l-.24,r+.24,t+.24,t+.34,.17);if(ws===5){bx(c-.1,c+.1,t-.02,t+.32,.11)}if(sill)bx(l-.1,r+.1,b-.1,b,.1);
 if(grille){const n=Math.max(3,Math.round(w/.17));for(let i=1;i<n;i++){const u=l+w*i/n;B.beam(F(u,b+.02,-.05),F(u,t-.02,-.05),.018,.018,L.metal,0x3a3a38)}for(const y of[b+(t-b)*.12,b+(t-b)*.5,b+(t-b)*.88])B.quad(F(l,y,-.035),F(r,y,-.035),F(r,y+.03,-.035),F(l,y+.03,-.035),L.metal,0x3a3a38)}
 if(boards)for(let i=0;i<4;i++){const y=b+.06+(t-b-.3)*i/3,k=(hash(id,i)-.5)*.22;B.quad(F(l-.1,y-k,.03),F(r+.1,y+k,.03),F(r+.1,y+k+.2,.03),F(l-.1,y-k+.2,.03),L.planks,[0xb09a78,0x8f7a5c,0xa08a6a][(i+id)%3])}
 if(box){const y=b-.2,e=.24,q=(a,b,k=1)=>B.quad(F(a[0],y,a[1]),F(b[0],y,b[1]),F(b[0],y+.2,b[1]),F(a[0],y+.2,a[1]),L.woodTrim,shade(box,k));q([l,e],[r,e]);q([l,.02],[l,e],.8);q([r,e],[r,.02],.8);const k=B.kind;B.kind='cutout';for(const d of[.1,.2])B.card(F(l,b-.03,d),F(r,b-.03,d),F(r,b+.34,d+.05),F(l,b+.34,d+.05),L.flowers,0xffffff,{wind:[0,0,.25,.25]});B.kind=k}
 if(shut)for(const[p,e]of(win.closed?[[l,c-.005],[c+.005,r]]:[[l-w*.5-.02,l-.02],[r+.02,r+w*.5+.02]])){if(p<u0||e>u1)continue;B.quad(F(p,b,.05),F(e,b,.05),F(e,t,.05),F(p,t,.05),L.shutter,shut,{uv:[0,0,1,0,1,1,0,1]})}B.detail=dt}

// Steps under a door: the top slab is flush with the ground on the uphill side; on the downhill side and in front, lower slabs run out until they meet the slope.
export function doorSteps(B,C,F,at,H,c,w,top,len,G){const R=.165,T=.27,sw=w/2+.16,sd=.36,g=(u,d)=>H(...at(u,d));let l=c-sw,r=c+sw,d=sd,y=top-.015;const col=[0xb4aa9a,0xaaa090,0xbcb09c];
 for(let n=0;n<7;n++){const gl=g(l,d*.6),gr=g(r,d*.6),gf=Math.min(g(l,d),g(c,d),g(r,d)),lo=Math.min(gl,gr,gf,g(l,.05),g(r,.05))-.2,S=(a,ao)=>B.quad(...a,L.concrete,col[n%3],{ao});
  S([F(l,y,d),F(r,y,d),F(r,y,0),F(l,y,0)]);const e=[.72,.72,1,1];S([F(l,lo,d),F(r,lo,d),F(r,y,d),F(l,y,d)],e);S([F(l,lo,0),F(l,lo,d),F(l,y,d),F(l,y,0)],e);S([F(r,lo,d),F(r,lo,0),F(r,y,0),F(r,y,d)],e);
  const m=at((l+r)/2,d/2),p=at(0,0),q=at(1,0);C?.box('stone',m[0],lo,m[1],r-l,y-lo,d,Math.atan2(-(q[1]-p[1]),q[0]-p[0]));
  // is any edge still a tall drop? then the next slab goes out that way
  const L0=y-gl>R+.05,R0=y-gr>R+.05,F0=y-gf>R+.05;if(!L0&&!R0&&!F0)break;const nl=L0?Math.max(.05,l-T):l,nr=R0?Math.min(len-.05,r+T):r,nd=F0&&!G.bldAt(...at(c,d+T+1.1))?d+T:d+.02;if(nl===l&&nr===r&&nd<d+.1)break;l=nl;r=nr;d=nd;y-=R}}

export function house(G,B,C,b,opt={}){const P=ccw(b.poly),plan=home(G,b,P),r=rng(b.id+11),H=G.heightAt;let hi=-1e9,lo=1e9;const n=P.length;for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];for(let t=0;t<1;t+=.25){const y=H(lerp(a[0],c[0],t),lerp(a[1],c[1],t));hi=Math.max(hi,y);lo=Math.min(lo,y)}}
 if(plan)opt={...opt,enter:plan};
 const fh=opt.fh||3+r()*.35;let fl=opt.floors||Math.min(b.floors||(b.A<26?1:b.A<70?1+(r()>.35?1:0):2+(r()>.7?1:0)),3);const drop=hi-lo,ref=plan?.floor??(drop<1.2?hi+.12:lerp(lo,hi,.62)+.2);if(ref+fl*fh-hi<2.5)fl++;const eave=ref+fl*fh;b.eave=eave;b.ref=ref;b.lo=lo;
 const brick=r()<.26||opt.brick,lay=opt.lay??(brick?L.brick:r()<.45?L.plasterWorn:L.plaster),col=opt.col??(brick?0xf4e2d4:WALLS[r()*WALLS.length|0]),trim=opt.trim??(r()<.4?0xe9dcc4:TRIMS[r()*TRIMS.length|0]),wood=TRIMS[r()*TRIMS.length|0],shut=r()<.3?wood:0,arch=r()<.35,rf=opt.roof||ROOFS[r()*ROOFS.length|0],glazed=r()<.36,balP=opt.bal??(b.A<30?.3:.85);
  const h_=k=>hash(b.id,k,71),soft=lay!==L.brick,tl=h_(1)<.68?L.concrete:L.woodTrim,ws=[0,0,1,1,3,3,4,5][h_(2)*8|0],arched=h_(3)<.2,pane=h_(4)*4|0,wk=.84+h_(5)*.42,hk=1.45+h_(6)*.4,frame=[0xf0ebe0,0xf0ebe0,0xe2d8c4,0x8a6a4a,0x6a4a34,0x5c7f86,0x7f9a86][h_(7)*7|0],col2=soft&&h_(8)<.3?[shade(col,.72),0x9a7a62,0xb0a08a,0x7f8c86,0xd8d0c0][h_(9)*5|0]:col,grilles=h_(10)<.34,dcol=DOORS[h_(11)*DOORS.length|0],quoin=soft&&h_(12)<.32,plinth=soft&&h_(13)<.42,cornice=h_(14)<.55,pcol=[0xb0a694,0x9c8c7c,0xc4b8a2,0x98a29e][h_(15)*4|0],wid=b.id%900;
 const free=(x,z)=>!G.bldAt(x,z),emP=.1;let door=-1,best=1e9;const E=[];
 for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<.05){E.push(null);continue}const tx=(c[0]-a[0])/len,tz=(c[1]-a[1])/len,nx=-tz,nz=tx;const at=(u,d)=>[a[0]+tx*u+nx*d,a[1]+tz*u+nz*d];const party=!free(...at(len/2,.7))||!free(...at(len*.25,.7))&&!free(...at(len*.75,.7));const rd=G.roadDist(...at(len/2,1.5)),g=H(...at(len/2,.6));
  const open3=[.2,.5,.8].every(t=>free(...at(len*t,1.9))&&free(...at(len*t,1.1)));E.push({a,len,tx,tz,nx,nz,at,party,rd,g,open3});if(!party&&len>2.2&&Math.abs(g-ref)<1.1){const s=rd-len*.05;if(s<best){best=s;door=i}}}
 E.forEach((e,i)=>{if(!e)return;const{a,len,tx,tz,nx,nz,at,party}=e,F=(u,y,d=0)=>[a[0]+tx*u+nx*d,y,a[1]+tz*u+nz*d];let gmin=1e9;for(let u=0;u<=len+.01;u+=Math.max(.5,len/8))gmin=Math.min(gmin,H(...at(Math.min(u,len),.1)));const base=gmin-.5,k0=Math.min(0,Math.floor((gmin-ref+.3)/fh));
  const en=opt.enter,holes=e.holes=[];if(C&&(!en||party))C.quad('plaster',F(0,base),F(len,base),F(len,eave),F(0,eave));if(party){B.quad(F(0,base),F(len,base),F(len,eave),F(0,eave),lay,col);return}
  const gA=H(...at(0,.4)),gB=H(...at(len,.4)),ao=(u,y)=>{const g=lerp(gA,gB,u/len);return(.55+.45*smooth(-.1,1.5,y-g))*(y>eave-.4?.7:1)};
  const nb=Math.max(0,Math.floor((len-.5)/(2.15+hash(b.id,i)*.5))),bw=nb?len/nb:len,want=len>3.4&&e.open3&&hash(b.id,i,3)<balP&&(e.rd<14||hash(b.id,i,4)<.5)&&!opt.noBal;
  // openings on this face, so posters, signs and clutter can keep off them; a door stands on the highest ground across its width, with a step below
  const open=[],entry=plan?.doors.find(([face])=>face===i);let dr=null;if((plan?entry:i===door||i===en?.back)&&nb){const q=entry?entry[1]:i===en?.back?0:nb>>1,c=q*bw+bw/2,w=en?1.4:Math.min(1.25,bw*.6),gs=[-.5,-.25,0,.25,.5].map(t=>H(...at(c+w*t,.2))),b=en?ref:Math.max(...gs)+.06,g0=Math.min(...gs);for(let k=k0;k<fl&&!dr;k++){const yf=ref+k*fh,y1=yf+fh;if(b>=yf-1.3&&b<y1-2.35&&Math.abs(b-yf)<1.4){const t=clamp(yf+2.5,b+2.1,Math.min(b+2.6,y1-.22));dr={q,k,c,w,b,t,street:e.rd<14,d:.22,layer:L.door,tc:shade(dcol,1.9),trim,tl,ws:ws===4?0:ws,sill:false};open.push([c-w/2-.14,c+w/2+.14,g0-.5,t+.18]);
    if(en){dr.open=true;dr.d=WALL;dr.t=ref+2.4;holes.push([c-w/2,c+w/2,b,dr.t]);const m=at(c,-WALL/2);G.navLinks.push({at:[m[0],ref,m[1]],n:[nx,nz],d:.5});
     // the leaf stands open, flat against the inside wall
     const lw=w-.06,x1=c-w/2-.03,x0=x1-lw;if(plan)plan.entrance(B,F,c,w,ref,Math.atan2(-tz,tx),i);else if(x0>WALL+.02){const D=-WALL-.05;B.quad(F(x1,ref+.02,D-.045),F(x0,ref+.02,D-.045),F(x0,dr.t-.04,D-.045),F(x1,dr.t-.04,D-.045),L.door,shade(dcol,3),{uv:[0,0,1,0,1,1,0,1],ao:[.6,.6,.7,.7]});B.quad(F(x1,ref+.02,D+.04),F(x1,ref+.02,D-.045),F(x1,dr.t-.04,D-.045),F(x1,dr.t-.04,D+.04),L.woodTrim,dcol)}}
    doorSteps(B,C,F,at,H,c,w,b,len,G)}}}
  for(let k=k0;k<fl;k++){const y0=k===k0?base:ref+k*fh,y1=ref+(k+1)*fh,yf=ref+k*fh,cl=k<0?(brick?L.brick:L.rubble):lay,cc=k<0?0xeadfcf:k===0&&fl>1?col2:col;if(!nb){wallCell(B,F,0,len,y0,y1,cl,cc,ao);continue}
   let run=null;const flush=u=>{if(run!==null){wallCell(B,F,run,u,y0,y1,cl,cc,ao);run=null}};
   for(let q=0;q<nb;q++){const u0=q*bw,c=u0+bw/2,g=H(...at(c,.5));let w=null;if(dr&&q===dr.q&&(k===dr.k||k===dr.k-1&&dr.b<y1)){flush(u0);if(k===dr.k)wallCell(B,F,u0,u0+bw,k===k0?y0:Math.min(y0,dr.b),y1,cl,cc,ao,dr);else wallCell(B,F,u0,u0+bw,y0,dr.b,cl,cc,ao);continue}
    if(en&&k===0&&(!plan||nb<4||q%2===0)){const W=Math.min(1.15,bw*.52),y=yf+.85,T=yf+2.45,m=at(c,-.17),part='glass#'+b.id+'.'+i+'.'+q;w={c,w:W,b:y,t:T,d:WALL,open:true,trim,tl,ws:ws===4?0:ws,shut};holes.push([c-W/2,c+W/2,y,T]);G.panes.push({part,at:[m[0],(y+T)/2,m[1]],ry:Math.atan2(nx,nz),w:W,h:T-y,col:frame});C?.quad(part,F(c-W/2,y,-.17),F(c+W/2,y,-.17),F(c+W/2,T,-.17),F(c-W/2,T,-.17))}
    else if(yf+.85>g+.35&&hash(b.id*3+q,i,k+20)>.07){const hh=k<0?1.1:Math.min(hk,fh-1.28);w={c,street:e.rd<12&&k>=0&&k<=1,w:Math.min(k<0?.8:1.05*wk,bw*.52),b:yf+.85,t:yf+.85+hh,trim,shut:shut&&k>=0?shut:0,em:hash(b.id+q,i,k+50)<emP?.8:0,tc:frame,layer:L.glass,pane,tl,ws,id:(wid+q*7+i*31+(k+2)*113)%2048};{const z=hash(b.id+q*5,i,k+90);if(z<.035){w.boards=true;w.shut=0}else if(z<.07){w.layer=L.brick;w.tc=0xd8c0b0;w.d=.07;w.shut=0;w.em=0}else if(z<.14&&w.shut)w.closed=true;else if(z>.88&&k>=0&&e.rd<14)w.box=dcol;if(k<=0&&grilles&&!w.boards&&w.layer===L.glass)w.grille=true}if(want&&k>=1&&!glazed&&q%2===0){w.b=yf+.12;w.t=yf+2.45;w.sill=false}}
    if(w){open.push([c-w.w/2-(w.shut?w.w*.5+.04:.13),c+w.w/2+(w.shut?w.w*.5+.04:.13),w.b-.12,w.t+.18]);flush(u0);if(arched&&k>=1&&w.layer===L.glass&&!w.boards){const d=B.detail;archBay(B,F,u0,u0+bw,y0,y1,{w:w.w,b:w.b,spring:w.t-w.w*.42,k:1,d:.17,lay:cl,col:cc,back:L.glass,backCol:w.tc,em:w.em,trim:tl,trimCol:trim,tw:.11,n:3,uvo:w.id,streak:pane/8});B.detail=true;B.quad(F(c-w.w/2-.1,w.b-.1,.1),F(c+w.w/2+.1,w.b-.1,.1),F(c+w.w/2+.1,w.b,.1),F(c-w.w/2-.1,w.b,.1),tl,trim);B.quad(F(c-w.w/2-.1,w.b,.1),F(c+w.w/2+.1,w.b,.1),F(c+w.w/2+.1,w.b),F(c-w.w/2-.1,w.b),tl,trim);B.detail=d}else wallCell(B,F,u0,u0+bw,y0,y1,cl,cc,ao,w)}else if(run===null)run=u0}flush(len)}
  if(en)shell(C,F,len,base,eave,holes);
  (G.faces||(G.faces=[])).push({b,F,at,len,ref,eave,rd:e.rd,want,nx,nz,fh,fl,base,open3:e.open3,open,door:(u,r)=>!!dr&&Math.abs(u-dr.c)<dr.w/2+r,clear:(u0,u1,y0,y1)=>u0>.12&&u1<len-.12&&!open.some(o=>u0<o[1]&&u1>o[0]&&y0<o[3]&&y1>o[2])});
  const clr=(u0,u1,y0,y1)=>u0>=0&&u1<=len&&!open.some(o=>u0<o[1]&&u1>o[0]&&y0<o[3]&&y1>o[2]);
  if(e.rd<26&&len>1.5){B.detail=true;const st=(u0,u1,y0,y1,d,l,c)=>{B.quad(F(u0,y0,d),F(u1,y0,d),F(u1,y1,d),F(u0,y1,d),l,c);B.quad(F(u0,y1,d),F(u1,y1,d),F(u1,y1),F(u0,y1),l,c);B.quad(F(u0,y0,0),F(u0,y0,d),F(u0,y1,d),F(u0,y1,0),l,c);B.quad(F(u1,y0,d),F(u1,y0,0),F(u1,y1,0),F(u1,y1,d),l,c)};
   // dressed corner stones, a painted or stone plinth that follows the street, a moulded cornice
   if(quoin&&len>3)for(const s of[0,1])for(let y=Math.max(ref-.1,s?gB:gA)+.02,n=0;y+.3<eave-.25;y+=.36,n++){const w=n%2?.3:.46,a=s?len-w:0;if(clr(a,a+w,y,y+.3))st(a,a+w,y,y+.3,.035,L.concrete,trim)}
   if(plinth){const n=Math.max(1,Math.round(len/.8)),t=.5+h_(16)*.25;for(let q=0;q<n;q++){const a=q*len/n,z=(q+1)*len/n,ya=H(...at(a,.15)),yz=H(...at(z,.15));if(!clr(a,z,Math.min(ya,yz),Math.max(ya,yz)+t))continue;const D=.045;B.quad(F(a,ya-.3,D),F(z,yz-.3,D),F(z,yz+t,D),F(a,ya+t,D),h_(17)<.5?L.concrete:L.rubble,pcol,{ao:[.6,.6,1,1]});B.quad(F(a,ya+t,D),F(z,yz+t,D),F(z,yz+t),F(a,ya+t),L.concrete,pcol)}}
   if(cornice){st(0,len,eave-.3,eave-.16,.1,tl,trim);if(h_(18)<.5&&e.rd<14)for(let u=.12;u<len-.1;u+=.34)st(u,u+.14,eave-.42,eave-.3,.08,tl,trim)}
   if(cornice&&e.rd<12&&len>3)B.with(2,()=>{
    // Sloping metal drip edge and return under the projecting cornice.
    const edge=(y,d,Y,D,color)=>B.quad(F(0,y,d),F(len,y,d),F(len,Y,D),F(0,Y,D),L.metal,color);
    edge(eave-.25,.22,eave-.17,.098,0xb2a08e);
    edge(eave-.31,.22,eave-.25,.22,0x796d60);
    edge(eave-.3,.095,eave-.31,.22,0x473f36)
   });
   // repainted patches
   if(soft)for(let q=0;q<2;q++)if(hash(b.id,i,q+200)<.34){const w=.7+hash(b.id,i,q+210)*1.1,u=hash(b.id,i,q+220)*(len-w),y=ref+hash(b.id,i,q+230)*(eave-ref-1.6),t=.5+hash(b.id,i,q+240)*.8;if(u>.1&&clr(u,u+w,y,y+t))B.quad(F(u,y,.012),F(u+w,y,.012),F(u+w,y+t,.012),F(u,y+t,.012),L.plaster,shade(y<ref+fh&&fl>1?col2:col,.82+hash(b.id,i,q+250)*.3))}
   // rain pipe at a corner, yellow gas pipe above the ground-floor windows
   if(len>3&&hash(b.id,i,300)<.42){const u=hash(b.id,i,301)<.5?.2:len-.2,g=H(...at(u,.15));if(clr(u-.1,u+.1,g,eave)){B.beam(F(u,eave-.05,.09),F(u,g+.25,.09),.09,.09,L.metal,0x8a8a82);B.beam(F(u,g+.25,.09),F(u,g+.08,.26),.09,.09,L.metal,0x8a8a82)}}
   if(!want&&fl>1&&len>4&&hash(b.id,i,310)<.3){const y=ref+fh-.27,u=.42,g=H(...at(u,.1));if(clr(u-.05,u+.05,g,y)&&clr(u,len-.3,y-.03,y+.03)){B.beam(F(u,y,.1),F(len-.3,y,.1),.035,.035,L.paint,0xc9a02c);B.beam(F(u,g-.1,.1),F(u,y,.1),.035,.035,L.paint,0xc9a02c)}}
   // over the door: a tin canopy or a lamp
   if(dr){const u0=dr.c-dr.w/2-.28,u1=dr.c+dr.w/2+.28,y=dr.t+.3;if(h_(19)<.36&&u0>0&&u1<len){const D=.75;B.quad(F(u0,y,D),F(u1,y,D),F(u1,y+.28,0),F(u0,y+.28,0),L.tin,rf[0]===L.tin?rf[1]:0x9a5a44);B.quad(F(u0,y+.25,0),F(u1,y+.25,0),F(u1,y-.03,D),F(u0,y-.03,D),L.planks,0x6a4c36);for(const u of[u0+.06,u1-.06])B.beam(F(u,y-.35,.02),F(u,y+.02,D-.1),.04,.04,L.metal,0x3a3a38)}
    else if(h_(19)<.75){B.beam(F(dr.c,y+.12,0),F(dr.c,y+.12,.26),.03,.03,L.metal,0x2c2c2a);const p=F(dr.c,y-.06,.26);B.box(p[0],p[1],p[2],.13,.17,.13,L.plaster,0xffe2b0,{em:h_(20)<.6?.9:0,skip:''})}}
   B.detail=false}
  // string course
  if(e.rd<20&&fl>1){const y=ref+fh-.12;B.quad(F(0,y,.06),F(len,y,.06),F(len,y+.16,.06),F(0,y+.16,.06),tl,trim);B.quad(F(0,y+.16,.06),F(len,y+.16,.06),F(len,y+.16),F(0,y+.16),tl,trim)}
  if(want){for(let k=k0<0?k0+1:1;k<fl;k++){const y=ref+k*fh,g=Math.max(H(...at(len*.2,1.2)),H(...at(len*.8,1.2)),H(...at(len*.5,1.2)));if(y-g<2.35)continue;balcony(B,C,F,.25,len-.25,y,fh,{wood,glazed:glazed&&k===fl-1||glazed&&hash(b.id,i,k)>.4,top:k===fl-1,arch,seed:b.id*13+i*5+k,over:e.at,G,ry:Math.atan2(-tz,tx)});(G.balconies||(G.balconies=[])).push({b,at,len,y:y+.05,nx,nz,k})}}
 });
 if(opt.enter)interior(G,B,C,P,E,{y:ref,top:ref+fh-.22,seed:b.id,col:0xe6dcc6,wood,...opt.enter});
 B.parapet=opt.ph;const y1=roof(B,C,P,eave,rf,{seed:b.id,wall:col,flat:opt.flat||(hash(b.id,31)<.06)});B.parapet=undefined;
 const o=obb(P);if(b.A>30&&!opt.flat){const u=(r()-.5)*o.hx,v=(r()>.5?1:-1)*o.hz*.4,x=o.c[0]+o.ax[0]*u-o.ax[1]*v,z=o.c[1]+o.ax[1]*u+o.ax[0]*v;if(inside(P,x,z)){B.box(x,eave,z,.55,y1-eave+.9,.55,L.brick,0xf0dccc,{ry:Math.atan2(-o.ax[1],o.ax[0])});B.box(x,y1+.85,z,.7,.12,.7,L.concrete,0xcabfae,{ry:Math.atan2(-o.ax[1],o.ax[0]),skip:''})}}
 return b}

export function balcony(B,C,F,u0,u1,y,fh,{wood,glazed,top,arch,seed=0}){const D=1.25,len=u1-u0,n=Math.max(1,Math.round(len/1.9)),st=len/n,dk=shade(wood,.8),W=L.woodTrim;
 // floor, joists' fascia, underside
 B.quad(F(u0,y,D),F(u1,y,D),F(u1,y,0),F(u0,y,0),L.planks,0xb89a78);B.quad(F(u0,y-.2,0),F(u1,y-.2,0),F(u1,y-.2,D),F(u0,y-.2,D),L.planks,0x8a6a50,{ao:[.4,.4,.7,.7]});B.quad(F(u0,y-.22,D+.02),F(u1,y-.22,D+.02),F(u1,y+.03,D+.02),F(u0,y+.03,D+.02),W,wood);
 for(const[u,s]of[[u0,1],[u1,-1]]){const q=[F(u,y-.2,0),F(u,y-.2,D),F(u,y,D),F(u,y,0)];if(s<0)q.reverse();B.quad(...q,W,wood)}
 // S-curved brackets
 B.detail=true;for(let i=0;i<=n;i++){const u=clamp(u0+i*st,u0+.08,u1-.08),w=.07,pr=[[0,-1.0],[.18,-.95],[.32,-.7],[.5,-.52],[.85,-.42],[1.05,-.22]];for(let k=0;k<pr.length-1;k++){const[a,ya]=pr[k],[b,yb]=pr[k+1];B.quad(F(u-w,y+ya,a),F(u+w,y+ya,a),F(u+w,y+yb,b),F(u-w,y+yb,b),W,dk);for(const s of[1,-1]){const q=[F(u+s*w,y+ya,a),F(u+s*w,y-.2,a),F(u+s*w,y-.2,b),F(u+s*w,y+yb,b)];if(s>0)q.reverse();B.quad(...q,W,wood)}}}B.detail=false;
 const y0=y,yt=y+(top?fh-.28:fh-.22);
 const post=(u,d,w=.11)=>{const p=[[u-w/2,d-w/2],[u+w/2,d-w/2],[u+w/2,d+w/2],[u-w/2,d+w/2]];const f=(a,b)=>B.quad(F(a[0],y0,a[1]),F(b[0],y0,b[1]),F(b[0],yt,b[1]),F(a[0],yt,a[1]),W,wood);f(p[3],p[2]);f(p[2],p[1]);f(p[1],p[0]);f(p[0],p[3])};
 if(glazed){const m=Math.max(1,Math.round(len/2.6));B.quad(F(u0,y0,D),F(u1,y0,D),F(u1,yt,D),F(u0,yt,D),L.galleryWin,shade(wood,1.7),{uv:[0,0,m,0,m,1,0,1]});for(const[u,s]of[[u0,1],[u1,-1]]){const q=[F(u,y0,0),F(u,y0,D),F(u,yt,D),F(u,yt,0)],uv=[0,0,.5,0,.5,1,0,1];if(s<0){q.reverse();}B.quad(...q,L.galleryWin,shade(wood,1.6),{uv:s<0?[0,1,.5,1,.5,0,0,0]:uv})}for(let i=0;i<=m;i++)post(clamp(u0+i*len/m,u0+.05,u1-.05),D+.01,.13)}
 else{for(let i=0;i<=n;i++)post(clamp(u0+i*st,u0+.05,u1-.05),D-.06);
  const k=B.kind;B.kind='cutout';const rl=(a,b,da,db,l)=>B.quad(F(a,y0+.05,da),F(b,y0+.05,db),F(b,y0+.98,db),F(a,y0+.98,da),L.lattice,shade(wood,1.25),{uv:[0,0,l/1.0,0,l/1.0,1,0,1]});rl(u0,u1,D-.05,D-.05,len);rl(u0+.02,u0+.02,0,D,D);rl(u1-.02,u1-.02,D,0,D);
  if(arch||hash(seed,2)>.35)for(let i=0;i<n;i++)B.quad(F(u0+i*st,yt-.85,D-.06),F(u0+(i+1)*st,yt-.85,D-.06),F(u0+(i+1)*st,yt,D-.06),F(u0+i*st,yt,D-.06),L.fret,shade(wood,1.25),{uv:[0,0,1,0,1,1,0,1]});B.kind=k;
  const beam=(y,w,h)=>{B.quad(F(u0,y,D-.06+w),F(u1,y,D-.06+w),F(u1,y+h,D-.06+w),F(u0,y+h,D-.06+w),W,wood);B.quad(F(u0,y+h,D-.06+w),F(u1,y+h,D-.06+w),F(u1,y+h,D-.06-w),F(u0,y+h,D-.06-w),W,wood);B.quad(F(u1,y,D-.06-w),F(u0,y,D-.06-w),F(u0,y+h,D-.06-w),F(u1,y+h,D-.06-w),W,wood)};beam(y0+.96,.05,.07);beam(yt-.05,.07,.16)}
 if(top){const e=.3,a=yt+.3,b=yt+.02;B.quad(F(u0-.15,b,D+e),F(u1+.15,b,D+e),F(u1+.15,a,0),F(u0-.15,a,0),L.tin,0xb0785c,{u0:0,v0:0});B.quad(F(u0-.15,a-.04,0),F(u1+.15,a-.04,0),F(u1+.15,b-.04,D+e),F(u0-.15,b-.04,D+e),L.planks,0x7a5c44,{ao:[.5,.5,.8,.8]})}
 if(C){C.quad('wood',F(u0,y,D),F(u1,y,D),F(u1,y,0),F(u0,y,0));C.quad('wood',F(u0,y-.2,D),F(u1,y-.2,D),F(u1,y-.2,0),F(u0,y-.2,0));const hgt=glazed?yt:y+1;C.quad('wood',F(u0,y-.2,D),F(u1,y-.2,D),F(u1,hgt,D),F(u0,hgt,D));C.quad('wood',F(u0,y-.2,0),F(u0,y-.2,D),F(u0,hgt,D),F(u0,hgt,0));C.quad('wood',F(u1,y-.2,0),F(u1,y-.2,D),F(u1,hgt,D),F(u1,hgt,0))}}
