import {buildSpine} from './subsurface-spine.js';
import {pumpCut} from './subsurface-pump.js';
import {gateBarrier} from './gate-nav.js';
import {Vector3,PlaneGeometry,CanvasTexture,Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

// The survey uses 6 m cells. Replace exactly one for each stair, preserving all four heights
// around the opening. No horizontal travel through a terrain triangle.
const SOUTH=-747,NORTH=-723,LEVEL=10,GATE_X=-735;
export function subsurfaceCut(x,z){
 return x===SOUTH-3&&z===-336||x===NORTH-3&&z===-516||
  x===-804&&z===-654||x===-912&&z===-822||x===-1692&&z===-1776||pumpCut(x,z)
}
const iron=0x414846,ochre=0xe5a43e,teal=0x3a9789;
function apron(B,C,u,x,z,dir,tint){
 const y=u.ground(x,z);
 for(const sign of [-1,1]){
  const w=x+sign*2,e=x+sign*3,l=Math.min(w,e),r=Math.max(w,e);
  const vertex=(a,b)=>[a,u.ground(a,b),b];
  const points=[vertex(l,z),vertex(r,z),vertex(r,z+6*dir),vertex(l,z+6*dir)];
  if(dir>0)points.reverse();
  B.quad(...points,L.pavers,0xb8ac9c);
  C.quad('stone',...points);
 }
 const box=(x,y,z,w,h,d,layer,color)=>{
  B.box(x,y,z,w,h,d,layer,color,{skip:''});
  C.box('stone',x,y,z,w,h,d)
 };
 // A low service house with masonry sides, standing seams, banded
 // concrete lintel and an enamel border visible from both pavements.
 const p=z+dir*3;
 for(const s of [-1,1]){
  box(x+2.14*s,y-.35,p,.28,3.45,6,L.brick,0xa69783);
  B.box(x+2.14*s,y+2.34,p,.31,.35,6.04,L.paint,tint);
  for(let i=0;i<4;i++)B.box(x+2.28*s,y-.19,z+dir*(.12+1.92*i),.11,3.25,.13,L.concrete,0x948877)
 }
 box(x,y-.42,z+dir*6.13,4.56,3.53,.26,L.brick,0x9f947b);
 box(x,y+2.93,p,4.89,.19,6.66,L.metalWorn,iron);
 for(let i=-9;i<=9;i++)B.box(x+i*.252,y+3.11,p,.034,.045,6.66,L.metal,iron);
 box(x,y+2.36,z,4.52,.57,.24,L.concrete,0x9e9885);
 B.box(x,y+2.41,z,4.58,.41,.27,L.paint,tint);
 B.box(x,y+2.31,z,1.55,.051,.2,L.paint,0xfdebbf,{em:.86,skip:''});
 for(const s of [-1,1]){
  const a=x+s*1.82;
  B.beam([a,y+2.68,z-dir*.146],[a-s*.162,y+2.49,z-dir*.146],.045,.038,L.paint,0xffe9b7);
  B.beam([a-s*.162,y+2.49,z-dir*.146],[a-s*.324,y+2.68,z-dir*.146],.045,.038,L.paint,0xffe9b7)
 }
 return y
}

// Run along a cardinal axis. Frames and utility runs follow the same
// incline as the physics shell. A flight uses a smooth walking plane
// under the treads so the camera doesn't bob at every single riser.
function run(B,C,x,z,dx,dz,n,y,end,tint,stairs=false){
 const grade=(end-y)/n;
 const pt=(w,s,h=0)=>[x-dz*w+dx*s,y+s*grade+h,z+dx*w+dz*s];
 function plane(p,layer,color,visible=true){
  C.quad('stone',...p);
  if(visible)B.quad(...p,layer,color)
 }
 plane([pt(-2,0),pt(2,0),pt(2,n),pt(-2,n)],L.concrete,0x897e69,!stairs);
 const start=stairs?6:0;
 plane([pt(2,start,2.95),pt(-2,start,2.95),pt(-2,n,2.95),pt(2,n,2.95)],L.concrete,0x665f53);
 for(const a of [-1,1]){
  const wall=[pt(a*2,0,-.12),pt(a*2,n,-.12),pt(a*2,n,2.95),pt(a*2,0,2.95)];
  if(a>0)wall.reverse();
  plane(wall,L.brick,0x8e7d6b);
  B.beam(pt(a*1.98,0,1.37),pt(a*1.98,n,1.37),.031,.155,L.paint,tint);
  if(stairs){
   B.beam(pt(a*1.78,0,.94),pt(a*1.78,n,.94),.071,.071,L.metalWorn,iron);
   for(let j=0;j<=n;j+=2)B.beam(pt(a*1.78,j),pt(a*1.78,j,.95),.05,.05,L.metalWorn,iron)
  }
 }
 if(stairs){
  for(let j=0;j<40;j++){
   const [a,b,c]=pt(0,.3*j+.15);
   B.box(a,b-.19,c,4,.19,.305,L.concrete,j%10===0?0xbda05d:0xa59985)
  }
 }else{
  for(let k=0;k<3;k++)B.beam(pt(-1.78+k*.24,0,2.64),pt(-1.78+k*.24,n,2.64),.156,.156,L.metalWorn,k===1?tint:iron);
  for(let a of [-1,1])B.beam(pt(a*1.53,0,.002),pt(a*1.53,n,.002),.177,.01,L.metalWorn,iron)
 }
 for(let j=start+3;j<n;j+=6){
  for(const s of [-1,1])B.beam(pt(s*1.9,j),pt(s*1.9,j,2.83),.18,.19,L.concrete,0x676050);
  B.beam(pt(-2,j,2.8),pt(2,j,2.8),.21,.17,L.concrete,0x5e625b);
  B.beam(pt(-.69,j,2.66),pt(.69,j,2.66),.19,.08,L.paint,0xffe7ad,{em:.84})
 }
}

function crossing(B,C,x,z,dx,dz,tint){
 const box=(a,b,c,w,h,d)=>{
  C.box('stone',a,b,c,w,h,d);
  B.box(a,b,c,w,h,d,L.concrete,0x827867,{skip:''})
 };
 box(x,LEVEL-.13,z,4,.13,4);
 box(x,LEVEL+2.95,z,4,.12,4);
 box(x-dx*2.09,LEVEL,z,.18,2.95,4.18);
 if(dz)box(x,LEVEL,z-dz*2.09,4,2.95,.18);
 B.box(x-dx*1.99,LEVEL+1.27,z,.039,.25,4,L.paint,tint);
 B.box(x,LEVEL+.003,z,1.82,.012,.19,L.paint,tint)
}

function gate(B,C,z,method,colour,{x=GATE_X,y=LEVEL,branch='collector',alongZ=false,district='liberty',tier=1}={}){
 const part='metal#door-sub-'+(branch==='collector'?'':branch+'-')+method;
 const ry=alongZ?-Math.PI/2:0;
 // Local X is the face normal. The blast spur turns the entire gate
 // assembly a quarter turn, including the AI's shutter and interaction.
 const solid=(material,d,h,s,w,k,l)=>C.box(material,x+(alongZ?-s:d),y+h,z+(alongZ?d:s),w,k,l,ry);
 B.at(x,y,z,ry,()=>{
  for(const s of [-1,1]){
   solid('stone',0,0,s*1.47,.4,3,1.06);
   B.box(0,0,s*1.47,.4,3,1.06,L.concrete,0x827867);
   B.box(0,0,s*.956,.45,2.42,.095,L.metalWorn,colour)
  }
  solid('metal',0,2.32,0,.4,.66,1.88);
  B.box(0,2.32,0,.45,.66,1.88,L.metalWorn,iron,{skip:''});
  solid(part,0,0,0,.16,2.33,1.9)
 });
 let barrier,mesh;
 const normal=alongZ?new Vector3(0,0,1):new Vector3(1,0,0);
 const door={id:branch+'-'+method,district,tier,method,
  pos:new Vector3(x,y,z),normal,
  setOpen(value){barrier.set(!value);mesh.visible=!value}};
 function bind(g){
  barrier=gateBarrier(g,part,door.pos,alongZ?0:Math.PI/2,1.9);
  const b=new Batch({chunk:0,name:part});
  b.at(x,y,z,ry,()=>{
   b.box(0,0,0,.16,2.33,1.9,L.metalWorn,colour);
   for(const a of [-1,1]){
    for(const h of [.16,.61,1.71,2.16])b.box(a*.09,h,0,.059,.082,1.86,L.metalWorn,iron);
    if(method==='blast'){
     for(const i of [-1,1])b.beam([a*.139,.38,i*.77],[a*.139,1.93,-i*.77],.115,.1,L.paint,ochre);
     continue
    }
    const latch=method==='oneway';
    if(latch&&a===-1)continue;
    b.box(a*.141,.9,.57,.16,.45,.29,L.metalWorn,iron);
    if(latch)b.box(.25,1.09,.19,.09,.09,1.11,L.metalWorn,ochre);
    else b.box(a*.229,1.17,.57,.035,.074,.193,L.paint,0xffbd51,{em:.72})
   }
  });
  mesh=b.build(g.scene,g.world.materials)[0];
  door.setOpen(false)
 }
 return {part,door,bind}
}

// Enamel plates share one small atlas and one draw. Facing the
// opposite direction at each stair, read the surface destination before
// choosing to climb. The far walls of the bypasses repeat the street names.
function plates(scene,mouths){
 if(typeof document==='undefined')return;
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=512;
 const pen=sheet.getContext('2d'),parts=[];
 pen.textAlign='center';
 for(const [i,[ka,en]] of [
  ['სოლოლაკი','SOLOLAKI   /   LERMONTOV ST'],
  ['თავისუფლების მოედანი','FREEDOM SQUARE'],
  ['ბარათი','PASS   /   01'],
  ['ჩამკეტი','LATCH   /   SQUARE SIDE'],
  ['რუსთაველი','RUSTAVELI AVE'],
  ['კავშირგაბმულობა','RELAY No. 6'],
  ['ასაფეთქებელი','BREACH   /   CHARGES'],
  ['თავშესაფარი • თავისუფლების მოედანი','SHELTER   /   FREEDOM SQ   /   RELAY 6']
 ].entries()){
  const y=i*64;
  pen.fillStyle=i%2?'#195653':'#754422';pen.fillRect(0,y,512,64);
  pen.strokeStyle=pen.fillStyle='#eeddb2';pen.lineWidth=2;pen.strokeRect(5,y+3,502,58);
  pen.font='bold 30px "Sylfaen",sans-serif';pen.fillText(ka,256,y+29,460);
  pen.font='bold 23px sans-serif';pen.fillText(en,256,y+54,460)
 }
 function face(row,x,y,z,ry,w){
  const plane=new PlaneGeometry(w,w/8),uv=plane.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,1-(row+.04+.92*(1-uv.getY(i)))/8);
  parts.push(plane.rotateY(ry).translate(x,y,z))
 }
 for(const [i,{pos:{x,y,z}}] of mouths.slice(0,2).entries()){
  const d=i?1:-1;
  face(1-i,x,y+2.615,z-d*.141,i?Math.PI:0,3.03);
  face(i,x,y+2.615,z+d*.141,i?0:Math.PI,3.03);
  for(const b of [-414,-432]){
   face(i,x+d*1.98,LEVEL+1.79,b,-d*Math.PI/2,3.14);
   face(b===-414?2:3,-735+d*.23,LEVEL+2.6,b,d*Math.PI/2,1.78)
  }
 }
 const right=Math.PI/2;
 for(const [i,{pos:{x,y,z}}] of mouths.slice(2,4).entries()){
  const d=i?1:-1;
  face(i?7:5,x,y+2.615,z-d*.141,i?Math.PI:0,3.03);
  face(i?4:1,x,y+2.615,z+d*.141,i?0:Math.PI,3.03);
  face(2,-835+d*.23,17.6,-735,d*right,1.78);
  face(6,-846,17.6,-716+d*.23,i?0:Math.PI,1.78)
 }
 // Repeat a destination on the wall facing each approaching turn.
 for(const [i,x,y,z,a] of [
  [1,-721.02,15.23,-498,-right],[5,-741,15.32,-496.02,Math.PI],
  [5,-741,15.72,-574.98,0],[1,-739.02,15.72,-573,-right],
  [5,-790.98,16.02,-573,right],[1,-790.98,15.52,-573,right],
  [5,-789,16.72,-667.98,0],[1,-787.02,16.72,-666,-right],
  [5,-822.98,16.72,-666,right],[1,-821,16.72,-664.02,Math.PI],
  [6,-846,16.72,-708.02,Math.PI],[2,-821,16.72,-736.98,0],
  [4,-886.98,16.72,-735,right],[5,-885,16.72,-733.02,Math.PI],
  [4,-885,17.72,-787.98,0],[5,-883.02,17.72,-786,-right],
  [4,-899,18.2,-787.97,0],[5,-909,18.22,-784.02,Math.PI]
 ])face(i,x,y,z,a,3.04);
 const map=new CanvasTexture(sheet);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({map}));
 mesh.name='Service gallery signs';scene.add(mesh)
}

