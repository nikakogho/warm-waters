// Old Tbilisi houses from the real footprints: recessed windows, carved timber balconies, glazed galleries, tin and tile roofs.
import {L} from './textures.js';
import {shade} from './batch.js';
import {area,centroid,obb,offset,hash,rng,lerp,smooth,clamp,inside} from './geo.js';
const WALLS=[0xf0d6a8,0xe8bfa0,0xd9c9a4,0xbfd0c4,0xc3cfdc,0xe6d8bd,0xdba98a,0xefe4cc,0xd8b58c,0xb9c9b0,0xe3c3b4,0xcdb7a0];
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

// One wall face with real openings. a→b runs left to right seen from outside.
export function wallCell(B,F,u0,u1,y0,y1,lay,col,ao,win){const q=(ua,ub,ya,yb)=>{if(ub-ua<.01||yb-ya<.01)return;B.quad(F(ua,ya),F(ub,ya),F(ub,yb),F(ua,yb),lay,col,{ao:[ao(ua,ya),ao(ub,ya),ao(ub,yb),ao(ua,yb)]})};
 if(!win)return q(u0,u1,y0,y1);const{c,w,b,t,d=.17,layer=L.window,tc=0xffffff,trim=0xe8dcc6,em=0,sill=true,shut}=win,l=c-w/2,r=c+w/2;q(u0,l,y0,y1);q(r,u1,y0,y1);q(l,r,y0,b);q(l,r,t,y1);
 const s=.62;B.quad(F(l,b,-d),F(r,b,-d),F(r,t,-d),F(l,t,-d),layer,tc,{uv:[0,0,1,0,1,1,0,1],em,ao:[.9,.9,.6,.6]});const dt=B.detail;B.quad(F(l,b),F(l,b,-d),F(l,t,-d),F(l,t),lay,shade(col,s));B.quad(F(r,b,-d),F(r,b),F(r,t),F(r,t,-d),lay,shade(col,s));B.quad(F(l,t,-d),F(r,t,-d),F(r,t),F(l,t),lay,shade(col,s*.6));B.quad(F(l,b),F(r,b),F(r,b,-d),F(l,b,-d),lay,shade(col,.9));
 const bx=(ua,ub,ya,yb,e)=>{B.quad(F(ua,ya,e),F(ub,ya,e),F(ub,yb,e),F(ua,yb,e),L.woodTrim,trim);B.quad(F(ua,yb,e),F(ub,yb,e),F(ub,yb),F(ua,yb),L.woodTrim,trim);B.quad(F(ua,ya),F(ub,ya),F(ub,ya,e),F(ua,ya,e),L.woodTrim,shade(trim,.5))};
 B.detail=true;bx(l-.12,r+.12,t,t+.16,.07);if(sill)bx(l-.1,r+.1,b-.1,b,.1);
 if(shut)for(const[p,e]of[[l-w*.5-.02,l-.02],[r+.02,r+w*.5+.02]]){if(p<u0||e>u1)continue;B.quad(F(p,b,.05),F(e,b,.05),F(e,t,.05),F(p,t,.05),L.shutter,shut,{uv:[0,0,1,0,1,1,0,1]})}B.detail=dt}

