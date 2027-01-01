import {mountPrints,roomPrints} from './room-prints.js';
// Four homes one can enter in Rustaveli and Vera: real openings in the surveyed ground floor, a back door to the yard
// and the same doors, crockery, furniture and panes as the houses of the Old Town (world/homes.js). The storeys above
// stay with frontage.js. People live here and are away: every room keeps something they were in the middle of.
//
// Lengths are metres in the house's own frame: u along the street wall, left to right as seen from the pavement;
// d from the street wall inwards. r turns a piece of furniture; 0 faces the street.
import {L} from '../world/textures.js';
import {shade} from '../world/batch.js';
import {inside} from '../world/geo.js';
import {face} from '../world/arch.js';
import {interior,shell,WALL} from '../world/interior.js';
import {wallCell,doorSteps} from '../world/buildings.js';
import {fitHome} from '../world/homes.js';
import {decor,frame} from './side-routes.js';

const Q=Math.PI/2,DOOR=1.4,PANE=1.15;
export const HOMES=[
 // Rustaveli, 60 m from the Side street reserve. The marionette theatre's carver works beside his kitchen.
 {id:30667,first:-1264.4,edge:2,name:'Puppet maker',near:'rustaveli-reserve',col:0xd6cdb2,wood:0x5c7f86,
  front:{doors:[5.2],windows:[1.8,8.2,12.2,15.2,17.8]},right:{windows:[2.6,6]},back:{doors:[14.6],windows:[11.6,17.6]},
  wall:[10.2,3.1],yard:[[14.6,8.7],[14.6,10.8],[21.2,10.6],[21.2,3],[21.2,-1.4]],line:[[16.5,12.2],[20.4,12.6]],
  place(K){
   K.meal(5,5.7,Q);K.bed(1.1,6.6,0);K.cupboard(2.7,7.9,0);K.stove(8.9,7.8,0);K.shelf(.75,3.2,Q);K.plant(7.3,1);
   K.table(17.6,4.3,Q,1.9);K.chair(16.6,4.3,Q);K.shelf(18.55,7,-Q);K.cupboard(11,6.6,Q);K.basket(18.4,1);K.rug(14.2,4.4,0,1.6,2.8);
   puppets(K)
  }},
 // Rustaveli, between Griboedov picket and its dump: a neighbourhood photographer's last roll, still on the line.
 {id:35914,first:-1460.1,edge:2,name:'Photographer',near:'rustaveli-supply',col:0xc9d3cf,wood:0x7a4a34,span:[0,15],
  front:{doors:[10.6],windows:[2.2,5,7.8,13.2]},left:{windows:[3.4]},back:{doors:[3.6],windows:[7,10.2,13]},
  yard:[[3.6,6.8],[3.6,9],[-2.6,8.8],[-2.6,3],[-2.6,-1.4]],line:[[6,8.7],[11,8.9]],
  place(K){
   K.meal(7,3.4,0);K.bed(13.9,4.9,0);K.cupboard(11.8,6,0);K.stove(.9,5.9,Q);K.shelf(14.5,1.6,-Q);K.plant(.9,1);K.bench(8.6,6,0);
   photographs(K)
  }},
 // Vera, across from the Kiacheli lockup and under the post on its own roof. Grapes boiled down for the winter.
 {id:39731,first:-1763.6,edge:3,name:'Churchkhela kitchen',near:'vera-lockup',col:0xe2c9a6,wood:0x6b8a66,
  front:{doors:[3.4],windows:[1.2,6,8.9]},right:{windows:[2.6,5.5,8.4]},back:{doors:[8],windows:[2.2,5]},
  yard:[[8,10.9],[8,13],[13.2,12.8],[13.2,4],[13.2,-1.4]],line:[[1.5,13],[6,13.3]],
  place(K){
   K.meal(6.6,4.4,0);K.stove(.9,7.2,Q);K.cupboard(.9,9.3,Q);K.bed(10,9.2,0);K.shelf(6.1,10.35,0);K.barrel(1,4.8);K.barrel(1,3.7);
   K.basket(3.2,9.9);K.basket(4,10.1);K.plant(10,1);K.bench(3.6,7,Q);K.rug(7.4,8,0,2.2,1.6);
   churchkhela(K)
  }},
 // Vera, 37 m from the Kiacheli picket. A piano teacher's front room; the metronome is still out.
 {id:28699,first:-1662.9,edge:2,name:'Piano teacher',near:'vera-outpost-1',col:0xc3cfdc,wood:0x8a5a3a,
  front:{doors:[3.6],windows:[1.2,6.6,9.4]},right:{windows:[2.4,5.9]},back:{doors:[8.4],windows:[2.2,5.2]},
  yard:[[8.4,8.7],[8.4,10.6],[13.7,10.4],[13.7,4],[13.7,-1.4]],line:[[1.5,10.6],[6.3,10.9]],
  place(K){
   K.meal(8.6,3.2,0);K.bed(10.9,6.9,0);K.cupboard(3.8,8,0);K.shelf(11.4,4,-Q);K.stove(.9,7.6,Q);K.plant(10.9,1);K.rug(2.4,5,0,2,2.6);
   piano(K)
  }}
];
// Survey ids repeat, so the first corner decides as well.
export const northHome=(id,poly)=>HOMES.find(h=>h.id===id&&h.first===poly[0][0]);

