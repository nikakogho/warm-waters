// Fictional occupation fleet. Local +Z is forward, Y starts on the road.
// All details are cosmetic. The kit and the driving simulation own collision.
import * as THREE from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

const paint=0x646c50,light=0x798264,dark=0x474d39,steel=0x565850,
 black=0x232624,tyre=0x292a28,glass=0x34484e,amber=0xd88b36,red=0x992d1a,cream=0xe0d8ae;
const both=[-1,1],tau=Math.PI*2;

export function fleet(B,kind,detail='street'){
 const box=(x,y,z,w,h,d,c=paint,l=L.metal)=>B.box(x,y-h/2,z,w,h,d,l,c,{skip:'',ao:.79});
 const rod=(a,b,w=.024,c=steel,h=w)=>B.beam(a,b,w,h,L.metal,c,{caps:1});
 // Move cosmetic layers to the existing middle-distance stream. The movable
 // Two Cups vehicle uses an unchunked batch and always keeps its detail.
 const near=f=>detail==='street'&&B.chunk?B.with(1,f):detail!=='far'&&f();
 const close=f=>detail==='street'&&B.chunk?B.with(2,f):detail!=='far'&&f();
 const face=(verts,c,l=L.metal)=>B.quad(...verts,l,c);
 function lamp(x,y,z,r){
  // Inset reflector with a steel guard.
  box(x,y,z,r*2.28,r*2.28,.07,black);
  const circle=(i,r,z)=>[x+Math.cos(i*tau/12)*r,y+Math.sin(i*tau/12)*r,z];
  for(let i=0;i<12;i++){
   const a=circle(i,r,z+.046),b=circle(i+1,r,z+.046);
   face([a,circle(i,r*1.12,z+.05),circle(i+1,r*1.12,z+.05),b],steel);
   B.tri([x,y,z+.046],a,b,L.cloth,cream);
  }
  near(()=>{for(const side of both)box(x+side*.37*r,y,z+.066,.012,2.1*r,.017,black)});
 }
 function stow(x,y,z,w,h,d){
  box(x,y,z,w,h,d,dark,L.cloth);
  box(x,y+h*.36,z,w+.022,h*.26,d+.022,light,L.cloth);
  for(const s of both)box(x,y,z+s*d*.3,w+.035,h+.015,.036,black,L.cloth);
 }
 function grille(x,y,z,w,h){
  box(x,y,z,w,h,.036,black);
  for(let j=0;j<8;j++)box(x,y+(j-3.5)*h/8,z+.026,w,.016,.018,steel);
  box(x,y,z+.035,w*.048,h,.025,paint);
 }
 function tire(s,z,x,r,w){
  const point=(a,d,rad)=>[s*(x+d*w),r+rad*r*Math.sin(a),z+rad*r*Math.cos(a)];
  function ring(a,b,u,v,c,l){
   const q=[point(a,...u),point(b,...u),point(b,...v),point(a,...v)];
   if(s>0)q.reverse();
   face(q,c,l);
  }
  const section=[[-.5,0],[-.5,.87],[-.38,.975],[.38,.975],[.50,.87],[.50,.57],[.51,.54],[.44,.43],[.44,.25],[.6,.21],[.6,0]];
  for(let j=0;j<18;j++){
   const a=tau*j/18,b=tau*(j+1)/18;
   for(let k=1;k<section.length;k++)ring(a,b,section[k-1],section[k],k<6?tyre:k===6?steel:k===7?black:k<9?dark:paint,k<6?L.cloth:L.metal);
  }
  near(()=>{
   for(let j=0;j<24;j++){
    const a=tau*j/24;
    for(const u of both)rod(point(a,0,.974),point(a+.077,u*.4,.974),.052,0x343331,.038);
   }
   for(let j=0;j<8;j++){
    const a=tau*j/8;box(...point(a,.48,.31),.04,.033,.033,steel);
   }
  });
 }
 if(kind==='cargo-flap'){
  for(let i=0;i<16;i++){
   const arc=j=>{
    const a=Math.PI*j/16;
    return [1.196*Math.cos(a),Math.min(1.35,Math.sin(a)*1.74)-1.35,0]
   };
   B.tri(arc(i+1),arc(i),[0,-1.35,0],L.cloth,0x494c3d)
  }
  for(const s of both)rod([s*.084,-1.332,-.016],[s*.084,-.045,-.016],.036,0x80795a);
  return
 }
 // Shared helmeted upper body. Its local origin sits at the seat pan.
 if(kind==='helm'){
  const ring=(x,y,z,r,h,c)=>B.lathe(x,y,z,[[r*.73,0],[r,.03],[r,h-.04],[r*.72,h],[0,h]],10,L.cloth,c);
  ring(0,0,0,.206,.48,0x4b573c);
  box(0,.235,.161,.32,.345,.088,0x343d2c);
  ring(0,.452,.021,.113,.228,0x97674a);
  ring(0,.492,.022,.122,.093,0x32352d);
  ring(0,.632,.004,.15,.143,0x5b6448);
  box(0,.646,.128,.238,.027,.082,0x4d543f);
  box(0,.581,.142,.045,.067,.034,0xa77a5b);
  for(const s of both){
   box(s*.055,.606,.129,.078,.024,.021,black);
   box(s*.125,.583,.003,.039,.106,.085,0x252c26);
   rod([s*.18,.427,0],[s*.249,.192,.127],.121,paint);
   rod([s*.249,.192,.127],[s*.156,.258,.356],.105,dark);
   box(s*.154,.257,.361,.092,.087,.099,0x33312a);
   box(s*.078,.197,.216,.12,.166,.058,0x5a6042)
  }
  rod([.133,.555,.026],[.079,.533,.167],.012,black);
  return
 }
 // Two rigid passengers are seen only through the lifting rear curtain.
 // The transport owns their cover and ballistic damage until dismount.
 if(kind==='bench-rifleman'||kind==='bench-heavy'){
  const heavy=kind==='bench-heavy',olive=heavy?0x475043:0x647050;
  const ring=(x,y,z,r,h,c)=>B.lathe(x,y,z,[[r*.75,0],[r,.035],[r,h-.04],[r*.72,h],[0,h]],10,L.cloth,c);
  ring(0,1.75,0,heavy?.231:.21,.506,olive);
  ring(0,2.21,-.041,.115,.249,0x91634a);
  ring(0,2.265,-.052,.119,.112,black);
  ring(0,2.38,-.049,.148,.14,paint);
  box(0,2.325,-.167,.192,.053,.032,0x413932);
  box(0,2.373,-.163,.206,.043,.065,0x292c1e);
  box(0,1.99,-.195,.318,.365,.105,dark);
  for(const side of both){
   const x=side*.125;
   rod([x,1.8,0],[x*1.17,1.819,-.42],.149,olive);
   rod([x*1.17,1.819,-.42],[x*1.25,1.461,-.45],.133,dark);
   box(x*1.25,1.457,-.48,.14,.135,.26,black);
   rod([x*1.72,2.175,-.036],[x*2,1.916,-.159],.127,olive);
   rod([x*2,1.916,-.159],[x,1.949,-.349],.119,olive);
   box(x,1.941,-.359,.094,.082,.112,black);
   box(side*.087,1.951,-.26,.136,.158,.076,paint);
   if(heavy)box(side*.245,2.11,-.065,.133,.19,.196,dark)
  }
  rod([-.282,1.846,-.344],[.294,2.052,-.364],.062,black);
  rod([.235,2.032,-.363],[.472,2.111,-.363],.031,steel);
  return
 }
 if(kind==='scout'){
  // Open crew compartment and sight lines retained. Side armour stays below
  // the top of the existing damage hull. Model faces -Z in the driving rig.
  grille(0,.81,1.79,.64,.28);
  for(const s of both){
   lamp(s*.43,.82,1.802,.088);
   box(.83*s,.69,.01,.05,.57,1.14,paint,L.metalWorn);
   box(.83*s,.98,.01,.067,.035,1.14,dark);
   stow(.81*s,.73,-1.14,.19,.3,.59);
   for(const z of [-.47,.39])box(.861*s,.69,z,.024,.44,.045,steel);
   rod([s*.55,.56,1.88],[s*.55,.982,1.88],.04,black);
   rod([s*.55,.982,1.88],[0,.982,1.88],.04,black);
   box(s*.61,.59,1.911,.11,.054,.039,amber);
  }
  return;
 }
 const apc=kind==='apc';
 box(0,.694,0,1.26,.35,5.95,black);
 for(const z of apc?[-2.17,-.75,.75,2.17]:[-2.3,-1.15,2.2]){
  box(0,.52,z,apc?2.45:2,.14,.20,black);
  for(const s of both)tire(s,z,apc?1.22:1,apc?.55:.5,apc?.39:.34);
 }
 // Body from transverse sections, each plane rolled in from the belt line.
 function hull(prof){
  const loop=([z,w,y,tw,ty])=>[[-w,y,z],[w,y,z],[tw,ty,z],[-tw,ty,z]];
  const sections=prof.map(loop);
  face([...sections[0]].reverse(),dark);
  for(let i=1;i<sections.length;i++)for(let k=0;k<4;k++){
   const a=sections[i-1],b=sections[i],n=(k+1)%4;
   face([a[k],a[n],b[n],b[k]],k===2?light:k===0?black:paint,L.metal);
  }
  face(sections.at(-1),paint,L.metalWorn);
 }
 if(apc){
  hull([[-3.18,1.33,1.14,1.15,1.60],[-2.7,1.37,1.11,1.06,2.02],[1.57,1.37,1.11,1.06,2.02],[2.48,1.35,1.13,1.12,1.57],[3.19,1.19,1.12,1.14,1.24]]);
  box(0,.99,0,2.02,.65,5.76,dark);
  B.lathe(0,2.02,-.3,[[.84,0],[.84,.11],[.71,.13],[.64,.43],[.41,.57],[0,.57]],16,L.metalWorn,paint,{smooth:false});
  B.cyl(0,2.59,-.3,.382,.066,16,L.metal,dark);
  box(0,2.37,.36,.37,.29,.39,dark);
  rod([0,2.39,.55],[0,2.52,2.48],.082,black);
  rod([0,2.376,.56],[0,2.433,1.23],.145,steel);
  rod([0,2.5,2.3],[0,2.52,2.56],.117,black);
  for(const s of both){
   box(s*1.35,1.16,-.05,.27,.082,5.74,dark);
   for(const z of [-2.31,-1.42,1.12,2.18])box(s*1.31,1.365,z,.24,.31,.79,paint);
   const pane=(y,z)=>[s*.49,y,z];
   rod(pane(1.79,2.064),pane(1.951,1.746),.74,black,.061);
   rod(pane(1.813,2.053),pane(1.937,1.802),.64,glass,.067);
   lamp(s*.88,1.371,3.005,.1);
   box(s*.88,1.252,2.98,.32,.075,.25,dark);
   box(s*1.12,1.304,-3.2,.22,.116,.05,red);
   B.cyl(s*.65,2.02,1.12,.317,.049,14,L.metal,dark);
   near(()=>{
    rod([s*.93,2.12,.71],[s*.93,2.12,-2.36],.028,steel);
    for(const z of [-2.36,-1.27,-.21,.71])rod([s*.93,2.017,z],[s*.93,2.12,z]);
    for(let i=0;i<4;i++){
     const z=-2.27+.84*i;
     box(s*1.14,1.805,z,.165,.15,.348,dark);
     box(s*1.228,1.811,z,.025,.073,.293,black);
     box(s*1.227,1.9,z,.075,.031,.378,paint);
    }
    stow(s*1.171,1.693,-1.71,.29,.368,1.049);
    for(const z of [-2.31,-1.42,1.12,2.18])box(s*1.434,1.39,z,.024,.064,.14,black);
    for(const z of [-.79,.15])rod([s*1.353,1.16,z],[s*1.052,2.033,z],.038,dark);
    for(let j=0;j<4;j++)box(s*.497,2.048,-2.49+j*.18,.74,.054,.118,black);
    rod([s*.51,2.267,-.04],[s*.71,2.38,.34],.096,dark);
    box(s*.28,2.571,-.13,.156,.195,.184,dark);
    box(s*.28,2.594,-.032,.128,.059,.024,glass);
    for(const z of [-.71,.06])box(s*1.41,1.293,z,.043,.141,.097,steel);
   });
  }
  near(()=>{
   rod([.77,2.02,-1.35],[.77,3.5,-1.58],.013,black);
   box(.77,2.115,-1.35,.101,.19,.101,dark);
   for(const s of both)rod([s*.128,2.649,-.32],[s*.128,2.72,-.32]);
   rod([-.128,2.72,-.32],[.128,2.72,-.32]);
  });
  near(()=>{
   box(0,1.36,-3.196,1.66,.415,.052,dark);
   for(const s of both){
    box(s*.412,1.36,-3.235,.786,.342,.035,paint);
    box(s*.65,1.315,-3.255,.114,.066,.019,black);
    rod([s*.71,1.369,2.951],[s*.71,1.598,2.919],.02,dark);
    rod([s*.71,1.598,2.919],[s*1.033,1.598,2.919],.02,dark);
    rod([s*1.033,1.598,2.919],[s*1.033,1.369,2.951],.02,dark);
    for(const y of [1.23,1.49])box(s*.82,y,-3.264,.111,.042,.05,steel);
    for(const z of [-2.63,-2.02,-1.61,-1.24,.94,1.36,1.86,2.47])box(s*1.439,1.395,z,.038,.268,.048,dark);
    for(let j=0;j<4;j++)rod([s*.70,2.046,.015+j*.215],[s*.832,2.177,.082+j*.215],.061,steel);
   }
  });
  close(()=>{for(const s of both)for(let j=0;j<21;j++)box(s*1.49,1.17,-2.68+j*.26,.016,.031,.031,steel)});
  return;
 }
 // Long bonnet, split windscreen, rounded ribs under sagging canvas.
 if(kind==='shuttle'){
  // An open cab allows the same nearest-surface ray test on occupants,
  // bonnet, uprights and dash. Only the moving military truck uses this.
  box(0,1.46,1.55,2.22,.92,1.39);
  box(0,2.307,.914,2.09,.91,.103,dark);
  box(0,1.936,2.078,2.115,.116,.303,black);
  for(const x of [-1.023,0,1.023])rod([x,1.965,2.235],[x,2.775,1.99],.068,paint);
  for(const s of both){
   box(s*1.054,2.31,1.035,.113,.862,.174);
   box(s*.516,2.07,1.156,.496,.488,.13,black)
  }
  const rim=i=>[.51+.198*Math.cos(i*Math.PI/6),2.027+.115*Math.sin(i*Math.PI/6),1.859+.158*Math.sin(i*Math.PI/6)];
  for(let i=0;i<12;i++)rod(rim(i),rim(i+1),.027,black);
  rod(rim(0),rim(6),.042,black);
  rod([.51,1.822,1.99],[.51,2.027,1.86],.059,black)
 }else hull([[.87,1.11,1,1.03,2.78],[1.99,1.11,1,1.03,2.78],[2.26,1.11,1,1.08,1.9]]);
 box(0,2.813,1.43,2.17,.103,1.26,light,L.metalWorn);
 hull([[2.19,.775,1.086,.69,1.916],[3.239,.775,1.086,.69,1.823]]);
 box(0,.862,3.292,2.398,.266,.333,dark);
 grille(0,1.405,3.256,1.288,.703);
 box(0,1.178,-1.281,2.362,.404,4.03,dark);
 for(const s of both){
  const pane=(y,z)=>[s*.503,y,z];
  if(kind!=='shuttle'){
  rod(pane(1.986,2.239),pane(2.697,2.027),.974,black,.055);
  rod(pane(2.028,2.239),pane(2.653,2.054),.883,glass,.061);
  box(s*1.103,2.322,1.54,.072,.732,.974,black);
  box(s*1.146,2.332,1.54,.027,.653,.881,glass);
  }
  box(s*1.117,1.515,1.492,.075,.888,1.116,paint,L.metalWorn);
  box(s*1.135,.819,1.114,.26,.114,1.122,black);
  box(s*.946,1.294,2.477,.483,.37,1.478,dark);
  lamp(s*.8,1.456,3.252,.132);
  box(s*1.051,1.444,3.234,.114,.103,.101,amber);
  box(s*1.125,1.419,-1.288,.156,.542,4.015,paint,L.metalWorn);
  box(s*1.083,1.067,-3.317,.211,.11,.042,red);
  near(()=>{
   for(let j=0;j<6;j++)box(s*.734,1.692,2.414+j*.107,.024,.189,.055,black);
   for(const z of [1.052,1.915])box(s*1.165,1.55,z,.04,.51,.042,dark);
   for(const y of [1.297,1.675])box(s*1.178,y,1.947,.069,.058,.103,steel);
   rod([s*.665,1.103,3.405],[s*.665,1.763,3.405],.046,dark);
   rod([s*.665,1.763,3.405],[0,1.763,3.405],.046,dark);
   rod([s*.665,.906,3.405],[s*.665,1.103,3.405],.046,dark);
   rod([s*1.103,2.251,1.96],[s*1.33,2.486,2.076],.037);
   box(s*1.336,2.425,2.076,.17,.354,.076,black);
   box(s*1.336,2.425,2.032,.139,.314,.018,glass);
   box(s*1.167,1.832,1.154,.06,.042,.174,black);
   rod([s*.74,1.989,2.29],[s*.245,2.388,2.163],.024,black);
   box(s*1.181,1.204,1.25,.11,.054,.757,dark);
   box(s*1.184,2.331,1.759,.025,.653,.035,dark);
   stow(s*1.03,.802,-.181,.263,.516,1.039);
   for(let i=0;i<7;i++){
    const z=-3.216+i*.638;
    box(s*1.209,1.396,z,.063,.61,.078,dark);
    rod([s*1.205,1.62,z],[s*1.191,2.26,z],.026,0x655b43);
   }
  });
 }
 const arc=(i,z)=>{
  const a=Math.PI*i/16,side=Math.cos(a),t=Math.sin(a);
  const sag=.045*Math.sin((z+.04)*Math.PI/.65)**2;
  return [side*(1.198-sag),1.669+Math.min(1.355,t*1.74)-sag*t,z];
 };
 for(let i=0;i<16;i++){
  for(let j=0;j<12;j++){
   const z=.676-j*.325;
   const panel=[arc(i,z),arc(i,z-.325),arc(i+1,z-.325),arc(i+1,z)];
   face(panel,j%2?0x85836d:0x797960,L.cloth);
   if(kind==='shuttle')face(panel.reverse(),0x454839,L.cloth);
  }
  for(const z of [.676,-3.224]){
   const q=[arc(i,z),arc(i+1,z),[0,1.669,z]];
   if(z<0&&kind==='shuttle')continue;
   if(z<0)q.reverse();
   B.tri(...q,L.cloth,z<0?0x494c3d:dark);
  }
 }
 if(kind==='shuttle'){
  box(0,1.683,-2.424,1.91,.142,.432,0x353a32);
  for(const side of both)box(side*.82,1.502,-2.424,.091,.37,.28,steel);
  box(0,2.957,-3.231,1.54,.128,.152,paint,L.cloth)
 }
 box(0,1.426,-3.259,2.336,.549,.098,paint,L.metalWorn);
 near(()=>{
  if(kind!=='shuttle')for(const s of both)rod([s*.084,1.684,-3.239],[s*.084,2.966,-3.239],.036,0x80795a);
  for(let i=0;i<5;i++)box(-.82+i*.412,2.893,1.955,.115,.083,.088,amber);
  box(0,.865,3.48,.52,.141,.036,black);
  for(let i=0;i<7;i++)box(-.175+i*.056,.866,3.501,.025,.071,.007,cream);
 });
}

// Cutscene and driving meshes use standard materials. Decode the static batch's
// square-root RGB encoding and drop its atlas data for the dynamic renderer.
export function fleetGeometry(kind,detail='far'){
 const b=new Batch({chunk:0});fleet(b,kind,detail);
 const g=b.geometry([...b.b.values()][0]);
 const a=g.attributes.color,c=new Float32Array(a.count*3);
 for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)c[3*i+j]=(a.array[4*i+j]/255)**2;
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('fx');
 return g;
}
