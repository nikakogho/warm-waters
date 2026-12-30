// Local signs of recovery. Render the gameplay systems' decisions, never
// infer control from casualties, district colour or a single rescue.
import {Batch} from '../world/batch.js';
import {L,SIGN} from '../world/textures.js';
import {sign} from '../world/arch.js';

const cream=0xfff3d6,maroon=0xbc283a,teal=0x397575,brass=0xb18a51,wood=0x8d6646;
const dark=0x3b3d3b;
const panel=(b,x,y,z,w,h,c)=>b.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],L.cloth,c);

// A cloth tied over the warning plate. Keep lettering square, leaving
// even margins on a wide metal checkpoint header.
function cover(b,x,y,z,w,h){
 panel(b,x,y,z,w,h,cream);
 for(const k of [-1,1])panel(b,x+k*w*.43,y,z+.012,w*.065,h,maroon);
 const side=Math.min(w*.73,h*.94);
 sign(b,(u,v,d)=>[u,v,z+d],x,y+(h-side)/2,side,side,SIGN.resist,.013,{board:false})
}

// The same five-cross flag as on the liberated street posts, hung flat
// to leave the road line and the view through the doorway unobstructed.
function cloth(b,x,y,z,w,h){
 panel(b,x,y,z,w,h,cream);
 panel(b,x,y,z+.01,w*.136,h,maroon);
 panel(b,x,y+.424*h,z+.012,w,h*.152,maroon);
 for(const i of [-1,1])for(const j of [-1,1]){
  const a=x+i*w*.28,d=y+h*(.5+j*.28),r=Math.min(h,w)*.097;
  panel(b,a,d-r,z+.01,.58*r,2*r,maroon);
  panel(b,a,d-r*.29,z+.012,2*r,.58*r,maroon)
 }
}
function pennants(b,x,y,z,w,n){
 const knot=i=>[x+w*(i/n-.5),y-Math.sin(i*Math.PI/n)*Math.min(.46,w*.092),z];
 for(let i=0;i<n;i++){
  const a=knot(i),d=knot(i+1);
  b.quad(a,d,[d[0],d[1]+.02,z],[a[0],a[1]+.02,z],L.burlap,wood);
  const tip=[(a[0]+d[0])/2,(a[1]+d[1])/2-Math.min(w/n*.86,.46),z+.066];
  b.tri(d,a,tip,L.cloth,[maroon,cream,teal,cream][i%4]);
  b.tri(a,d,tip,L.cloth,[maroon,cream,teal,cream][i%4])
 }
}

// Little objects on the pre-existing chest where the keys used to sit.
// Occupied compounds never display them, even after all the locks open.
function workshop(b,district){
 const box=(x,y,z,w,h,d,c,m=L.cloth)=>b.box(x,y,z,w,h,d,m,c);
 b.at(-9,.965,21,0,()=>{
  if(district==='baths'){
   for(let i=0;i<4;i++)box(.014*i,i*.089,0,.71,.089,.46,i%2?cream:teal)
  }else if(district==='stairs'){
   for(const x of [-.144,.144]){
    box(x,0,0,.202,.049,.426,dark);
    box(x,.048,0,.196,.134,.402,wood,L.burlap);
    box(x,.18,-.083,.19,.151,.21,wood,L.burlap);
    box(x,.33,-.08,.13,.007,.146,dark)
   }
  }else if(district==='liberty'){
   for(let i=0;i<5;i++)box(-.13+i*.014,i*.037,0,.408,.037,.29,i%2?cream:0xc7b490);
   box(.25,0,0,.196,.06,.235,maroon);
   b.cyl(.25,.06,0,.039,.17,7,L.woodTrim,wood,{r1:.064})
  }else if(district==='rustaveli'){
   // Painted scenery battens and half-used tins.
   for(const [j,c] of [teal,maroon,cream].entries()){
    const x=(j-1)*.283;
    b.cyl(x,0,0,.118,.21,8,L.metalWorn,c);
    b.cyl(x,.21,0,.1,.008,8,L.paint,c)
   }
   box(0,0,.23,1.09,.037,.076,wood,L.woodTrim)
  }else if(district==='vera'){
   box(0,0,0,.8,.16,.41,wood,L.planks);
   for(const i of [-1,0,1]){
    const x=i*.25;
    box(x,.16,0,.016,.37,.016,wood);
    for(const k of [-1,1])b.beam([x,.25,0],[x+.085*k,.46+.05*k,.03*k],.098,.075,L.cloth,0x729450)
   }
  }else{
   box(.18,0,0,.48,.295,.253,dark,L.metalWorn);
   box(.18,.087,.129,.345,.112,.015,brass);
   for(const k of [-1,1])b.cyl(.18+k*.145,.295,0,.031,.04,6,L.metal,k>0?maroon:cream);
   box(-.24,0,0,.056,.025,.47,brass,L.metal)
  }
 })
}