// ---- what they were in the middle of. K.local(u,d,r,fn) draws around a point on the floor, +z to the front.
function puppets(K){
 const {B}=K,cloth=[0x8f3d38,0x3f6a70,0xb98b3c,0x55714a,0x6a4a72];
 // finished marionettes on a rail above the bench, each with its crossed controls
 K.local(18.86,4.3,-Q,()=>{
  B.box(0,2.36,.1,2.9,.05,.05,L.woodTrim,0x6a4a30,{skip:''});
  for(let i=0;i<5;i++){
   const x=-1.2+i*.6,y=1.22+(i*7%3)*.07,c=cloth[i],lean=(i%2?1:-1)*.05;
   B.box(x,y+.92,.12,.26,.02,.03,L.planks,0xb98f5c,{skip:''});B.box(x,y+.92,.12,.03,.02,.24,L.planks,0xb98f5c,{skip:''});
   for(const s of [-1,1]){
    B.beam([x+s*.12,y+.92,.12],[x+s*.15,y+.3,.13],.005,.005,L.cloth,0xe8e0cc);
    B.beam([x+s*.06,y+.5,.12],[x+s*.16,y+.3,.13],.035,.035,L.cloth,c);
    B.beam([x+s*.04,y+.24,.12],[x+s*.05+lean,y+.02,.13],.04,.04,L.cloth,shade(c,.6));
    B.box(x+s*.05+lean,y-.01,.15,.05,.035,.1,L.woodTrim,0x3a2a20,{skip:''})
   }
   B.beam([x,y+.92,.12],[x,y+.7,.12],.005,.005,L.cloth,0xe8e0cc);
   B.lathe(x,y+.2,.12,[[.1,0],[.055,.22],[.05,.34],[.02,.37]],8,L.cloth,c);
   B.lathe(x,y+.55,.12,[[.012,0],[.055,.045],[.06,.1],[.035,.155],[0,.165]],8,L.woodTrim,0xe0b98c);
   if(i%2)B.lathe(x,y+.66,.12,[[.085,0],[.05,.02],[.045,.09],[0,.1]],8,L.cloth,shade(c,.7));
   else B.box(x,y+.655,.105,.12,.06,.1,L.cloth,0x2c211b,{skip:'b'})
  }
 });
 // the one he is carving: a head and two hands among the shavings
 K.local(17.6,4.3,Q,()=>{
  B.lathe(-.5,.8,-.1,[[.03,0],[.075,.06],[.08,.14],[.04,.21],[0,.22]],10,L.planks,0xe6c79c);
  for(const x of [-.2,-.06])B.box(x,.8,-.2,.045,.03,.11,L.planks,0xe6c79c,{skip:''});
  B.box(.05,.8,.24,.02,.018,.2,L.metal,0xb8bcb8,{skip:'',ry:.7});B.box(.17,.8,.27,.03,.03,.11,L.woodTrim,0x6a3a28,{skip:'',ry:.7});
  for(let i=0;i<9;i++)B.box(-.75+i*.13,.797,-.3+(i*5%7)*.07,.05,.006,.02,L.planks,0xf0d8b0,{ry:i,skip:''})
 })
}
function photographs(K){
 const {B}=K;
 // prints pegged to a cord between the walls, above head height
 K.local(4,2.35,0,()=>{
  for(let i=0;i<8;i++){const y=k=>2.42-.09*Math.sin(Math.PI*k/8);B.beam([-3.6+i*.9,y(i),0],[-3.6+(i+1)*.9,y(i+1),0],.012,.012,L.cloth,0xd8d0bc)}
  for(let i=0;i<9;i++){
   const x=-3.1+i*.72,y=2.4-.09*Math.sin(Math.PI*(x+3.6)/7.2),t=(i%3-1)*.05,land=i%3!==1,w=land?.32:.23,h=land?.23:.32;
   print(B,x,y-h-.03,t,w,h,i);
   B.box(x,y-.04,t*.5,.018,.06,.022,L.woodTrim,0xc8a068,{skip:''})
  }
 });
 // framed ones on the wall by the bed, and the camera on its tripod by the window
 K.local(14.68,3.6,-Q,()=>{for(let i=0;i<3;i++){B.box(-.55+i*.55,1.35+(i%2)*.12,.01,.44,.36,.03,L.woodTrim,0x3c2c22,{skip:''});print(B,-.55+i*.55,1.39+(i%2)*.12,.03,.36,.28,i+4)}});
 K.local(1.5,2.1,2.6,()=>{
  for(let i=0;i<3;i++){const a=i*2.094+.5;B.beam([0,1.16,0],[Math.sin(a)*.42,0,Math.cos(a)*.42],.035,.035,L.woodTrim,0x7a5236)}
  B.box(0,1.16,0,.2,.04,.2,L.metal,0x4a4640,{skip:''});B.box(0,1.2,-.06,.25,.25,.14,L.woodTrim,0x4a3024,{skip:''});
  for(let i=0;i<4;i++)B.box(0,1.215,.02+i*.04,.21-i*.012,.21-i*.012,.022,L.cloth,i%2?0x2a2422:0x3a302c,{skip:''});
  B.box(0,1.2,.2,.24,.24,.03,L.woodTrim,0x5a3c2a,{skip:''});
  B.at(0,1.32,.215,0,()=>{for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5,r=.05;B.tri([0,0,.05],[Math.cos(a)*r,Math.sin(a)*r,.05],[Math.cos(b)*r,Math.sin(b)*r,.05],L.glass,0x54646c);B.quad([Math.cos(a)*r,Math.sin(a)*r,0],[Math.cos(b)*r,Math.sin(b)*r,0],[Math.cos(b)*r,Math.sin(b)*r,.05],[Math.cos(a)*r,Math.sin(a)*r,.05],L.metal,0xb89a50)}})
 });
 K.solid(1.5,2.1,.5,1.45,.5,0)
}
// A black and white print, both sides: hills, a roofline or two people standing together. No likeness of anyone.
function print(B,x,y,z,w,h,i){
 const q=(a,b,c,d,col,e=.002)=>B.quad([x-w/2+a*w,y+c*h,z+e],[x-w/2+b*w,y+c*h,z+e],[x-w/2+b*w,y+d*h,z+e],[x-w/2+a*w,y+d*h,z+e],L.paint,col);
 q(0,1,0,1,0xeeeae0);B.quad([x+w/2,y,z],[x-w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z],L.paint,0xe4dfd2);
 q(.07,.93,.09,.91,i%2?0xb4b2ac:0xc6c4bd,.003);
 if(i%3===0){for(let k=0;k<3;k++)B.tri([x-w*.4+k*w*.24,y+h*.1,z+.004+k*.0005],[x-w*.08+k*w*.24,y+h*.1,z+.004+k*.0005],[x-w*.24+k*w*.24,y+h*(.72-k*.14),z+.004+k*.0005],L.paint,[0x85837e,0x5f5d59,0x403e3b][k])}
 else if(i%3===1)for(const [a,s] of [[.34,.62],[.58,.55]]){q(a-.1,a+.1,.1,s,0x4a4845,.004);q(a-.05,a+.05,s,s+.13,0x8f8c86,.004)}
 else for(let k=0;k<5;k++)q(.08+k*.17,.24+k*.17,.1,.35+(k*7%4)*.1,[0x5d5b57,0x767470,0x494744][k%3],.004)
}
function churchkhela(K){
 const {B}=K,tone=[0x5a2320,0x7a3a22,0x8f5a2a,0x4a1c22];
 // strings of walnuts dipped in grape must, drying on two poles over the table side
 for(const [u,d,n] of [[8.9,2.4,9],[8.9,3.1,8]])K.local(u,d,0,()=>{
  B.beam([-1.25,2.44,0],[1.25,2.44,0],.045,.045,L.woodTrim,0x7c5a38,{caps:true});
  for(const s of [-1,1])B.beam([s*1.1,2.44,0],[s*1.1,K.height-.1,0],.012,.012,L.cloth,0xb0a080);
  for(let i=0;i<n;i++){
   const x=-1.05+i*2.1/(n-1),l=.32+(i*5%4)*.03,c=tone[(i+n)%4],p=[[.004,0]];
   for(let k=0;k<5;k++)p.push([.021-k*.0015,l*(k+.35)/5],[.015-k*.001,l*(k+.95)/5]);
   B.beam([x,2.44,0],[x,2.3,0],.006,.006,L.cloth,0xe6dcc4);B.lathe(x,2.31-l,0,p,7,L.paint,c)
  }
 });
 // jars of plum sauce and pickles on a wall board, and the copper pan
 K.local(10.56,4.05,-Q,()=>{
  B.box(0,1.28,.13,1.4,.04,.24,L.planks,0x8a6440,{skip:''});
  for(let i=0;i<7;i++){const x=-.58+i*.19,c=[0x9c3a2a,0x7a8a3a,0xb8702a][i%3];B.lathe(x,1.32,.13,[[.062,0],[.068,.02],[.068,.15],[.05,.18]],9,L.paint,c);B.cyl(x,1.5,.13,.054,.022,9,L.cloth,i%2?0xe8e0d0:0xb84a40)}
 });
 K.local(.9,7.2,Q,()=>{B.lathe(0,.845,.06,[[.17,0],[.235,.13],[.245,.135],[.225,.13],[.16,.02],[0,.02]],14,L.metal,0xc07a48);B.lathe(0,.94,.06,[[.215,0],[0,.001]],14,L.paint,0x5a2028)})
}
function piano(K){
 const {B}=K,W=0x3a2218;
 K.local(.68,4.4,Q,()=>{
  B.box(0,0,-.06,1.5,1.24,.5,L.woodTrim,W,{skip:'b'});B.box(0,1.24,-.05,1.58,.04,.56,L.woodTrim,shade(W,1.4),{skip:''});
  B.box(0,.62,.3,1.5,.09,.24,L.woodTrim,W,{skip:''});for(const s of [-1,1]){B.box(s*.71,0,.35,.08,.62,.08,L.woodTrim,W);B.box(s*.71,.71,.3,.08,.1,.24,L.woodTrim,W,{skip:'b'})}
  // white keys in one strip, the black ones in their twos and threes
  B.quad([-.67,.715,.41],[.67,.715,.41],[.67,.715,.21],[-.67,.715,.21],L.paint,0xf2eddf);
  const n=36;for(let i=1;i<n;i++){const x=-.67+i*1.34/n;B.quad([x-.0015,.7165,.41],[x+.0015,.7165,.41],[x+.0015,.7165,.21],[x-.0015,.7165,.21],L.paint,0x8a8474);if(![0,3].includes(i%7))B.box(x,.715,.265,.019,.013,.11,L.paint,0x17130f)}
  // music on the stand, a metronome, a small vase
  B.box(0,.98,.205,.7,.02,.05,L.woodTrim,shade(W,1.4),{skip:''});
  for(const s of [-1,1]){B.quad([s*.115-.11,1,.225],[s*.115+.11,1,.225],[s*.115+.11,1.3,.2],[s*.115-.11,1.3,.2],L.paint,0xf0ead8);
   for(let k=0;k<5;k++){const y=1.05+k*.05,z=.227-(y-1)*.0833;B.quad([s*.115-.09,y,z],[s*.115+.09,y,z],[s*.115+.09,y+.012,z-.001],[s*.115-.09,y+.012,z-.001],L.paint,0x7c776c)}}
  B.lathe(.52,1.28,-.04,[[.075,0],[.07,.03],[.035,.2],[0,.215]],4,L.woodTrim,0x8a5a34);B.beam([.52,1.33,.02],[.56,1.47,.015],.007,.007,L.metal,0xd2b060);
  B.lathe(-.55,1.28,-.04,[[.035,0],[.06,.05],[.05,.11],[.025,.15],[.035,.17]],9,L.paint,0x7a9aa8)
 });
 K.solid(.72,4.4,1.5,1.28,.62,Q);K.bench(1.75,4.4,-Q)
}

