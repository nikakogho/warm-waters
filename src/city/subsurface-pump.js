// Betlemi Pump House, Sololaki: a branch from the foot of the Lermontov stairs under the street to an old water works, with two
// stairs of its own. Survey: docs/changes/pump-house-survey.md. Local metres of the room: +x the lower stairs, -z north.
import {Vector3,Mesh,Group,PlaneGeometry,BoxGeometry,CylinderGeometry,TorusGeometry,MeshBasicMaterial,CanvasTexture,RepeatWrapping,SRGBColorSpace} from 'three';
import {L} from '../world/textures.js';
import {gallery,onLine,plateSheet} from './subsurface-kit.js';

const X=-500,Y=2.2,Z=-213,HX=16,HZ=11,TOP=2.95;
export const water=0x4f8fa8;
const iron=0x414846,ink=0x343b3c,cream=0xded9c4,rust=0x8d5a3f;
const at=(x,z,h=0)=>new Vector3(X+x,Y+h,Z+z);
// Street doors. dir: the way down
export const UPPER={x:-561,z:-252,dir:-1},LOWER={x:-489,z:-198,dir:1};
export const pumpCut=(x,z)=>x===UPPER.x-3&&z===UPPER.z-6||x===LOWER.x-3&&z===LOWER.z;
const FORK=[-602,-266,3.4];
export const TRUNK=[[-745,-344,0],[-663,-345,5],[-641,-333,4.6],[-625,-290,3.8],[FORK[0],FORK[1]-2,FORK[2]]];
export const BRANCH=[[FORK[0],FORK[1]+2,FORK[2]],[-588,-245,3.1],[-566,-215,2.7],[-549,-206,2.5],[X-HX,Z,Y]];

export function buildPump(B,C,u,{run,apron,gate,legs,room,passage},foot){
 // The first passage of the old gallery starts 4 m later, behind a landing with one more way out
 const start=room(-747,-344,foot),line=[[-745,-344,foot],...TRUNK.slice(1)];
 start.ports.push(2);                                                         // the stairs, to the south
 passage(start,{x:-747,z:-412,y:10},0xe5a43e);
 start.ports.push(1);
 const fork=room(...FORK);fork.ports.push(-2,2);
 gallery(B,C,legs,line,[1,0],[0,1],water);
 gallery(B,C,legs,BRANCH,[0,1],[1,0],water);
 const mouths=[],stairs=(id,{x,z,dir})=>{
  const y=apron(B,C,u,x,z,dir,water);
  run(B,C,x,z,0,dir,12,y,y-6.6,water,true);
  mouths.push({id:'pump-'+id,district:'stairs',dir,pos:new Vector3(x,y,z)});
  const q=room(x,z+14*dir,y-6.6);q.ports.push(-2*dir);return q
 };
 passage(fork,stairs('upper',UPPER),water);
 const low=stairs('lower',LOWER),corner=room(-481,Z,Y),turn=room(-481,-184,4.15);
 passage({x:X+HX,z:Z,y:Y},corner,water);passage(corner,turn,water);passage(turn,low,water);
 const lanes=[[-749,-346,-745,-342],[fork.x-2,fork.z-2,fork.x+2,fork.z+2],[-600,-268,-559,-264],[-563,-266,-559,-252],
  [X+HX,Z-2,-479,Z+2],[-483,Z-2,-479,-182],[-491,-186,-479,-182],[-491,-198,-487,-182]];
 const walls=[];
 B.at(X,Y,Z,0,()=>{shell(B,C,walls);works(B,C,walls)});
 // Not one of the three kinds of tunnel door: pump-house.js opens it when Two Cups is over
 const shutter=gate(B,C,-184,'shutter',water,{x:-485,y:(turn.y+low.y)/2,branch:'pump',district:'stairs'});
 shutter.story=true;
 B.with(1,()=>street(B,C,u));
 const pump={id:'pump',x:X,y:Y,z:Z,at,halfX:HX,halfZ:HZ,walls,shutter:shutter.door,inside:(a,b)=>Math.abs(a-X)<=HX&&Math.abs(b-Z)<=HZ,
  // the culvert: only for a crouching man, no soldier walks there. ends: where one can look into it, and which way
  culvert:(q)=>q.x-X>CULVERT.w-.4&&q.x-X<CULVERT.e+.4&&q.z-Z>4.95&&q.z-Z<6.95&&Math.abs(q.y-Y)<1.5,
  ends:[at(-9.8,5.9),at(7.5,5.9)],
  wheel:at(-15.45,3.6,1.1),gauge:at(15.7,-3,1.55),register:at(13.7,9.45,1.05),phone:at(-15.6,-6,1.3),tap:at(TAP.x-X,TAP.z-Z).setY(u.ground(TAP.x,TAP.z))};
 const where=(a,b)=>pump.inside(a,b)||lanes.some(([w,n,e,s])=>a>=w&&a<=e&&b>=n&&b<=s)||onLine(line,a,b)||onLine(BRANCH,a,b);
 return {pump,mouths,gates:[shutter],where,bind(g){signs(g.scene,mouths);machine(g,pump)}}
}

