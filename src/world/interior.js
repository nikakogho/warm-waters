// Houses you can enter: real openings, an inside skin, a floor and a ceiling, a partition, furniture. house() in buildings.js calls this when opt.enter is set.
// ceiling: collider surface overhead; 'ceiling' keeps the navigation out of the closed storeys above.
// opt.enter={back:edge index for the second door, part:[[x,z],[x,z],door at u,width], put:(K)=>{} furniture}
import {L} from './textures.js';
import {shade} from './batch.js';
import {offset,inside} from './geo.js';
import {face} from './arch.js';
export const WALL=.3;
// a wall face with rectangular holes [u0,u1,y0,y1]; quad(a,b,c,d) receives [u,y] corners
export function pierce(u0,u1,y0,y1,holes,quad){const q=(a,b,c,d)=>{if(b-a>.005&&d-c>.005)quad([a,c],[b,c],[b,d],[a,d])};let u=u0;for(const h of[...holes].sort((a,b)=>a[0]-b[0])){q(u,h[0],y0,y1);q(h[0],h[1],y0,h[2]);q(h[0],h[1],h[3],y1);u=h[1]}q(u,u1,y0,y1)}
// colliders of one outside face: the wall around its holes, and the four sides of each hole
export function shell(C,F,len,base,eave,holes){pierce(0,len,base,eave,holes,(...p)=>C.quad('plaster',...p.map(([u,y])=>F(u,y))));
 for(const[a,b,y0,y1]of holes){const D=-WALL,s=(p,q)=>C.quad('stone',F(...p,0),F(...q,0),F(...q,D),F(...p,D));s([a,y0],[b,y0]);s([a,y1],[b,y1]);s([a,y0],[a,y1]);s([b,y0],[b,y1])}}
export function interior(G,B,C,P,E,{y,top,seed,col,wood,part,put,door,ceiling='plaster'}){const I=offset(P,-WALL),n=P.length,dim=.62;
 const wall=(f,u0,u1,holes,c)=>pierce(u0,u1,y,top,holes,(p,q,r,s)=>{B.quad(f(...p),f(...q),f(...r),f(...s),L.plaster,c,{ao:[dim*.8,dim*.8,dim,dim]});C.quad('plaster',f(...p),f(...q),f(...r),f(...s))});
 for(let i=0;i<n;i++){const a=I[i],b=I[(i+1)%n],f=face(b,a),e=E[i],H=(e?.holes||[]).map(([h0,h1,y0,y1])=>{const m=u=>{const p=e.at(u,-WALL);return(p[0]-b[0])*f.tx+(p[1]-b[1])*f.tz};return[m(h1),m(h0),y0,y1]});if(f.len<.02)continue;wall(f.F,0,f.len,H,col);
  // skirting, broken at the doors
  let u=0;for(const h of[...H.filter(h=>h[2]<y+.2).sort((p,q)=>p[0]-q[0]),[f.len,f.len]]){if(h[0]-u>.05)B.quad(f.F(u,y,.02),f.F(h[0],y,.02),f.F(h[0],y+.13,.02),f.F(u,y+.13,.02),L.woodTrim,shade(wood,.5));u=h[1]}}
 B.poly(I,y,L.planks,0x9a7a58,{ao:.6});C.poly('wood',I,y);B.poly(I,top,L.plaster,0xe4dccb,{up:false,ao:dim});C.poly(ceiling,I,top);G.decks.push({in:(x,z)=>inside(I,x,z),y});
 // ceiling beams along x
 const X=I.map(p=>p[0]),Z=I.map(p=>p[1]);for(let z=Math.min(...Z)+.6;z<Math.max(...Z)-.3;z+=1.15){let a=null;for(let x=Math.min(...X);x<=Math.max(...X)+.1;x+=.1){const k=inside(I,x,z);if(k&&a===null)a=x;if(!k&&a!==null){B.box((a+x-.1)/2,top-.16,z,x-.1-a,.17,.14,L.planks,0x9a7450,{skip:'t',ao:dim});a=null}}}
 if(part){const[p,q,u,w]=part,T=.08,f=face(p,q),g=face(q,p),h=[u-w/2,u+w/2,y-.01,y+2.15];wall((a,b)=>f.F(a,b,T),0,f.len,[h],col);wall((a,b)=>g.F(a,b,T),0,f.len,[[f.len-h[1],f.len-h[0],h[2],h[3]]],col);
  const c=f.at(u),ry=f.ry;for(const s of[-1,1]){const j=f.at(u+s*(w/2-.03));B.box(j[0],y,j[1],.07,2.15,.24,L.woodTrim,wood,{ry});C.box('wood',j[0],y,j[1],.07,2.15,.24,ry)}B.box(c[0],y+2.08,c[1],w,.09,.24,L.woodTrim,wood,{ry,skip:''});G.navLinks.push({at:[c[0],y,c[1]],n:[f.nx,f.nz],d:.35});if(door&&G.breakables)G.breakables.push({kind:'door',id:door,pos:[c[0],y+.01,c[1]],w:w-.14,h:2.06,alongX:Math.abs(f.tx)>.7,side:1})}
 put?.(kit(G,B,C,y,wood),top)}
