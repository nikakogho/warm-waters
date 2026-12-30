// Roofs above the avenue from which the army watches, and the way up to each of them: iron ladders on side walls, two outside
// stairs, and two roofs of the side routes. Everything here stands for good, whoever holds the district: low walls, sandbags,
// ladders. What soldiers bring along (net, flask, stool) and the men themselves are in army-roofs.js.
// The foot of every way lies in the gap beside the house, out of his sight; a lamp and the striped rug of the side routes mark it.
import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {inside} from '../world/geo.js';
import {frame,kit,decor} from './side-routes.js';
import {districtAt} from './occupation.js';
import {along} from './survey-sites.js';

// house: seed and x of its first corner is found by `at`, the middle of the house (seeds repeat). wall: [wall number, how far along it].
// wide: metres from the wall at the street end, where something stands in the gap. look: road and metres along it, where he looks.
export const POSTS=[
 {id:'yard',seed:363,at:[-522,-225],wall:[3,.22],look:[0,156]},
 {id:'bend',seed:59219,route:'stairs',look:[0,400]},
 {id:'square',seed:44874,route:'roofs',look:[0,580]},
 {id:'hillfoot',seed:35888,at:[-911,-537],wall:[17,.3],look:[1,100]},
 {id:'camera',seed:16742,at:[-1203,-1290],wall:[3,.72],look:[0,1569]},
 {id:'theatre',seed:19224,at:[-1382,-1447],wall:[5,.965],stairs:-1,look:[0,1776]},
 {id:'metro',seed:6275,at:[-1589,-1602],wall:[1,.2],look:[0,2092]},
 {id:'park',seed:10593,at:[-1755,-1941],wall:[1,.6],wide:4.6,look:[0,2538]},
 {id:'garden',seed:39731,at:[-1762,-2119],wall:[0,.45],look:[0,2760]},
 {id:'climb',seed:22644,at:[-1069,-501],wall:[4,.35],look:[1,345]},
 {id:'hill',seed:57647,at:[-1304,-871],wall:[1,.3],look:[1,855]},
 {id:'station',seed:45280,at:[-1558,-742],wall:[2,.08],stairs:1,look:[1,1130]}
];
const BLUE=0x3a6c94,IRON=0x5a605c,YELLOW=0xedb14d,CREAM=0xf0dfc0,DARK=0x4c3a30;
const STEP=.32,W=1.3;                     // rungs apart, width of the stairs

const middle=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
// a wall as a frame: u along it, out: +1 or -1, the v side that is in the open
function wall(poly,i){
 const F=frame(...poly[i],...poly[(i+1)%poly.length]);
 return {F,out:inside(poly,...F.at(F.l/2,.3))?-1:1}
}