export function house(G,B,C,b,opt={}){const P=ccw(b.poly),r=rng(b.id+11),H=G.heightAt;let hi=-1e9,lo=1e9;const n=P.length;for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];for(let t=0;t<1;t+=.25){const y=H(lerp(a[0],c[0],t),lerp(a[1],c[1],t));hi=Math.max(hi,y);lo=Math.min(lo,y)}}
 const fh=opt.fh||3+r()*.35;let fl=opt.floors||Math.min(b.floors||(b.A<26?1:b.A<70?1+(r()>.35?1:0):2+(r()>.7?1:0)),3);const drop=hi-lo,ref=drop<1.2?hi+.12:lerp(lo,hi,.62)+.2;if(ref+fl*fh-hi<2.5)fl++;const eave=ref+fl*fh;b.eave=eave;b.ref=ref;b.lo=lo;
 const brick=r()<.26||opt.brick,lay=opt.lay??(brick?L.brick:r()<.45?L.plasterWorn:L.plaster),col=opt.col??(brick?0xf4e2d4:WALLS[r()*WALLS.length|0]),trim=opt.trim??(r()<.4?0xe9dcc4:TRIMS[r()*TRIMS.length|0]),wood=TRIMS[r()*TRIMS.length|0],shut=r()<.3?wood:0,arch=r()<.35,rf=opt.roof||ROOFS[r()*ROOFS.length|0],glazed=r()<.36,balP=opt.bal??(b.A<30?.3:.85);
 const free=(x,z)=>!G.bldAt(x,z),emP=.1;let door=-1,best=1e9;const E=[];
 for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<.05){E.push(null);continue}const tx=(c[0]-a[0])/len,tz=(c[1]-a[1])/len,nx=-tz,nz=tx;const at=(u,d)=>[a[0]+tx*u+nx*d,a[1]+tz*u+nz*d];const party=!free(...at(len/2,.7))||!free(...at(len*.25,.7))&&!free(...at(len*.75,.7));const rd=G.roadDist(...at(len/2,1.5)),g=H(...at(len/2,.6));
  const open3=[.2,.5,.8].every(t=>free(...at(len*t,1.9))&&free(...at(len*t,1.1)));E.push({a,len,tx,tz,nx,nz,at,party,rd,g,open3});if(!party&&len>2.2&&Math.abs(g-ref)<1.1){const s=rd-len*.05;if(s<best){best=s;door=i}}}
 E.forEach((e,i)=>{if(!e)return;const{a,len,tx,tz,nx,nz,at,party}=e,F=(u,y,d=0)=>[a[0]+tx*u+nx*d,y,a[1]+tz*u+nz*d];let gmin=1e9;for(let u=0;u<=len+.01;u+=Math.max(.5,len/8))gmin=Math.min(gmin,H(...at(Math.min(u,len),.1)));const base=gmin-.5,k0=Math.min(0,Math.floor((gmin-ref+.3)/fh));
  C&&C.quad('plaster',F(0,base),F(len,base),F(len,eave),F(0,eave));if(party){B.quad(F(0,base),F(len,base),F(len,eave),F(0,eave),lay,col);return}
  const gA=H(...at(0,.4)),gB=H(...at(len,.4)),ao=(u,y)=>{const g=lerp(gA,gB,u/len);return(.55+.45*smooth(-.1,1.5,y-g))*(y>eave-.4?.7:1)};
  const nb=Math.max(0,Math.floor((len-.5)/(2.15+hash(b.id,i)*.5))),bw=nb?len/nb:len,want=len>3.4&&e.open3&&hash(b.id,i,3)<balP&&(e.rd<14||hash(b.id,i,4)<.5)&&!opt.noBal;
  // openings on this face, so posters, signs and clutter can keep off them; a door stands on the highest ground across its width, with a step below
  const open=[];let dr=null;if(i===door&&nb){const q=nb>>1,c=q*bw+bw/2,w=Math.min(1.25,bw*.6),gs=[-.5,-.25,0,.25,.5].map(t=>H(...at(c+w*t,.2))),b=Math.max(...gs)+.06,g0=Math.min(...gs);for(let k=k0;k<fl&&!dr;k++){const yf=ref+k*fh,y1=yf+fh;if(b>=yf-1.3&&b<y1-2.35&&Math.abs(b-yf)<1.4){const t=clamp(yf+2.5,b+2.1,Math.min(b+2.6,y1-.22));dr={q,k,c,w,b,t,d:.22,layer:L.door,tc:shade(wood,1.5),trim,sill:false};open.push([c-w/2-.14,c+w/2+.14,g0-.5,t+.18]);
    const sw=w/2+.2,sd=.34,y=b-.015,lo2=Math.min(g0,H(...at(c-sw,sd)),H(...at(c+sw,sd)))-.15,S=(a,e,f)=>B.quad(...a,L.ashlar,0xd2c4ac,{ao:e});S([F(c-sw,lo2,sd),F(c+sw,lo2,sd),F(c+sw,y,sd),F(c-sw,y,sd)],[.6,.6,1,1]);S([F(c-sw,y,sd),F(c+sw,y,sd),F(c+sw,y,0),F(c-sw,y,0)]);S([F(c-sw,lo2,0),F(c-sw,lo2,sd),F(c-sw,y,sd),F(c-sw,y,0)],[.6,.6,1,1]);S([F(c+sw,lo2,sd),F(c+sw,lo2,0),F(c+sw,y,0),F(c+sw,y,sd)],[.6,.6,1,1])}}}
  for(let k=k0;k<fl;k++){const y0=k===k0?base:ref+k*fh,y1=ref+(k+1)*fh,yf=ref+k*fh,cl=k<0?(brick?L.brick:L.rubble):lay,cc=k<0?0xeadfcf:col;if(!nb){wallCell(B,F,0,len,y0,y1,cl,cc,ao);continue}
   let run=null;const flush=u=>{if(run!==null){wallCell(B,F,run,u,y0,y1,cl,cc,ao);run=null}};
   for(let q=0;q<nb;q++){const u0=q*bw,c=u0+bw/2,g=H(...at(c,.5));let w=null;if(dr&&q===dr.q&&(k===dr.k||k===dr.k-1&&dr.b<y1)){flush(u0);if(k===dr.k)wallCell(B,F,u0,u0+bw,k===k0?y0:Math.min(y0,dr.b),y1,cl,cc,ao,dr);else wallCell(B,F,u0,u0+bw,y0,dr.b,cl,cc,ao);continue}
    if(yf+.85>g+.35&&hash(b.id*3+q,i,k+20)>.07){const hh=k<0?1.1:1.65;w={c,w:Math.min(k<0?.8:1.05,bw*.5),b:yf+.85,t:yf+.85+hh,trim,shut:shut&&k>=0?shut:0,em:hash(b.id+q,i,k+50)<emP?.8:0,tc:0xffffff};if(want&&k>=1&&!glazed&&q%2===0){w.b=yf+.12;w.t=yf+2.45;w.sill=false}}
    if(w){open.push([c-w.w/2-(w.shut?w.w*.5+.04:.13),c+w.w/2+(w.shut?w.w*.5+.04:.13),w.b-.12,w.t+.18]);flush(u0);wallCell(B,F,u0,u0+bw,y0,y1,cl,cc,ao,w)}else if(run===null)run=u0}flush(len)}
  (G.faces||(G.faces=[])).push({b,F,at,len,ref,eave,rd:e.rd,want,nx,nz,fh,fl,base,open3:e.open3,open,door:(u,r)=>!!dr&&Math.abs(u-dr.c)<dr.w/2+r,clear:(u0,u1,y0,y1)=>u0>.12&&u1<len-.12&&!open.some(o=>u0<o[1]&&u1>o[0]&&y0<o[3]&&y1>o[2])});
  // string course
  if(e.rd<20&&fl>1){const y=ref+fh-.12;B.quad(F(0,y,.06),F(len,y,.06),F(len,y+.16,.06),F(0,y+.16,.06),L.woodTrim,trim);B.quad(F(0,y+.16,.06),F(len,y+.16,.06),F(len,y+.16),F(0,y+.16),L.woodTrim,trim)}
  if(want){for(let k=k0<0?k0+1:1;k<fl;k++){const y=ref+k*fh,g=Math.max(H(...at(len*.2,1.2)),H(...at(len*.8,1.2)),H(...at(len*.5,1.2)));if(y-g<2.35)continue;balcony(B,C,F,.25,len-.25,y,fh,{wood,glazed:glazed&&k===fl-1||glazed&&hash(b.id,i,k)>.4,top:k===fl-1,arch,seed:b.id*13+i*5+k,over:e.at,G,ry:Math.atan2(-tz,tx)});(G.balconies||(G.balconies=[])).push({b,at,len,y:y+.05,nx,nz,k})}}
 });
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