// furniture; every piece takes x,z,ry and has a collider
function kit(G,B,C,y,wood){const W=L.woodTrim,box=(x,z,ry,parts,c)=>{B.with(1,()=>B.at(x,y,z,ry,B=>{for(const[px,py,pz,sx,sy,sz,l,co,o]of parts)B.box(px,py,pz,sx,sy,sz,l,shade(co,.75),{skip:'',...o})}));if(c)C.box('wood',x,y,z,...c,ry)},put=(...a)=>G.scan.put(...a);
 return{y,put,
  table(x,z,ry=0,l=1.5){box(x,z,ry,[[0,.74,0,l,.05,.8,L.planks,0xa07a54],...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>[a*(l/2-.08),0,b*.32,.07,.74,.07,W,0x7a5638]),[-.2,.79,.05,.55,.012,.55,L.cloth,0xe0d4bc],...G.breakables?[]:[[.35,.79,-.1,.09,.2,.09,W,0x3e6a48],[.12,.79,.18,.18,.03,.18,L.plaster,0xe8e4da]],[-.45,.79,-.15,.2,.09,.13,L.planks,0xb87a3a]],[l,.8,.8]);for(const[k,u,w]of[['bottle',.35,-.1],['plate',.12,.18],['cup',.33,.2]])G.breakables?.push({kind:k,pos:[x+Math.cos(ry)*u+Math.sin(ry)*w,y+.79,z-Math.sin(ry)*u+Math.cos(ry)*w]})},
  chair(x,z,ry){put('painted_wooden_chair_01',x,y,z,ry,1)},
  shelf(x,z,ry){const r=[];for(const s of[-.6,.6])r.push([s,0,0,.04,2,.3,W,wood]);for(let k=0;k<5;k++){r.push([0,.08+k*.46,0,1.2,.04,.3,W,wood]);for(let j=0;j<7;j++){const h=Math.abs((x*7+k*13+j*29)|0)%10/10;if(h<.7&&k<4)r.push([-.48+j*.16,.12+k*.46,.02,.07+h*.06,.12+h*.2,.12,j%3?W:L.plaster,[0x7a3a30,0x3e5a6a,0xc8a860,0x4a6a48,0xd8d0bc][(j+k)%5]])}}r.push([0,0,-.14,1.2,2,.02,W,shade(wood,.6)]);box(x,z,ry,r,[1.24,2,.32])},
  bed(x,z,ry){box(x,z,ry,[[0,.2,0,.95,.12,2,W,0x6a4a30],[0,.32,.02,.9,.18,1.9,L.cloth,0xd8d2c4],[0,.36,.3,.96,.17,1.3,L.cloth,0x8a3a34],[0,.5,-.72,.6,.1,.36,L.cloth,0xf0ece0],[0,0,-1,.95,1,.05,W,0x6a4a30],[0,0,1,.95,.6,.05,W,0x6a4a30]],[.95,.52,2])},
  stove(x,z,ry,h){box(x,z,ry,[[0,.18,0,.56,.62,.5,L.metal,0x3a3836],[0,.8,0,.62,.04,.56,L.metal,0x4a4846],[0,.34,.26,.32,.26,.02,L.metal,0x2a2826],[0,.38,.275,.2,.05,.01,L.cloth,0xff8030,{em:.7}],[0,.84,-.1,.12,h-.84,.12,L.metal,0x4a4640],...[[-.22,-.2],[.22,-.2],[-.22,.2],[.22,.2]].map(([a,b])=>[a,0,b,.05,.18,.05,L.metal,0x2a2826])],[.6,.85,.54])},
  cupboard(x,z,ry){box(x,z,ry,[[0,0,0,1.1,1.9,.5,W,0x6a4630],[-.27,.1,.255,.5,1.7,.02,W,0x7e5638],[.27,.1,.255,.5,1.7,.02,W,0x7e5638],[-.05,.95,.27,.03,.1,.03,L.metal,0xb89a50],[.05,.95,.27,.03,.1,.03,L.metal,0xb89a50]],[1.1,1.9,.5])},
  rug(x,z,ry,a=1.7,b=2.4){B.with(1,()=>B.at(x,y+.012,z,ry,B=>{const h=a/2,k=b/2;B.quad([-h,0,k],[h,0,k],[h,0,-k],[-h,0,-k],L.cloth,0xb0584a,{uv:[0,0,a,0,a,b,0,b],ao:[.6,.6,.6,.6]});// Small woven diamonds along the centre of the runner.
    const along=h>k,d=Math.min(h,k)*.38,m=Math.floor((Math.max(h,k)-d-.28)/(2.4*d));
    for(let j=-m;j<=m;j++){
     const u=along?j*d*2.4:0,v=along?0:j*d*2.4;
     for(const [scale,y,colour] of [[1,.003,0xe0bc80],[.78,.005,0x37515c],[.42,.007,0xe2a365]]){
      const t=d*scale;
      B.quad([u-t,y,v],[u,y,v+t],[u+t,y,v],[u,y,v-t],L.cloth,colour,{ao:[.65,.65,.65,.65]});
     }
    }
    for(const[u,v,s,t]of[[0,k-.12,h-.06,.03],[0,.12-k,h-.06,.03],[h-.12,0,.03,k-.06],[.12-h,0,.03,k-.06]])B.quad([u-s,.004,v+t],[u+s,.004,v+t],[u+s,.004,v-t],[u-s,.004,v-t],L.cloth,0xe0bc80,{ao:[.6,.6,.6,.6]})}))},
  picture(x,h,z,ry,w,k,c){B.with(1,()=>B.at(x,y+h,z,ry,B=>{B.box(0,0,0,w,k,.03,W,0x8a6a3a,{skip:''});B.quad([-w/2+.05,.05,.018],[w/2-.05,.05,.018],[w/2-.05,k-.05,.018],[-w/2+.05,k-.05,.018],L.paint,c,{ao:[.5,.5,.8,.8]})}))},
  lamp(x,z,top,items=G.breakables){B.box(x,top-.55,z,.015,.55,.015,L.metal,0x2a2826);B.lathe(x,top-.72,z,[[.2,0],[.05,.17]],10,L.cloth,0xffc27a,{em:.55});items?items.push({kind:'bulb',pos:[x,top-.8,z]}):B.lathe(x,top-.72,z,[[.0,.02],[.19,.005]],10,L.cloth,0xffe0b0,{em:1})}}}