function kit(B,C){
 return function solid(x,z,w,d,h,l=L.concrete,c=0xaca28c,lo=0,mat='stone'){
  C.box(mat,X+x,Y+lo,Z+z,w,h-lo,d);
  B.box(x,lo,z,w,h-lo,d,l,c,{skip:lo>0?'':'b',ao:.53})
 }
}
// The culvert between the west lobby and the office. Its water is a floor of its own (surface water: louder, slower steps),
// 2 cm over the concrete, and is taken away while the culvert is drained.
export const CULVERT={w:-8.9,e:6.5,lid:[-8.4,6],z:5.95,half:.93,depth:.14},WATER='water#pump-culvert';
function works(B,C,walls){
 const solid=kit(B,C),low=0x5d7f86,bare=0xa1947d;
 const wall=(x,z,w,d,c=bare)=>{walls.push([x-w/2,z-d/2,w,d]);solid(x,z,w,d,TOP,L.brick,c);
  B.with(1,()=>{B.box(x,.01,z,w+.02,1.35,d+.02,L.paint,low,{skip:'b'});B.box(x,1.35,z,w+.026,.06,d+.026,L.paint,cream)})};
 for(const w of [[-13.2,4.9,5,.24],[-.4,4.9,17.4,.24],[13.5,4.9,4.7,.24],[5.9,8.9,.24,4],[-13.8,2.1,3.84,.24]])wall(...w); // the last hides the wheel from the pipe walk
 for(const [x,z,w,d] of [[-1.4,7,14.6,.24],[-10,7,2.4,.24],[-11.2,6,.24,2.2]]){walls.push([x-w/2,z-d/2,w,d]);solid(x,z,w,d,TOP,L.brick,0x7f7768)}
 // solid ground behind the culvert, in two layers: hollow boxes of full height would count as rooms for the navigation
 for(const h of [0,TOP/2]){C.box('stone',X-2.7,Y+h,Z+8.9,17,TOP/2,3.6);C.box('stone',X-13.5,Y+h,Z+7.9,4.6,TOP/2,5.7)}
 solid(9.725,4.9,2.85,.24,TOP,L.metalWorn,ink,2.35);solid(-9.9,4.9,1.6,.24,TOP,L.metalWorn,ink,2.35);
 // the culvert itself: a brick vault 1.4 m high behind a sill at either end
 const {w,e,lid:[a,b],z,half}=CULVERT;
 solid((a+b)/2,z,b-a,2*half,TOP,L.brick,0x867a68,1.4);
 for(const x of [w,e])solid(x,z,.14,2*half,.17,L.concrete,0x7b7566);
 C.get(WATER).push(...[[w,z-half],[w,z+half],[e,z+half],[w,z-half],[e,z+half],[e,z-half]].flatMap(([i,k])=>[X+i,Y+.02,Z+k]));
 B.with(1,()=>{
  B.box((w+e)/2,.004,z,e-w,.012,2*half,L.concrete,0x4c4a40);                  // silt
  for(let x=a+.5;x<b;x+=2.2){B.box(x,1.29,z,.2,.11,2*half,L.brick,0x6e6353,{skip:'t'});for(const s of [-1,1])B.box(x,0,z+s*(half-.05),.2,1.3,.1,L.brick,0x6e6353)}
  for(const x of [a,b])B.box(x+(x<0?-.03:.03),1.4,z,.06,.16,2*half,L.concrete,0x9a9484,{skip:''});
  B.box(-1.2,1.27,z+half-.12,.5,.08,.1,L.paint,0xffdf9f,{em:.7,skip:''})
 });
 // three pumps on their beds, a flywheel each
 for(const x of [-6,0,6]){
  solid(x,-1,3.4,2.2,.34,L.concrete,0x8f8a7c);
  C.box('metal',X+x,Y+.34,Z-1,2.9,1.16,1.5);
  B.with(1,()=>{
   B.at(x,.96,-1,Math.PI/2,()=>{B.at(0,0,-.35,0,()=>tube(B,.5,1.7,0x476c70,12));B.at(0,0,1.05,0,()=>tube(B,.3,.9,0x5b6163,10))});
   B.box(x-.35,.34,-1,1.5,.2,.95,L.metalWorn,iron);B.box(x+1.05,.34,-1,.7,.35,.8,L.metalWorn,iron);
   B.at(x-1.32,1,-1,Math.PI/2,()=>tube(B,.62,.12,0x8d3f33,14));
   B.cyl(x-.35,1.42,-1,.13,.34,8,L.metalWorn,ink);B.cyl(x-.35,1.7,-1,.2,.06,8,L.metalWorn,0xa07a3f);
   B.box(x-.35,.99,-.47,.42,.22,.03,L.paint,cream);for(const k of [-.9,.2])B.box(x+k,.35,-1,.1,.62,1.12,L.metalWorn,ink)})
 }
 // mains along the pipe walk, waist high, on saddles
 for(const [x,n] of [[-6.5,7],[1.5,5],[8,4]]){
  C.box('metal',X+x,Y,Z-7,n,1.15,.7);
  B.with(1,()=>{
   B.at(x,.76,-7,Math.PI/2,()=>tube(B,.36,n,0x4d6a6e,12));
   for(let k=-n/2+.5;k<n/2;k+=2)B.box(x+k,0,-7,.3,.5,.72,L.concrete,0x837d6e);
   for(const k of [-n/2+.05,0,n/2-.05])B.at(x+k,.76,-7,Math.PI/2,()=>tube(B,.42,.09,ink,12))})
 }
 solid(-11.4,-4.6,1.6,1.1,1.2,L.planks,0x74603f,0,'wood');solid(11.4,-4.4,1.4,1.2,1.2,L.planks,0x7d6846,0,'wood');
 solid(-11.9,2.5,.55,1.02,2.1,L.paint,0x6f8079,0,'metal');                 // switch cabinet at the end of that wall
 // office: a desk with the register, a rack of plans, the main valve on the wall
 solid(13.6,9.7,2.5,1,.98,L.planks,0x84623f,0,'wood');solid(7.6,10.35,1.9,.7,2.1,L.metalWorn,0x69716c,0,'metal');
 solid(11.75,6.4,2.3,.42,2.1,L.planks,0x6d5a42,0,'wood');                     // map case: the desk cannot be seen from the hall
 solid(-15.68,-6,.16,.62,1.7,L.metalWorn,ink,.95,'metal');                    // telephone box
 B.with(1,()=>dress(B))
}
function dress(B){
 const trim=(x,y,z,w,h,d,c=ink,l=L.metalWorn,em=0)=>B.box(x,y,z,w,h,d,l,c,{em,skip:''});
 for(const [x,z] of [[10,6.6],[13,8.2],[-9.8,5.9]]){trim(x,2.8,z,1.5,.15,.4);trim(x,2.755,z,1.3,.05,.26,0xffe6b8,L.paint,.8)}
 // risers and a header under the ceiling: from the pumps to the mains
 for(const x of [-6,0,6]){B.cyl(x+.2,1.5,-1.5,.11,1.2,8,L.metalWorn,rust);B.beam([x+.2,2.66,-1.5],[x+.2,2.66,-7],.18,.18,L.metalWorn,rust);B.cyl(x+.2,1.1,-7,.11,1.5,8,L.metalWorn,rust)}
 B.beam([-15.6,2.5,4.6],[15.6,2.5,4.6],.2,.2,L.metalWorn,0x4d6a6e);
 // wheel A: pedestal and pipe into the culvert. The wheel itself turns (machine)
 B.beam([-15.6,1.1,3.6],[-15.72,1.1,3.6],.3,.3,L.metalWorn,ink);B.cyl(-15.55,0,3.6,.09,1.1,8,L.metalWorn,0x4d6a6e);B.beam([-15.55,.3,3.6],[-15.55,.3,4.8],.16,.16,L.metalWorn,0x4d6a6e);
 // switch cabinet: a door on either face, meters, a red strip
 for(const f of [-1,1])for(const k of [2.5]){trim(-11.9+f*.285,.18,k,.02,1.72,.9,0x82938a,L.paint);trim(-11.9+f*.3,1.5,k,.02,.18,.24,cream,L.paint);trim(-11.9+f*.3,1.05,k+.3,.03,.22,.05,ink);trim(-11.9+f*.3,1.8,k,.02,.05,.4,0xb7543d,L.paint)}
 // gauge B: a board, one big dial
 trim(15.7,1.05,-3,.06,1,1.1,0x59665f,L.paint);trim(15.66,1.95,-3,.05,.05,.9,cream,L.paint);
 B.at(15.67,1.55,-3,Math.PI/2,()=>tube(B,.36,.06,ink,16));B.at(15.63,1.55,-3,Math.PI/2,()=>{const n=16;for(let i=0;i<n;i++){const p=j=>[Math.cos(j*2*Math.PI/n)*.33,Math.sin(j*2*Math.PI/n)*.33,0];B.quad([0,0,0],p(i+1),p(i),p(i),L.paint,cream,{em:.3});B.quad([0,0,0],p(i),p(i+1),p(i+1),L.paint,cream,{em:.3})}});
 trim(15.62,1.29,-3,.012,.05,.16,0xb7543d,L.paint);trim(15.6,.9,-3,.1,.1,.1);trim(15.63,2.25,-3,.12,.09,.7,0xffe6b8,L.paint,.75);
 // register, lamp, telephone, plans
 trim(13.7,.98,9.5,.76,.05,.5,cream,L.paint);trim(13.7,1.03,9.5,.02,.012,.5,ink,L.paint);
 for(let j=0;j<5;j++)for(const a of [-1,1])trim(13.7+a*.19,1.031,9.36+j*.075,.28,.004,.014,j===3?0x4f8fa8:ink,L.paint);
 trim(12.75,.98,9.75,.06,.42,.06);trim(12.75,1.38,9.67,.3,.12,.24,0x4f7a5c,L.paint);trim(12.75,1.365,9.67,.22,.02,.18,0xffe6b0,L.paint,.9);
 trim(14.5,.98,9.75,.3,.14,.24,0x26282a);trim(14.5,1.12,9.75,.36,.06,.08,0x26282a);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)trim(6.95+i*.42,.3+j*.46,9.98,.34,.3,.05,[cream,0x9ab0ae,rust,cream][(i+j*3)%4],L.paint);
 // main valve on the south wall beside the desk
 B.cyl(11.6,0,10.5,.17,2.95,10,L.metalWorn,0x4d6a6e);B.at(11.6,1.25,10.27,0,()=>tube(B,.3,.05,0x8d3f33,14));trim(11.6,1.22,10.3,.56,.05,.05,0x8d3f33);trim(11.6,.97,10.3,.05,.56,.05,0x8d3f33);
 trim(-15.57,1.3,-6,.05,.5,.46,0x59665f,L.paint);trim(-15.53,1.42,-6,.08,.24,.07,0xb7543d,L.paint);trim(-15.6,2.65,-6,.05,.3,.05);
 // where the damp comes up: dark foot of the culvert walls, stains, floor line towards the street
 for(const [x,w] of [[-7,2.2],[-1,3.4],[4.5,1.6]])trim(x,.02,4.765,w,.5,.012,0x47524c,L.concrete);
 trim(0,.006,-8.9,27,.008,.1,0xe1a54b,L.paint);for(const s of [-1,1])trim(s*13.5,.006,-4.9,.1,.008,8,0xe1a54b,L.paint);
 for(const x of [-13,-12.4])B.cyl(x,0,-10.2,.24,.75,9,L.metalWorn,x<-12.7?0x3f5d63:0x7c4a35)
}
// Still, dark water. Unlit: down here a lit surface would mirror the sky.
function ripples(){
 if(typeof document==='undefined')return null;
 const q=document.createElement('canvas');q.width=q.height=128;
 const a=q.getContext('2d');a.fillStyle='#0b1a1a';a.fillRect(0,0,128,128);
 for(let i=0;i<46;i++){const x=(i*47)%128,y=(i*29)%128,r=5+i*7%17;a.strokeStyle=i%3?'#10252466':'#1b343244';a.lineWidth=1+i%3;for(const dx of [-128,0,128])for(const dy of [-128,0,128]){a.beginPath();a.ellipse(x+dx,y+dy,r,r*.4,0,0,7);a.stroke()}}
 const map=new CanvasTexture(q);map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;map.repeat.set(9,1.1);return map
}
// What moves: the water, wheel A, the needle, the street tap. pump.level(0..1) and pump.run(on) are called by pump-house.js.
function machine({scene,physics},pump){
 const {w,e,z,half,depth}=CULVERT,mat=(color,o={})=>new MeshBasicMaterial({color,...o}),group=new Group();
 const add=(geo,m,x,y,k)=>{const q=new Mesh(geo,m);q.position.set(X+x,Y+y,Z+k);group.add(q);return q};
 const pool=add(new PlaneGeometry(e-w,2*half).rotateX(-Math.PI/2),mat(0,{map:ripples(),color:typeof document==='undefined'?0x16302f:0xffffff,transparent:true,opacity:.86}),(w+e)/2,depth,z);
 const wheel=add(new TorusGeometry(.27,.03,6,18).rotateY(Math.PI/2),mat(0x6a2c22),-15.42,1.1,3.6);
 for(const a of [0,Math.PI/3,2*Math.PI/3]){const spoke=new Mesh(new BoxGeometry(.03,.52,.035),wheel.material);spoke.rotation.x=a;wheel.add(spoke)}
 const needle=add(new BoxGeometry(.015,.27,.028).translate(0,.1,0),mat(0xa32b1f),15.612,1.55,-3);
 const {tap}=pump,jet=mat(0xbfdfe6,{transparent:true,opacity:.55}),spout=new Group();
 const fall=new Mesh(new CylinderGeometry(.022,.03,.52,7).translate(tap.x,tap.y+.48,tap.z+.02),jet),trough=new Mesh(new PlaneGeometry(.97,.44).rotateX(-Math.PI/2).translate(tap.x,tap.y+.24,tap.z),jet);
 spout.add(fall,trough);spout.visible=false;spout.name='Street tap';group.name='Pump house machinery';scene.add(group,spout);
 let on;
 pump.level=k=>{
  pool.visible=k>.02;pool.position.y=Y+.015+(depth-.015)*k;
  wheel.rotation.x=(1-k)*9;needle.rotation.x=1.9-3.8*k;
  if(on!==k>.4){on=k>.4;physics.setPart(WATER,on)}
 };
 pump.run=v=>{spout.visible=v};
 pump.level(1)
}
function shell(B,C,walls){
 const solid=kit(B,C);
 solid(0,0,2*HX,2*HZ,0,L.concrete,0x8b877a,-.15);
 solid(0,0,2*HX,2*HZ,3.16,L.concrete,0x7f796b,TOP);
 for(const [x,z,w,d] of [[0,-10.86,32,.28],[0,10.86,32,.28],[-15.86,-6.5,.28,9],[-15.86,6.5,.28,9],[15.86,-6.5,.28,9],[15.86,6.5,.28,9]]){
  walls.push([x-w/2,z-d/2,w,d]);
  solid(x,z,w,d,TOP,L.brick,0x9a8a76);
  B.with(1,()=>{B.box(x,.01,z,w+.022,1.35,d+.022,L.paint,0x5d7f86,{skip:'b'});B.box(x,1.35,z,w+.028,.06,d+.028,L.paint,cream)})
 }
 B.with(1,()=>{
  for(const [x,z] of [[-13.5,0],[-6,-9],[6,-9],[0,2.4],[-8.5,2.4],[8.5,2.4],[13.5,0]]){
   B.box(x,2.8,z,1.7,.15,.46,L.metalWorn,ink);B.box(x,2.755,z,1.5,.05,.3,L.paint,0xffe9c0,{em:.85})
  }
 })
}