// ---- the shell
// Where the house stands: corner 0 is the left end of the street wall.
export function homeFrame({plan,poly}){
 const P=poly.map((_,i)=>poly[(i+plan.edge)%poly.length]),f=face(P[0],P[1]);
 const at=(u,d)=>f.at(u,-d),local=(x,z)=>[(x-P[0][0])*f.tx+(z-P[0][1])*f.tz,-((x-P[0][0])*f.nx+(z-P[0][1])*f.nz)];
 return {P,f,ry:f.ry,at,local}
}
export function buildNorthHomes(G,B,C,u,scene){
 const built=u.northHomes||[];if(!built.length)return;
 // street-only probes come without the lists of a playable world
 const g=Object.create(G);for(const k of ['decks','navLinks','panes','breakables'])g[k]=G[k]??[];
 g.scan=G.scan??{put(){}};g.bldAt=()=>null;G.homeItems??=[];G.homes??=[];
 const H=(x,z)=>u.ground(x,z),yards=decor(B,C,g,u);
 const prints=roomPrints(u,scene);
 for(const site of built){
  raise(g,G,B,C,u,site,H,yards);
  mountPrints(B,prints,{...homeFrame(site),plan:site.plan,floor:site.floor})
 }
 const before=u.navWhere;
 u.navWhere=(x,z)=>!!before?.(x,z)||built.some(s=>s.walk(x,z));
 // Older saves know the walls as solid; steps and two washing poles are new outside each.
 u.northResume=([x,y,z])=>{
  for(const s of built)for(const p of s.doors){
   const a=(x-p.x)*p.f.tx+(z-p.z)*p.f.tz,b=(x-p.x)*p.f.nx+(z-p.z)*p.f.nz;
   if(Math.abs(a)<1.4&&b>-.4&&b<1.2&&y<s.floor&&y>s.floor-1.6){const [X,Z]=p.f.at(p.u,2.1);return [X,H(X,Z)+.04,Z]}
  }
  for(const s of built)for(const [i,[a,d]] of s.plan.line.entries()){
   const [X,Z]=s.at(a,d);
   if(Math.hypot(x-X,z-Z)>.39||Math.abs(y-H(X,Z))>2.4)continue;
   const [A,D]=s.at(a+(i?-.75:.75),d);
   return [A,H(A,D)+.04,D]
  }
  return null
 }
}
function raise(g,G,B,C,u,site,H,yards){
 const {plan,poly,split,low,color}=site,{P,f,ry,at,local}=homeFrame(site),n=P.length;
 let floor=-Infinity;const xs=P.map(p=>p[0]),zs=P.map(p=>p[1]);
 for(let x=Math.min(...xs);x<=Math.max(...xs);x+=.5)for(let z=Math.min(...zs);z<=Math.max(...zs);z+=.5)if(inside(P,x,z))floor=Math.max(floor,H(x,z));
 floor=Math.max(floor,...P.map(p=>H(...p)))+.05;site.floor=floor;site.doors=[];
 const len0=f.len,span=plan.span??[0,len0],top=split-.14,wood=plan.wood;
 const home=fitHome(G,plan.id,{...plan,doors:[...plan.front.doors,...plan.back.doors],place:K=>plan.place(room(K))},floor);
 const E=[];let door=0;
 for(let i=0;i<n;i++){
  const F=face(P[i],P[(i+1)%n]),len=F.len,holes=[];
  // back and left walls run the other way round; a window stays opposite the furniture it was planned for
  const list=[plan.front,plan.right,plan.back,plan.left][i]||{};
  const along=v=>i===0?v:i===1?v:i===2?local(...P[2])[0]-v:local(...P[3])[1]-v;
  const cells=[...(list.doors||[]).map(v=>({c:along(v),door:true})),...(list.windows||[]).map(v=>({c:along(v)}))];
  // the rest of a long house keeps its shutters closed
  if(i===0||i===2){const a=i?along(len0):span[1],b=i?along(span[1]):len;for(let v=a+2;b-a>4&&v<b-1.2;v+=3)cells.push({c:v,shut:true})}
  cells.sort((a,b)=>a.c-b.c);
  const ground=[0,.25,.5,.75,1].map(t=>H(...F.at(len*t,.2))),ao=(a,y)=>.6+.4*Math.min(1,Math.max(0,(y-ground[Math.round(4*a/len)]??0)/1.4));
  const trim=0xe9dcc4,edge=k=>k<=0?0:k>=cells.length?len:(cells[k-1].c+cells[k].c)/2;
  if(!cells.length)wallCell(B,F.F,0,len,low,split,L.plaster,color,ao);
  cells.forEach((q,k)=>{
   const {c}=q,a=edge(k),b=edge(k+1),cell=win=>wallCell(B,F.F,a,b,low,split,L.plaster,color,ao,win);
   if(q.door){
    cell({c,w:DOOR,b:floor,t:floor+2.4,d:WALL,open:true,trim,tl:L.woodTrim,ws:4,sill:false});
    holes.push([c-DOOR/2,c+DOOR/2,floor,floor+2.4]);
    const m=F.at(c,-WALL/2);g.navLinks.push({at:[m[0],floor,m[1]],n:[F.nx,F.nz],d:.5});
    home.entrance(B,F.F,c,DOOR,floor,F.ry,door++);
    doorSteps(B,C,F.F,F.at,H,c,DOOR,floor,len,g);
    const p=F.at(c);site.doors.push({x:p[0],z:p[1],u:c,f:F,edge:i})
   }else{
    const y=floor+.88,t=floor+2.42,win={c,w:PANE,b:y,t,trim,tl:L.woodTrim,ws:1,shut:wood};
    if(q.shut)return cell({...win,layer:L.glass,closed:true,id:(plan.id+k*7)%2048});
    const part='glass#'+plan.id+'.'+i+'.'+k,m=F.at(c,-.17);
    cell({...win,d:WALL,open:true});holes.push([c-PANE/2,c+PANE/2,y,t]);
    g.panes.push({part,at:[m[0],(y+t)/2,m[1]],ry:Math.atan2(F.nx,F.nz),w:PANE,h:t-y,col:0xf0ebe0});
    C.quad(part,F.F(c-PANE/2,y,-.17),F.F(c+PANE/2,y,-.17),F.F(c+PANE/2,t,-.17),F.F(c-PANE/2,t,-.17))
   }
  });
  shell(C,F.F,len,low,split,holes);
  // a stone foot that breaks at the doors, and the course that closes the storey
  B.with(1,()=>{
   const foot=Math.max(...ground)+.42,stone=(a,b,y0,y1,d,c)=>{B.quad(F.F(a,y0,d),F.F(b,y0,d),F.F(b,y1,d),F.F(a,y1,d),L.ashlar,c);B.quad(F.F(a,y1,d),F.F(b,y1,d),F.F(b,y1),F.F(a,y1),L.ashlar,c)};
   let a=0;for(const q of [...cells.filter(q=>q.door),{c:len+DOOR/2+.16}]){if(q.c-DOOR/2-.16-a>.05)stone(a,q.c-DOOR/2-.16,low,Math.min(foot,floor+.7),.05,0xb39d82);a=q.c+DOOR/2+.16}
   if(i)stone(0,len,split-.13,split+.06,.12,0xe8d7b8)
  });
  E.push({holes,at:F.at})
 }
 // the room: the whole footprint, or its first metres when the house is long
 const back=v=>{const F=face(P[2],P[3]),a=local(...P[2])[0],b=local(...P[3])[0];return F.at((a-v)/(a-b)*F.len)};
 const long=span[1]<len0-.5,R=long?[P[0],f.at(span[1]),back(span[1]),P[3]]:P;
 const within=e=>({at:e.at,holes:e.holes});
 const edges=long?[within(E[0]),{at:E[1].at,holes:[]},within(E[2]),within(E[3])]:E;
 const depth=(local(...P[3])[1]+local(...P[2])[1])/2;
 site.depth=depth;site.span=span;
 const part=plan.wall&&[at(plan.wall[0],WALL-.02),at(plan.wall[0],depth-WALL+.02),plan.wall[1]-WALL,1.3];
 interior(g,B,C,R,edges,{y:floor,top,seed:plan.id,col:plan.col,wood,part,ceiling:'ceiling',put:(K,t)=>home.put(K,t)});
 // every piece of the Old Town kit, placed in this house's own frame
 function room(K){
  const turn=name=>(a,d,r=0,...rest)=>K[name](...at(a,d),ry+r,...rest);
  return {B,height:K.height,
   ...Object.fromEntries(['table','chair','shelf','bed','cupboard','bench','rug'].map(k=>[k,turn(k)])),
   stove:(a,d,r)=>K.stove(...at(a,d),ry+r,K.height),
   basket:(a,d)=>K.basket(...at(a,d)),plant:(a,d)=>K.plant(...at(a,d)),barrel:(a,d)=>K.barrel(...at(a,d)),
   meal(a,d,r){
    K.meal(...at(a,d),ry+r);
    // the lamp over the table is lit, and goes out when it is broken
    const bulb=G.homeItems.at(-1),l=[bulb.pos[0],bulb.pos[1],bulb.pos[2]];(G.lampsLit??=[]).push(l);bulb.light=l
   },
   local:(a,d,r,fn)=>{const [x,z]=at(a,d);B.with(1,()=>B.at(x,floor,z,ry+r,fn))},
   solid:(a,d,w,h,l,r)=>{const [x,z]=at(a,d);C.box('wood',x,floor,z,w,h,l,ry+r)}
  }
 }
 // the yard: a trodden way from the back door round to the pavement, and the washing
 const way=site.way=plan.yard.map(([a,d])=>at(a,d));
 way.slice(1).forEach((q,i)=>{const F=frame(...way[i],...q);yards.floor(F,i?-.5:0,F.l+.5,-.6,.6,L.dirt,0xb9a98c)});
 const [a,b]=plan.line.map(q=>at(...q)),h=Math.max(H(...a),H(...b))+2.05;
 for(const q of [a,b]){B.box(q[0],H(...q)-.1,q[1],.08,h-H(...q)+.14,.08,L.woodTrim,0x6a4c36,{ry,skip:'b'});C.box('wood',q[0],H(...q)-.1,q[1],.08,h-H(...q)+.14,.08,ry)}
 yards.laundry([a[0],h,a[1]],[b[0],h,b[1]],5,plan.id%7);
 site.at=at;site.local=local;
 const others=(u.footprintsSurvey||[]).filter(q=>q[3]!==poly&&q[3].some(p=>{const [a,d]=local(...p);return a>-40&&a<len0+40&&d>-10&&d<50}));
 site.walk=(x,z)=>{
  const [a,d]=local(x,z);
  if(a<-8||a>len0+8||d<-3||d>depth+8)return false;
  if(inside(R,x,z))return true;
  if(inside(P,x,z)||others.some(q=>inside(q[3],x,z)))return false;
  return way.slice(1).some(([X,Z],i)=>{const [p,q]=way[i],dx=X-p,dz=Z-q,t=Math.max(0,Math.min(1,((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-p-t*dx,z-q-t*dz)<1.9})
 }
}