export function buildSubsurface(B,C,u){
 // Every passage is written down as it is built. The map and the depth check follow the same list.
 const legs=[],pass=(B,C,x,z,dx,dz,n,y,end,tint,stairs=false)=>{
  legs.push({x,z,dx,dz,n,y,end,tint,stairs});run(B,C,x,z,dx,dz,n,y,end,tint,stairs)
 };
 const south=apron(B,C,u,SOUTH,-330,-1,ochre),north=apron(B,C,u,NORTH,-516,1,teal);
 pass(B,C,SOUTH,-330,0,-1,12,south,south-6.6,ochre,true);
 pass(B,C,NORTH,-516,0,1,12,north,north-6.6,teal,true);
 const spine=buildSpine(B,C,u,{run:pass,apron,gate,legs},north,south);
 for(const [x,d,tint] of [[SOUTH,1,ochre],[NORTH,-1,teal]]){
  pass(B,C,x,-416,0,-1,14,LEVEL,LEVEL,tint);
  crossing(B,C,x,-414,d,x===NORTH?-1:0,tint);
  crossing(B,C,x,-432,d,x===SOUTH?1:0,tint)
 }
 pass(B,C,SOUTH+2,-414,1,0,20,LEVEL,LEVEL,ochre);
 pass(B,C,SOUTH+2,-432,1,0,20,LEVEL,LEVEL,teal);
 const gates=[gate(B,C,-414,'card',ochre),gate(B,C,-432,'oneway',teal),...spine.gates];
 const doors=gates.filter(k=>!k.story).map(k=>k.door);
 const mouths=[
  {id:'collector-south',district:'stairs',pos:new Vector3(SOUTH,south,-330)},
  {id:'collector-north',district:'liberty',pos:new Vector3(NORTH,north,-516)},...spine.mouths
 ];
 // A save from before the new stairs can overlap masonry. Don't move
 // occupants of the flight, roof or deeper gallery to the street.
 function resume(pos){
  const [x,y,z]=pos;
  for(const [i,m] of mouths.entries()){
   const a=m.pos,d=m.dir??(i%2?1:-1),w=Math.abs(x-a.x),t=(z-a.z)*d;
   if(w>2.59||t<-.31||t>6.57||y<a.y-.52||y>=a.y+3.10)continue;
   // A pavement save over the new void should not fall onto the flight.
   if(w>1.68||t>5.68||y>a.y+1.1||t>1&&Math.abs(y-u.ground(x,z))<.25){
    const out=a.z-d*1.15;
    return [a.x,u.ground(a.x,out),out]
   }
  }
  return pos
 }
 // Below the street and inside a passage, a landing (2 m past either end), the exchange, the clinic or the pump house. The top steps still count as street.
 function covers(x,y,z){
  for(const s of [spine.relay,spine.clinic,spine.pump,spine.station,spine.line])if(s.inside(x,z)&&Math.abs(y-s.y)<3)return true;
  for(const l of legs){
   const s=(x-l.x)*l.dx+(z-l.z)*l.dz;
   if(s<-2.1||s>l.n+2.1||Math.abs((x-l.x)*l.dz-(z-l.z)*l.dx)>2.1)continue;
   const floor=l.y+(l.end-l.y)*Math.max(0,Math.min(1,s/l.n));
   if(y>floor-1&&y<floor+2.9&&y<u.ground(x,z)-1.8)return true
  }
  return false
 }
 // Earth between two people: one deep in the galleries, the other well above him. Along the stairs voices still carry.
 const deep=p=>p.y<u.ground(p.x,p.z)-5&&covers(p.x,p.y,p.z);
 const earth=(a,b)=>Math.abs(a.y-b.y)>5&&deep(a)!==deep(b);
 return {mouths,doors,legs,covers,earth,resume,line:spine.line,station:spine.station,relay:spine.relay,clinic:spine.clinic,pump:spine.pump,breach:spine.breach,veraBreach:spine.veraBreach,prepNav(ph){for(const k of gates)ph.setPart(k.part,false)},
  bind(g){plates(g.scene,mouths);spine.signs(g);for(const k of gates)k.bind(g);return doors}}
}
