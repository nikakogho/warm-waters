// Fictional occupation fleet. Local +Z is forward, Y starts on the road.
// All details are cosmetic. The kit and the driving simulation own collision.
import * as THREE from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {person} from './figures.js';

const paint=0x646c50,light=0x798264,dark=0x474d39,steel=0x565850,
 black=0x232624,tyre=0x292a28,glass=0x34484e,amber=0xd88b36,red=0x992d1a,cream=0xe0d8ae;
const both=[-1,1],tau=Math.PI*2;

// options for a drivable copy: tires:false and wheel:false leave out the tyres and the truck's
// steering wheel, part:'tire' is one tyre of that vehicle around its own hub, outside at +x
export function fleet(B,kind,detail='street',{tires=true,wheel=true,part=null}={}){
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
  const point=(a,d,rad)=>[s*(x+d*w),(part?0:r)+rad*r*Math.sin(a),z+rad*r*Math.cos(a)];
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
 // Seated crew, see figures.js. The local origin sits at the seat pan.
 if(kind==='helm'){person(B,{goggles:true});return}
 if(kind==='helm-passenger'){person(B,{arms:'rest'});return}
 // Two rigid passengers are seen only through the lifting rear curtain.
 // The transport owns their cover and ballistic damage until dismount.
 if(kind==='bench-rifleman'||kind==='bench-heavy'){
  const heavy=kind==='bench-heavy';
  B.at(0,1.75,0,Math.PI,()=>person(B,{arms:'rifle',legs:'bench',heavy,masked:heavy}));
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
 if(part==='tire'){tire(1,0,0,apc?.55:.5,apc?.39:.34);return}
 box(0,.694,0,1.26,.35,5.95,black);
 for(const z of apc?[-2.17,-.75,.75,2.17]:[-2.3,-1.15,2.2]){
  box(0,.52,z,apc?2.45:2,.14,.20,black);
  if(tires)for(const s of both)tire(s,z,apc?1.22:1,apc?.55:.5,apc?.39:.34);
 }
 // Body from transverse sections, each plane rolled in from the belt line.
 // `hole`: [section, x0, x1, z0, z1] leaves a rectangular opening in a level roof.
 function hull(prof,hole){
  const loop=([z,w,y,tw,ty])=>[[-w,y,z],[w,y,z],[tw,ty,z],[-tw,ty,z]];
  const sections=prof.map(loop);
  face([...sections[0]].reverse(),dark);
  for(let i=1;i<sections.length;i++)for(let k=0;k<4;k++){
   const a=sections[i-1],b=sections[i],n=(k+1)%4;
   if(k===2&&hole?.[0]===i){
    const [,x0,x1,z0,z1]=hole,y=a[2][1],[w,za,zb]=[a[2][0],a[2][2],b[2][2]];
    for(const [l,h,f,t] of [[-w,w,za,z0],[-w,w,z1,zb],[-w,x0,z0,z1],[x1,w,z0,z1]])face([[h,y,f],[l,y,f],[l,y,t],[h,y,t]],light,L.metal);
    continue
   }
   face([a[k],a[n],b[n],b[k]],k===2?light:k===0?black:paint,L.metal);
  }
  face(sections.at(-1),paint,L.metalWorn);
 }
 // The moving carrier has a man in each open hatch. src/city/life.js turns
 // every triangle above 2.014 with the turret, so each triangle of the
 // driver's hatch keeps one corner below that line.
 const manned=apc&&detail==='near';
 function hatches(){
  const loop=(y,q)=>[[.37-q,y,.84-q],[.93+q,y,.84-q],[.93+q,y,1.4+q],[.37-q,y,1.4+q]];
  const low=loop(2.012,.055),top=loop(2.06,0),deep=loop(1.42,-.02);
  for(let k=0;k<4;k++){const n=(k+1)%4;face([low[n],low[k],top[k],top[n]],dark);face([top[n],top[k],deep[k],deep[n]],black)}
  face([deep[3],deep[2],deep[1],deep[0]],black);
  // lid folded outboard on its hinge, padded inside
  box(1.21,2.045,1.12,.46,.045,.54,paint);box(1.21,2.078,1.12,.38,.026,.45,black,L.cloth);
  for(const z of [.95,1.29])box(.975,2.05,z,.07,.06,.08,steel);
  B.lathe(-.65,2.012,1.12,[[.33,0],[0,.056]],14,L.metal,dark,{smooth:false});
  // commander's ring and the lid lying back on the turret
  B.lathe(0,2.575,-.3,[[.385,0],[.385,.085],[.3,.095],[.285,.012],[0,.012]],18,L.metal,dark,{smooth:false});
  B.at(0,2.585,-.86,0,()=>{B.lathe(0,0,0,[[.29,0],[.29,.045],[.25,.06],[0,.06]],16,L.metal,paint,{smooth:false});rod([-.1,.085,0],[.1,.085,0],.022)});
  for(const s of both)rod([s*.13,2.61,-.8],[s*.13,2.61,-.62],.045,steel)
 }
 if(apc){
  hull([[-3.18,1.33,1.14,1.15,1.60],[-2.7,1.37,1.11,1.06,2.02],[1.57,1.37,1.11,1.06,2.02],[2.48,1.35,1.13,1.12,1.57],[3.19,1.19,1.12,1.14,1.24]],manned&&[2,.37,.93,.84,1.4]);
  if(manned)hatches();
  box(0,.99,0,2.02,.65,5.76,dark);
  B.lathe(0,2.02,-.3,[[.84,0],[.84,.11],[.71,.13],[.64,.43],[.41,.57],[0,.57]],16,L.metalWorn,paint,{smooth:false});
  if(!manned)B.cyl(0,2.59,-.3,.382,.066,16,L.metal,dark);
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
   if(!manned)B.cyl(s*.65,2.02,1.12,.317,.049,14,L.metal,dark);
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
   if(manned)return;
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
 // Seats, dash and the small things two men leave in a cab. Everything stays
 // below the window line or behind the crew, so no new cover is added.
 function cabin(){
  box(0,1.63,2.155,2.2,.56,.07,dark); // firewall
  box(0,1.62,.914,2.09,.5,.1,dark);
  const cushion=0x3f3a30,piping=0x5a5344,dial=0xc9c6ae;
  for(const s of both){
   const x=s*.51;
   box(x,1.56,1.5,.54,.2,.56,black);box(x,1.715,1.5,.52,.13,.55,cushion,L.cloth);
   B.quad([x-.25,1.76,1.405],[x+.25,1.76,1.405],[x+.22,2.3,1.345],[x-.22,2.3,1.345],L.cloth,cushion);
   rod([x,1.72,1.34],[x,2.3,1.285],.49,black,.1);
   for(const y of [1.86,1.99,2.12,2.25])box(x,y,1.407-(y-1.76)*.11,.43,.012,.012,piping,L.cloth);
   box(s*1.05,1.62,1.49,.07,.66,1.1,dark);box(s*1.004,1.8,1.44,.03,.05,.42,black);
   rod([s*1.0,1.68,1.72],[s*1.0,1.75,1.82],.022,steel);
   box(s*.52,2.722,1.93,.56,.02,.17,cushion,L.cloth);
   rod([s*.79,2.34,1.2],[s*.72,1.78,1.36],.035,0x4d4a3e,.008)
  }
  box(0,1.83,2.03,2.06,.24,.12,dark);
  // instruments ahead of the driver, set into the face of the dash
  box(.51,1.9,1.945,.5,.15,.05,black);
  for(const [i,r] of [.05,.05,.032,.032].entries()){
   const x=.37+[0,.13,.235,.31][i],y=1.905,z=1.918,at=(a,q)=>[x+Math.cos(a)*q,y+Math.sin(a)*q,z];
   for(let j=0;j<12;j++){const a=j*tau/12,b=a+tau/12;B.tri([x,y,z],at(b,r),at(a,r),L.cloth,j>8?0x7d3a2b:dial)}
   rod([x,y,z-.006],[x+r*.6*Math.cos(2.2-i),y+r*.6*Math.sin(2.2-i),z-.006],.006,black)
  }
  for(let i=0;i<6;i++)box(.02+i*.036,1.87,1.962,.014,.03,.016,i===2?red:steel);
  box(-.55,1.86,1.962,.5,.14,.016,paint);box(-.55,1.9,1.95,.09,.018,.014,steel);
  // radio with a handset, gear lever, a flask and a folded map
  box(-.04,1.66,1.97,.3,.19,.2,0x30352c);box(-.09,1.68,1.865,.1,.05,.012,amber);
  for(const x of [.03,.075])box(x,1.65,1.862,.026,.026,.02,cream);
  rod([.16,1.64,1.88],[.2,1.5,1.8],.03,black);
  rod([.08,1.36,1.62],[.12,1.78,1.68],.02,steel);B.lathe(.12,1.77,1.68,[[.012,0],[.032,.02],[.03,.05],[0,.062]],8,L.metal,black);
  B.cyl(.02,1.38,1.36,.05,.22,10,L.metal,0x44604d);B.cyl(.02,1.6,1.36,.036,.05,10,L.metal,steel);
  B.quad([-.78,1.998,1.96],[-.42,1.998,1.94],[-.4,1.998,2.12],[-.76,1.998,2.14],L.cloth,cream);
  rod([-.6,1.999,1.95],[-.58,1.999,2.13],.008,0x9b9572,.004);
  // a photograph clipped above the switches
  box(.14,1.95,1.92,.075,.055,.004,cream,L.cloth);box(.14,1.952,1.917,.06,.038,.003,0x5f7480,L.cloth)
 }
 // Long bonnet, split windscreen, rounded ribs under sagging canvas.
 if(kind==='shuttle'){
  // An open cab allows the same nearest-surface ray test on occupants,
  // bonnet, uprights and dash. Only the moving military truck uses this.
  box(0,1.19,1.55,2.22,.38,1.39,dark);
  cabin();
  box(0,2.307,.914,2.09,.91,.103,dark);
  box(0,1.936,2.078,2.115,.116,.303,black);
  for(const x of [-1.023,0,1.023])rod([x,1.965,2.235],[x,2.775,1.99],.068,paint);
  for(const s of both){
   box(s*1.054,2.31,1.035,.113,.862,.174);
  }
  if(wheel){
  const rim=i=>[.51+.198*Math.cos(i*Math.PI/6),2.027+.115*Math.sin(i*Math.PI/6),1.859+.158*Math.sin(i*Math.PI/6)];
  for(let i=0;i<12;i++)rod(rim(i),rim(i+1),.027,black);
  rod(rim(0),rim(6),.042,black);
  rod([.51,1.822,1.99],[.51,2.027,1.86],.059,black)
  }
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
  // depth painted on the pane: sky above, seat and wheel in the shade below
  const on=(u,t,o=.036)=>[s*.503+u,2.028+.625*t+o*.28,2.239-.185*t+o];
  for(const [t0,t1,c] of [[0,.3,0x1d282b],[.3,.55,0x26363b],[.55,.78,0x35494f],[.78,1,0x4c626a]])face([on(-.44,t0),on(.44,t0),on(.44,t1),on(-.44,t1)],c,L.metal);
  face([on(-.2,0,.038),on(.2,0,.038),on(.17,.6,.038),on(-.17,.6,.038)],0x141b1d,L.cloth);
  if(s>0)for(let i=0;i<9;i++){const p=j=>[.2*Math.cos(j*Math.PI/9),.02+.3*Math.sin(j*Math.PI/9)],[a,b]=[p(i),p(i+1)];face([on(a[0],a[1],.04),on(a[0]*.86,a[1]*.86,.04),on(b[0]*.86,b[1]*.86,.04),on(b[0],b[1],.04)].reverse(),black)}
  for(const [u,w] of [[-.3,.1],[-.15,.035]])face([on(u-.06,0,.041),on(u+w-.06,0,.041),on(u+w+.12,1,.041),on(u+.12,1,.041)],0x3d5158,L.metal);
  box(s*1.103,2.322,1.54,.072,.732,.974,black);
  box(s*1.146,2.332,1.54,.027,.653,.881,glass);
  const side=(z0,z1,y0,y1,c,x=1.1605)=>{const q=[[s*x,y0,z0],[s*x,y0,z1],[s*x,y1,z1],[s*x,y1,z0]];face(s>0?q.reverse():q,c)};
  for(const [y0,y1,c] of [[2.006,2.2,0x1b2528],[2.2,2.36,0x26363b],[2.36,2.52,0x35494f],[2.52,2.658,0x4c626a]])side(1.1,1.98,y0,y1,c);
  side(1.13,1.27,2.006,2.4,0x12181a,1.1615);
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
   // the lining hangs a little inside, or both sides flicker on a two-sided material
   if(kind==='shuttle')face(panel.map(([x,y,z])=>[x*.985,y-.02,z]).reverse(),0x454839,L.cloth);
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
export function fleetGeometry(kind,detail='far',options){
 const b=new Batch({chunk:0});fleet(b,kind,detail,options);return dynamicGeometry(b)
}
export function dynamicGeometry(b){
 const g=b.geometry([...b.b.values()][0]);
 const a=g.attributes.color,c=new Float32Array(a.count*3);
 for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)c[3*i+j]=(a.array[4*i+j]/255)**2;
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('fx');
 return g;
}
