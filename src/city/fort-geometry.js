import {barracks} from './fort-barracks.js';
import {fortSurfaces} from './fort-surfaces.js';
import {fortProps} from './fort-props.js';
import {fortSites} from './fort-sites.js';
import {sign} from '../world/arch.js';
import {L} from '../world/textures.js';
import {alarmUnit} from '../world/alarm-art.js';
import * as T from 'three';
export function buildForts(B,C,u,scene,mats=null){
 const sites=u.forts=fortSites(u);
 u.inFort=(x,z)=>sites.some(t=>t.inside(x,z));
 u.fortResume=(x,z)=>{
  const t=sites.find(q=>q.inside(x,z));
  if(!t)return null;
  const p=t.at(0,11);
  return [p.x,p.z]
 };
 for(const t of sites){
  t.liberate=()=>{}; // replaced by the same animated flag rig used in the Old City
  buildSite(B,C,t,scene);
  if(mats)placeCabinet(t,scene,mats)
 }
}

const steel=0x575b50, sand=0xc9b899;
function buildSite(B,C,t,scene){
 const {at,id}=t;
 const y=(x,z)=>at(x,z).y;
 function solid(x,z,w,h,d,mat=L.concrete,color=sand,surface='stone',base=-.27){
  const p=at(x,z);
  C.box(surface,p.x,p.y+base,p.z,w,h-base,d,t.yaw);
  if(mat===L.grating)B.kind='cutout';
  B.box(x,p.y+base,z,w,h-base,d,mat,color,{skip:base>0?'':'b'});
  B.kind='opaque';
 }
 const sheet=(x,z,w,h,d)=>solid(x,z,w,h,d,L.corrugated,steel,'metal');
 B.at(t.x,0,t.z,t.yaw,()=>{
  // Leave two side entrances and a gap behind the watch line. Street-facing
  // roadblocks can be vaulted; the freight pallet reaches a higher sightline.
  for(const side of [-1,1]){
   for(const x of [4,8,12,16])solid(side*x,7,3.99,1.16,.24);
   for(const x of [2.5,6.5,10.5,14.5,18.5]){
    if(side===-1&&x===10.5)continue;
    sheet(side*x,-7,4,2.32,.15)
   }
   sheet(side*19,-4, .17,2.35,6);
   sheet(side*19,5, .17,2.35,4);
  }
  solid(8,1,2.8,1.74,2.4,L.planks,0xb68f6c,'wood');
  solid(-8,1,3.6,.95,1.6,L.burlap,0x978966,'sand');
  {const p=at(-12,.5);C.box('metal',p.x,p.y-.27,p.z,.72,1.82,.46,t.yaw);
   B.box(-12,p.y-.27,.4,.66,1.74,.26,L.metalWorn,0xb03827)}
  solid(11,-3,1.2,1.36,.8,L.metalWorn,0x507365,'metal');
  solid(0,-2,.47,.46,.47);
  const f=at(0,-2);
  C.cyl('metal',f.x,f.y,f.z,.085,7,6);
  B.cyl(0,f.y,-2,.074,7,8,L.metal,0xc3cbd3);
  if(id==='prison'){
   for(const x of [-7,6]){
    solid(x,-2.5,4,1.05,2.9,L.brick,0xdfb496);
    solid(x,-2.5,4,2.95,2.9,L.grating,steel,'metal',1.05)
   }
  }else if(id==='depot'){
   for(const [x,z,w,h] of [[-7,-2.8,5,2.65],[5,-2.7,2.6,2.6],[-15,-2,3,1.5]])sheet(x,z,w,h,2.2)
  }else if(id==='radio'){
   for(const x of [-7,7])solid(x,-2.5,3,1.55,2,L.concrete,0x898d8c);
   solid(-7,-2.5,1.64,16,1.64,L.grating,steel,'metal',1.55)
  }else if(id==='fuel'){
   for(const x of [-7,6,-15]){
    const p=at(x,-2.5);
    C.cyl('metal',p.x,p.y-.2,p.z,1.37,3.43,14);
    B.cyl(x,p.y-.2,-2.5,1.37,3.43,20,L.metalWorn,0xebd8b3)
   }
  }else{
   for(const x of [-7,6]){
    sheet(x,-3.45,5,2.5,.18);
    for(const a of [-2.4,2.4])sheet(x+a,-2.2,.2,2.5,2.5);
    solid(x,-2,5.5,2.65,3.4,L.camo,0x979768,'metal',2.45)
   }
  }
  if(id==='barracks')barracks(B,t,solid);
  fortSurfaces(B,t);
  trim(B,t,y);
  fortProps(B,t);
  fieldPhone(B,t)
 });
 signals(t,scene)
}