function prison(b,t){
 cover(b,-1.48,3.99,30.37,2.58,.805);
 for(const k of [-1,1]){
  cloth(b,k*5.29,1.38,30.47,1.84,1.3);
  b.at(k*26,0,k*25,k>0?Math.PI:0,()=>cover(b,0,2.9,2.055,2.17,.94))
 }
 pennants(b,0,4.05,29.58,6.52,13);
 cloth(b,0,2.96,-2.88,3.35,1.12);
 workshop(b,t.district)
}
function base(b,t){
 cover(b,0,4.76,54.5,3.13,.93);
 cover(b,-37,1.48,54.46,1.55,1.04);
 cover(b,0,4.1,27.43,2.22,.815);
 cover(b,-3.44,1.01,-30.68,1.97,1.39);
 cloth(b,0,3.85,-14.885,3.93,1.72);
 for(const k of [-1,1]){
  cloth(b,k*15,1.32,54.39,3.84,2.56);
  cloth(b,k*5.04,.95,27.315,2.35,1.52)
 }
 pennants(b,0,4.76,53.54,10.75,19);
 b.at(13.5,0,43.25,Math.PI,()=>pennants(b,0,2.61,.301,6.52,11))
}

function fort(b,t){
 const h=(x,z)=>t.at(x,z).y;
 cover(b,4,h(4,7)+.082,7.197,.94,.905);
 cover(b,-2.5,h(-2.5,-7)+.55,-6.77,1.42,1.38);
 for(const k of [-1,1])cloth(b,8*k,h(8*k,7)+.096,7.17,2.05,.865);
 if(t.id==='prison')for(const x of [-7,6])cover(b,x,h(x,-2.5)+.19,-.89,.73,.694)
}

function small(b,kind,t){
 if(kind==='army'){
  const q=t.hut;
  b.at(q.x,q.y,q.z,t.yaw,()=>{
   // Colour the tea stand's real roof edge, clear of its old signs.
   for(const k of [-1,1])b.at(0,0,0,k===1?0:Math.PI,()=>{
    pennants(b,0,2.19,1.02,1.92,7);
    panel(b,0,2.18,1.018,2,.11,teal)
   })
  });
  return
 }
 const q=kind==='post'?t.board:t.prints?.board?.[0];
 if(!q)return;
 b.at(q.x,q.y,q.z,q.yaw,()=>{
  if(kind==='depot'&&t.kind!=='lockup')cover(b,0,-.028,.048,q.w+.07,q.h+.066);
  else{
   // Preserve the existing home and resupply notices instead of covering
   // them. Attach the cords to the two upper corners of the board.
   for(const k of [-1,1])b.beam([k*q.w*.48,q.h-.04,.014],[k*q.w*.48,q.h+.51,.055],.026,.026,L.woodTrim,wood);
   pennants(b,0,q.h+.48,.055,q.w*.96,8)
  }
 })
}

export function reliefBatch(kind,t){
 const b=new Batch({chunk:0,name:'relief-'+kind+'-'+t.id});
 if(kind==='base'||kind==='prison')b.at(t.x,t.y,t.z,t.yaw,()=>{
  if(kind==='base')base(b,t);else prison(b,t)
 });
 else if(kind==='fort')b.at(t.x,0,t.z,t.yaw,()=>fort(b,t));
 else small(b,kind,t);
 return b
}

export function installSiteRelief(g){
 const u=g.world?.uptown,c=g.city;
 if(!u?.survey||g.replayId)return {};
 const entries=[];
 function add(kind,sites,test,range){
  for(const s of sites||[])entries.push({kind,t:s.site??s,on:()=>test(s),range})
 }
 add('base',u.bases,s=>s.state?.captured,210);
 add('prison',u.prisons,s=>s.state?.complete,180);
 add('fort',u.forts,s=>c.forts?.has(s.id),140);
 add('post',c.warOutposts?.posts,f=>f.taken,105);
 add('depot',c.warDepots?.sites,s=>s.off,105);
 add('army',c.army?.gates,q=>q.free===true,95);
 let due=0;
 function update(dt){
  if((due-=dt)>0)return;
  due=.2;
  const p=g.player.pos;
  for(const e of entries){
   const {t,range}=e,d2=(p.x-t.x)**2+(p.z-t.z)**2;
   const show=d2<range*range&&e.on();
   if(show&&!e.mesh){
    const batch=reliefBatch(e.kind,t);
    [e.mesh]=batch.build(g.scene,g.world.materials,{shadow:false})
   }
   if(!e.mesh)continue;
   if(d2>(range+85)**2){
    e.mesh.removeFromParent();e.mesh.geometry.dispose();e.mesh=null
   }else e.mesh.visible=!!show
  }
 }
 return {update,restore(){due=0}}
}