export function roofPosts(G,B,C,u){
 const K=kit(B,C),D=decor(B,C,G,u),H=u.ground,list=[];
 G.climbs??=[];
 for(const q of POSTS){
  const b=u.footprintsSurvey.filter(b=>b[0]===q.seed).sort((a,c)=>q.at?dist(a)-dist(c):0)[0];
  function dist(b){const m=middle(b[3]);return Math.hypot(m[0]-q.at[0],m[1]-q.at[1])}
  const poly=b[3],top=Math.max(...poly.map(([x,z])=>H(x,z)))+3.2*b[1];
  // the street edge: long and near the road
  let E=null,best=-1e9;
  for(let i=0;i<poly.length;i++){const w=wall(poly,i),d=u.distance(...w.F.at(w.F.l/2)),s=w.F.l-d*2;if(w.F.l>3.2&&d<19&&s>best){best=s;E=w}}
  const s=-E.out,mid=E.F.l*(q.mid??.5),[tx,tz]=along(u.roads[q.look[0]],q.look[1]);
  const on=(m,v)=>{const [x,z]=E.F.at(mid+m,s*v);return new Vector3(x,top,z)};
  const pos=on(0,1.3),yaw=Math.atan2(pos.x-tx,pos.z-tz);
  // his things lie on the side away from where he looks, so that nothing hides him from there
  const [lx,lz]=E.F.at(mid+1,s*1.3),hand=(lx-pos.x)*(tx-pos.x)+(lz-pos.z)*(tz-pos.z)>0?-1:1;
  const p={id:q.id,poly,top,pos,yaw,district:districtAt(pos,true),hand,route:q.route,
   mate:on(-hand*1.9,1.9),rest:on(hand*2.5,1.75),ry:E.F.ry+(s>0?0:Math.PI),flag:on(-hand*2.4,.42),on:(m,v)=>on(hand*m,v)};
  if(!q.route)D.parapet({poly,top});
  nest(p,E.F.ry);
  if(q.stairs)p.way=stairs(q,p,...Object.values(wall(poly,q.wall[0])));
  else if(q.wall)p.way=ladder(q,p,...Object.values(wall(poly,q.wall[0])));
  else p.way={kind:'route',path:u.sideRoutes.paths[q.route]};
  list.push(p)
 }
 // two rows of sandbags on his side of the low wall, a crate to put things on
 function nest(p,ry){
  const scan=G.scan||{put(){}},tint=[0xd8d2c0,0xc6bea8,0xe4decc,0xb8b098];
  for(let r=0;r<5;r++)for(let i=0;i<4-r%2;i++){const h=Math.abs(Math.sin(p.pos.x+r*7.1+i*13.7)*437.5)%1,q=p.on((i+(r%2)*.5-1.5)*.7,.56);scan.put('sandbag',q.x,p.top-.04+r*.15,q.z,ry+Math.PI+(h-.5)*.2,1.12,{range:120,sy:1.06,rz:(h-.5)*.08,tint:tint[h*4|0]})}
  const a=p.on(0,.56),c=p.on(3.1,.85);C.box('dirt',a.x,p.top-.1,a.z,2.8,.88,.46,ry);
  scan.put('wooden_crate_02',c.x,p.top,c.z,ry+.12,1,{range:90});C.box('wood',c.x,p.top-.1,c.z,.95,.55,.6,ry+.12);
  B.box(p.flag.x,p.top-.02,p.flag.z,.1,2.9,.1,L.metal,0x8a8a80);
  p.crate=c.clone().setY(p.top+.455)
 }
 function sign(F,m,out,y,color){
  const [x,z]=F.at(m,out*.36);D.lamp(x,y+2.35,z);
  B.at(F.ax,0,F.az,F.ry,()=>B.with(1,()=>{
   B.beam([m,y+2.75,out*.02],[m,y+2.75,out*.4],.04,.04,L.metal,IRON);
   B.box(m,y+2.33,out*.38,.2,.34,.2,L.glass,0xffd58a,{em:.95,skip:''});B.box(m,y+2.67,out*.38,.27,.06,.27,L.metal,IRON,{skip:''});
   B.box(m,y+1.15,out*.03,.62,.95,.03,L.cloth,color,{skip:''});for(let i=0;i<3;i++)B.box(m,y+1.3+i*.28,out*.05,.62,.07,.02,L.cloth,CREAM,{skip:''})
  }))
 }
 // the ground from the pavement along the wall to the foot
 function approach(F,out,m,v,wide=v){
  const near=u.distance(...F.at(0,out*v))<u.distance(...F.at(F.l,out*v)),dir=near?-1:1,path=[F.at(m,out*v)];
  for(let k=m;Math.abs(k-m)<45&&u.distance(...path[0])>13;k+=dir)path.unshift(F.at(k+dir,out*wide));
  return {path:[path[0],path.at(-1)],dir}
 }
 function ladder(q,p,F,out){
  const m=F.l*q.wall[1],[nx,nz]=[F.at(m,out)[0]-F.at(m,0)[0],F.at(m,out)[1]-F.at(m,0)[1]],normal=new Vector3(nx,0,nz);
  const at=(a,y,v=.23)=>{const [x,z]=F.at(m+a,out*v);return new Vector3(x,y,z)};
  const bottom=at(0,0,.78),base=bottom.y=H(bottom.x,bottom.z),end=p.top+.86,first=at(0,base+STEP),P=v=>v.toArray();
  const bar=(a,b,r,color=IRON)=>B.beam(P(a),P(b),r,r,L.metalWorn,color),rail=(a,b)=>B.beam(P(a),P(b),.052,.052,L.paint,YELLOW,{caps:true});
  for(const s of [-.24,.24]){
   bar(at(s,base-.08),at(s,p.top),.052);
   for(const [a,v,b,w] of [[p.top,.23,end-.085,.23],[end-.11,.23,end,.12],[end,.138,end,-.158],[end,-.14,end-.11,-.25],[end-.085,-.25,p.top,-.25]])rail(at(s,a,v),at(s,b,w));
   B.with(1,()=>{for(let y=base+.38;y<p.top;y+=2.2)bar(at(s,y,-.02),at(s,y),.048)})
  }
  B.with(1,()=>{for(let y=first.y;y<end;y+=STEP)bar(at(-.24,y),at(.24,y),.037,y<base+1.1||y>p.top-.18?YELLOW:0x98988b)});
  const {path,dir}=approach(F,out,m,.95,q.wide),top=at(0,p.top,-.96);
  sign(F,m+dir*1.05,out,base,0x9c3a2c);
  G.climbs.push({roofPost:p.id,normal,bottom,top,hold:at(0,base,.65),surface:'metal',rungs:{first,step:STEP,end}});
  return {kind:'ladder',path,foot:bottom,top,normal}
 }
 // one straight flight along the wall. q.stairs: towards which end of the wall it climbs
 function stairs(q,p,F,out){
  const dir=q.stairs,m=F.l*q.wall[1],c=W/2+.06,A=frame(...F.at(m,out*c),...F.at(m+dir,out*c)),o=out*dir;   // o: the open side in the new frame
  const y0=H(...A.at(0)),y1=p.top+.03,run=(y1-y0)/.68,e=run+1.5,color=0x9a6b45;
  K.flight(A,0,y0,run,y1,0,W,{rails:[o],color,rail:BLUE});
  K.deck(A,run,e,Math.min(-o*(c+.12),o*W/2),Math.max(-o*(c+.12),o*W/2),y1,y1,{rails:['u1',o>0?'v1':'v0'],color,rail:BLUE});
  for(const x of [run*.5,run+.08,e-.08])K.post(A,x,o*(W/2-.07),H(...A.at(x))-.4,y0+(Math.min(x,run)/run)*(y1-y0)-.12,DARK);
  sign(F,m-dir*.55,out,y0,0x3a6c94);
  const {path}=approach(F,out,m-dir*.5,c),roof=A.at(e-.75,-o*(c+.95));
  // A cut corner beside the Mast ramp turned the station stair flight
  // parallel to the pavement. Approach its foot across the open verge.
  if(u.distance(...path[0])>14.5)path[0]=A.at(-.4,o*10);
  return {kind:'stairs',path:[path[0],A.at(-.4),A.at(run+.7),roof],foot:new Vector3(A.at(-.4)[0],y0,A.at(-.4)[1]),top:new Vector3(roof[0],p.top,roof[1]),run,normal:new Vector3(A.at(0,o)[0]-A.at(0)[0],0,A.at(0,o)[1]-A.at(0)[1])}
 }
 // Navigation: the roofs themselves and the ground to the foot, nothing else. A roof with a ladder is an island of its own;
 // the ones in world.navAreas count for soldiers although nobody can walk there.
 const areas=u.shelter?.areas;
 for(const p of list)areas?.push(p.pos.clone());
 const own=list.filter(p=>p.way.kind!=='route').map(p=>{
  const xs=[...p.poly,...p.way.path].map(q=>q[0]),zs=[...p.poly,...p.way.path].map(q=>q[1]);
  return {p,box:[Math.min(...xs)-2,Math.max(...xs)+2,Math.min(...zs)-2,Math.max(...zs)+2]}
 });
 const strip=(path,x,z)=>path.some(([c,d],i)=>{if(!i)return false;const [a,b]=path[i-1],X=c-a,Z=d-b,t=Math.max(0,Math.min(1,((x-a)*X+(z-b)*Z)/(X*X+Z*Z||1)));return Math.hypot(x-a-t*X,z-b-t*Z)<1.6});
 const before=u.navWhere;
 u.navWhere=(x,z)=>before(x,z)||own.some(({p,box:[a,b,c,d]})=>x>a&&x<b&&z>c&&z<d&&(inside(p.poly,x,z)||strip(p.way.path,x,z)));
 return u.roofPosts=list
}