// Shared blue call box on the street side of the front barricade. The
// bracket bridges the joint between two concrete slabs on the sloping road.
function fieldPhone(B,t){
 const navy=0x153357,blue=0x168dea,ivory=0xfff6d3,rubber=0x22272b;
 B.at(-14,t.phone.y,7.24,0,()=>{
  const box=(x,y,z,w,h,d,c,l=L.paint)=>B.box(x,y,z,w,h,d,l,c,{skip:'k'});
  box(0,-.26,-.09,.43,.48,.074,navy);
  box(0,-.24,-.03,.395,.437,.096,blue);
  box(0,.193,.005,.45,.024,.245,0x0069bf);
  B.with(1,()=>{
   // White handset pictogram on the folded rain hood.
   box(0,.14,.12,.446,.07,.016,blue);
   const stripe=(x,y,w,h)=>box(x,y,.13,w,h,.005,ivory);
   stripe(0,.17,.112,.012);
   for(const side of [-1,1]){
    stripe(side*.06,.157,.038,.018);
    stripe(side*.066,.15,.033,.01)
   }
   // Bakelite receiver with flared earpieces, rubber boots and steel cradle.
   for(const h of [.065,-.185])box(-.105,h,.034,.101,.04,.04,0x909995,L.metal);
   B.lathe(-.105,-.188,.067,[[0,0],[.048,.004],[.049,.028],[.043,.05],[.024,.075],
    [.021,.227],[.045,.25],[.049,.281],[.044,.298],[0,.302]],10,L.paint,rubber);
   const cord=[[-.105,-.18,.07],[-.14,-.28,.065],[-.14,-.368,.052],[-.115,-.41,.041],
    [-.066,-.433,.027],[.024,-.424,.014],[.066,-.39,0],[.084,-.314,-.013],[.084,-.23,-.016]];
   for(let i=1;i<cord.length;i++)B.beam(cord[i-1],cord[i],.014,.014,L.paint,rubber);
   box(.072,-.161,.025,.16,.21,.024,navy);
   box(.072,.07,.022,.16,.046,.011,ivory);
   for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)
    box(.072+j*.046,-.148+i*.049,.042,.035,.035,.016,i===0&&j===1?0xffac24:0xa7b2ad,L.metal);
   for(const y of [0,.014,.028])box(.072,.075+y,.029,.115,.005,.005,navy);
   for(const x of [-.165,.165])for(const y of [-.216,.093])box(x,y,.02,.014,.014,.01,0xb7c9cb,L.metal)
  })
 })
}

// The high-detail pieces share the street material atlas and follow the
// ordinary world detail tiers. No additional textures, lights or shadow maps.
function trim(B,t,y){
 const {id}=t,iron=0x414844,yellow=0xffbd2c;
 const box=(x,Y,z,w,h,d,col=iron,l=L.metal)=>B.box(x,Y,z,w,h,d,l,col,{skip:''});
 B.with(1,()=>{
  sign(B,(a,h,d)=>[a,h,7.12+d],4,y(4,7)+.12,.82,.82,19,.04);
  sign(B,(a,h,d)=>[a,h,-6.86+d],-2.5,y(-2.5,-7)+.63,1.23,1.22,22,.04);
  const cord=u=>[16.8*u-8.4,y(-8.4,-7)*(1-u)+y(8.4,-7)*u+3.74-Math.sin(u*Math.PI)*.85,-7];
  for(let i=0;i<10;i++)B.beam(cord(i/10),cord((i+1)/10),.026,.026,L.metal,0x221e19);

  for(const side of [-1,1]){
   for(const x of [4,8,12,16]){
    const base=y(x*side,7);
    box(x*side,base+1.045,7,3.99,.117,.262,iron);
    for(const a of [-1.6,-.8,0,.8,1.6])box(x*side+a,base+1.048,7,.42,.116,.27,yellow,L.paint)
   }
   for(const x of [2.5,6.5,10.5,14.5,18.5]){
    if(side===-1&&x===10.5)continue;
    const base=y(x*side,-7);
    for(const n of [0,2])box(x*side,base+.22+n,-7,4,.1,.19);
    box(x*side,base-.1,-7,.095,2.58,.22)
   }
  }
  for(const x of [8.98,7.02])box(x,y(8,1)-.1,1,.088,1.88,2.43,0x687065);
  for(const x of [-9.6,-8.5,-7.4,-6.4])box(x,y(-8,1)-.1,1,.085,1.07,1.63,0x725b47,L.woodTrim);
  const c=y(11,-3);
  box(11,c+.97,-2.58,.88,.29,.055);
  box(11,c+1.36,-3,1.32,.09,.93,yellow);
  for(let j=0;j<5;j++)box(11,c+.27+j*.084,-2.586,.78,.044,.045);
  for(const x of [-8.4,8.4]){
   const h=y(x,-7);
   B.cyl(x,h,-7,.052,4,6,L.metal,0x686862);
   box(x,h+3.81,-6.82,.74,.39,.29);
   box(x,h+3.86,-6.656,.63,.295,.04,0xffedbf,L.paint)
  }
 });
 if(id==='radio'){
  const h=y(-7,-2.5);
  for(const a of [-1,1])for(const b of [-1,1]){
   const x=-7+.85*a,z=-2.5+.85*b;
   for(let j=0;j<5;j++){
    const Y=h+1.55+j*2.9,col=j%2?0xe8e4dd:0xc63221;
    box(x,Y,z,.16,2.9,.16,col);
    B.beam([x,Y,z],[x-a*1.7,Y+2.9,z],.066,.066,L.metal,col);
    B.beam([x,Y,z],[x,Y+2.9,z-b*1.7],.066,.066,L.metal,col)
   }
  }
  for(const sign of [-1,1])box(-7+sign,h+13.1,-1.37,.38,2.9,.26,0xefdfce);
  B.cyl(-7,h+16,-2.5,.053,3.8,7,L.metal,iron)
 }
 if(id==='fuel')for(const x of [-7,6,-15]){
  const h=y(x,-2.5);
  for(const n of [.33,2.38,3.17])B.cyl(x,h+n,-2.5,1.389,n===2.38?.34:.078,20,L.metal,n===2.38?0xd74e22:iron,{cap:false});
  B.lathe(x,h+3.23,-2.5,[[1.37,0],[.5,.27],[.42,.42],[0,.42]],16,L.metal,0x9c9786)
 }
 if(id==='prison')for(const x of [-7,6]){
  const h=y(x,-2.5);
  box(x,h+2.95,-2.5,4.23,.155,3.12);
  for(const a of [-1.95,-.85,.85,1.95])box(x+a,h+1,-1.02,.074,2,.09);
  for(const n of [1.09,2.68])box(x,h+n,-1.02,3.98,.095,.095)
 }
 if(id==='depot')for(const [x,z,w,h] of [[-7,-2.8,5,2.65],[5,-2.7,2.6,2.6],[-15,-2,3,1.5]]){
  const Y=y(x,z);
  for(const n of [.07,h-.13])box(x,Y+n,z,w+.06,.13,2.27);
  for(const a of [-.48,-.24,0,.24,.48])box(x+a*w,Y,z+1.13,.073,h,.062);
  box(x+.21*w,Y+h-.58,z+1.15,.46,.32,.036,0xefce6a)
 }
 if(id==='barracks')for(const x of [-7,6]){
  const h=y(x,-2);
  for(const a of [-1,1]){
   B.beam([x,h+3.7,-.23],[x+2.95*a,h+2.48,-.23],.13,.17,L.metal,iron);
   B.quad([x,h+3.7,-.23],[x,h+3.7,-3.9],[x+a*2.95,h+2.48,-3.9],[x+a*2.95,h+2.48,-.23],L.camo,0x9b926f);
   B.quad([x,h+3.7,-.23],[x+a*2.95,h+2.48,-.23],[x+a*2.95,h+2.48,-3.9],[x,h+3.7,-3.9],L.camo,0x9b926f)
  }
 }
}