// On the pavement: a hoarding between the lower door and the two posts that would look straight at it, a dry street tap beside
// the stairs, and lengths of water main by the upper ones.
export const SCREEN={x:-489.7,z:-200.2,w:6.8},TAP={x:-485.1,z:-195.8};
function street(B,C,u){
 const {x,z,w}=SCREEN,n=4,step=w/n;
 for(let i=0;i<n;i++){
  const a=x-w/2+step*(i+.5),y=Math.min(u.ground(a-step/2,z),u.ground(a+step/2,z))-.06;
  C.box('wood',a,y,z,step+.02,2.36,.08);
  for(let j=0;j<6;j++)B.box(a-step/2+step*(j+.5)/6,y+.04*(j%2),z,step/6-.012,2.3-.07*((i+j)%3),.035,L.planks,[0x8f7452,0x7c6549,0x96805f][(i*2+j)%3],{skip:''});
  for(const h of [.42,1.86])B.box(a,y+h,z+.05,step,.11,.05,L.planks,0x6b563d,{skip:''})
 }
 for(let i=0;i<=n;i++){const a=x-w/2+step*i;B.box(a,u.ground(a,z)-.1,z+.06,.1,2.5,.1,L.planks,0x5a4933)}
 // tap: a cast post on a stone trough
 const t=TAP,y=u.ground(t.x,t.z);
 C.box('stone',t.x,y-.1,t.z,1.15,.42,.62);C.box('metal',t.x,y,t.z+.36,.24,1.2,.24);
 B.box(t.x,y-.1,t.z,1.15,.2,.62,L.concrete,0x9c9484);
 for(const s of [-1,1]){B.box(t.x+s*.53,y+.1,t.z,.09,.22,.62,L.concrete,0xa39a89);B.box(t.x,y+.1,t.z+s*.265,.97,.22,.09,L.concrete,0xa39a89)}
 B.box(t.x,y-.05,t.z+.36,.2,1.15,.2,L.metalWorn,0x3f6470);B.box(t.x,y+1.1,t.z+.36,.27,.1,.27,L.metalWorn,0x35545e);
 B.beam([t.x,y+.86,t.z+.3],[t.x,y+.86,t.z+.02],.055,.055,L.metalWorn,iron);B.beam([t.x,y+.88,t.z+.04],[t.x,y+.74,t.z+.02],.05,.05,L.metalWorn,iron);
 B.box(t.x,y+.93,t.z+.17,.16,.03,.03,L.metalWorn,rust,{skip:''});
 // water main, stacked three and two
 const px=-556.2,pz=-255.1,py=u.ground(px,pz);
 C.box('metal',px,py-.05,pz,1.05,.72,3.1);
 for(const [a,h] of [[-.34,.17],[0,.17],[.34,.17],[-.17,.47],[.17,.47]])
  B.at(px+a,py+h,pz,0,()=>tube(B,.17,3,rust,8,.13))
}
function tube(B,r,n,color,k=8,inner=0,layer=L.paint){                                       // along local z; inner: bore, 0 for a closed end
 for(let i=0;i<k;i++){
  const a=i*2*Math.PI/k,b=(i+1)*2*Math.PI/k,p=(t,z,q=r)=>[Math.cos(t)*q,Math.sin(t)*q,z];
  B.quad(p(a,-n/2),p(b,-n/2),p(b,n/2),p(a,n/2),layer,color);
  for(const s of [-1,1]){const f=[p(a,s*n/2),p(b,s*n/2),p(b,s*n/2,inner),p(a,s*n/2,inner)];if(s<0)f.reverse();B.quad(...f,layer,inner?ink:color)}
 }
}