// The detailed alarm cabinet's shapes exist once. Each yard shows it within
// 80 m; further off only the plain box inside it, in the street batch, is left.
function placeCabinet(t,scene,mats){
 const unit=alarmUnit('yard').finish(mats),lod=new T.LOD(),p=t.at(-12,.5),{mute}=t;
 lod.name='yard-alarm';lod.addLevel(unit.group,0);lod.addLevel(new T.Object3D(),80);
 lod.position.copy(p);lod.rotation.y=t.yaw;scene.add(lod);
 t.mute=on=>{mute(on);unit.glow(on?0:.8)};
 const {smash}=t;
 t.smash=on=>{smash(on);unit.smash(on)}
}

// One small unlit indicator batch per yard. Updating a status only changes
// the appropriate vertex colours when the control is operated or restored.
function geomPlace(g,count){
 const a=g.getAttribute('position'),y=Float32Array.from({length:count},(_,i)=>a.getY(i));
 return gone=>{for(let i=0;i<count;i++)a.setY(i,gone?y[0]:y[i]);a.needsUpdate=true}
}
function signals(t,scene){
 const geom=new T.CylinderGeometry(.06,.072,.03,18).rotateX(Math.PI/2).toNonIndexed();
 const lamp=geom.getAttribute('position'),count=lamp.count,p=[];
 for(const [x,y,z] of [[-12,1.26,.78],[11,1.12,-2.53]]){
  const base=t.at(x,z,y).y;
  for(let i=0;i<count;i++)p.push(x+lamp.getX(i),base+lamp.getY(i),z+lamp.getZ(i))
 }
 const g=new T.BufferGeometry(),colors=new T.Float32BufferAttribute(new Float32Array(p.length),3);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',colors);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
 m.position.set(t.x,0,t.z);m.rotation.y=t.yaw;scene.add(m);
 const status=(index,color)=>on=>{
  const rgb=new T.Color(on?0x231e18:color);
  for(let i=0;i<count;i++)colors.setXYZ(index*count+i,rgb.r*2,rgb.g*2,rgb.b*2);
  colors.needsUpdate=true
 };
 t.mute=status(0,0xff2214);t.sabotage=status(1,0xffc62b);
 // the lamp of a wrecked box is gone with its door
 const place=geomPlace(g,count);t.smash=on=>place(on);
 t.mute(false);t.sabotage(false)
}