// Georgian first, then the street in English or the old Russian lettering
export const PLATES=[
 ['სატუმბი სადგური','BETLEMI PUMP HOUSE'],['ბეთლემი','BETLEMI ROAD'],['სოლოლაკი','SOLOLAKI   ·   LERMONTOV ST'],['გასასვლელი','EXIT'],
 ['წყალსადენი','ВОДОКАНАЛ'],['ჩაკეტილია','ЗАКРЫТО   ·   CHAINED SHUT'],
 ['წყლის დაშვება','СЛИВ   ·   CULVERT DRAIN'],['წნევა','ДАВЛЕНИЕ'],['კანტორა','КОНТОРА   ·   REGISTER'],['ტელეფონი','ТЕЛЕФОН'],['მთავარი ონკანი','ГЛАВНАЯ ЗАДВИЖКА']
];
function signs(scene,mouths){
 const sheet=plateSheet(PLATES,i=>i<4?['#2c5668','#eeddb2']:i===5?['#7a2f25','#eeddb2']:['#e4dfca','#24424c']);
 if(!sheet)return;
 const {face}=sheet,S=0,N=Math.PI,E=Math.PI/2,W=-Math.PI/2;
 for(const {pos:{x,y,z},dir:d} of mouths){
  face(4,x,y+2.615,z-d*.141,d>0?N:S,3.03);face(3,x,y+2.615,z+d*.141,d>0?S:N,3.03)
 }
 // At the old stairs, straight ahead of whoever comes out of the branch; at the fork; at the corners
 face(2,-748.98,8.35,-344,E,3.04);
 face(1,-603.98,5.1,-266,E,3.04);
 for(const [line,ahead,back] of [[TRUNK,0,2],[BRANCH,0,2]])line.slice(1,-1).forEach(([a,b,h],i)=>{
  for(const [row,from] of [[ahead,line[i]],[back,line[i+2]]]){
   const dx=a-from[0],dz=b-from[1],n=Math.hypot(dx,dz),r=[-dz/n,dx/n];
   face(row,a-dx/n*4+r[0]*1.93,h+1.85,b-dz/n*4+r[1]*1.93,Math.atan2(-r[0],-r[1]),2.6)
  }
 });
 const on=(row,x,z,ry,w,h=2.62)=>face(row,X+x,Y+h,Z+z,ry,w);
 on(0,-16.02,0,W,3.2,2.7);on(2,-15.7,0,E,3.2,2.7);on(0,16.02,0,E,3.2,2.7);on(1,15.7,0,W,3.2,2.7);
 face(1,-479.02,3.9,Z,W,3.04);face(0,-481,5.9,-182.02,N,3.04);face(1,-479.02,5.9,-184,W,3.04);
 face(5,-485.23,6.83,-184,W,1.78);face(5,-484.77,6.83,-184,E,1.78);face(3,-489,6.05,-182.02,N,3.04);
 on(6,-15.7,3.6,E,1.5,2.05);on(7,15.66,-3,W,1,2.12);on(8,9.7,4.76,N,1.9,2.55);on(9,-15.56,-6,E,.9,2.45);on(10,11.6,10.31,N,1.3,1.95);
 sheet.hang(scene,'Betlemi Pump House signs')
}
