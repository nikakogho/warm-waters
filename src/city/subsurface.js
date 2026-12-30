import {Vector3,PlaneGeometry,CanvasTexture,Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

// The survey uses 6 m cells. Replace exactly two, preserving all four heights
// around the opening. No horizontal travel through a terrain triangle.
const SOUTH=-747,NORTH=-723,LEVEL=10,GATE_X=-735;
export function subsurfaceCut(x,z){
 return x===SOUTH-3&&z===-336||x===NORTH-3&&z===-516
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

// The bake must contain the fully usable passage. Kinematic soldiers
// nevertheless follow its graph straight through a subsequently locked
// door. Restrict just those local links, in both directions, until release.
// GridNode's editable pairs are also respected by the line smoother.
function doorLinks(nav,x,z){
 if(!nav?.cols)return ()=>{};
 const c=nav.cell,i=Math.floor((x-nav.b.min.x)/c),j=Math.floor((z-nav.b.min.z)/c);
 const links=[],r=Math.ceil(2/c)+1;
 for(let a=i-1;a<=i+1;a++)for(let b=j-r;b<=j+r;b++){
  if(a<0||b<0||a>=nav.nx||b>=nav.nz)continue;
  for(const n of nav.cols[b*nav.nx+a]){
   if(n.blocked||Math.abs(n.y-LEVEL)>.5||Math.abs(n.z-z)>2)continue;
   const open=n.nb;
   const shut=open.filter(([m])=>n.x<x-.08&&m.x<x-.08||n.x>x+.08&&m.x>x+.08);
   if(open.length!==shut.length)links.push({n,open,shut})
  }
 }
 return value=>{for(const l of links)l.n.nb=value?l.open:l.shut}
}

function gate(B,C,z,method,colour){
 const x=GATE_X,part='metal#door-sub-'+method;
 for(const s of [-1,1]){
  C.box('stone',x,LEVEL,z+s*1.47,.4,3,1.06);
  B.box(x,LEVEL,z+s*1.47,.4,3,1.06,L.concrete,0x827867);
  B.box(x,LEVEL,z+s*.956,.45,2.42,.095,L.metalWorn,colour)
 }
 C.box('metal',x,LEVEL+2.32,z,.4,.66,1.88);
 B.box(x,LEVEL+2.32,z,.45,.66,1.88,L.metalWorn,iron,{skip:''});
 C.box(part,x,LEVEL,z,.16,2.33,1.9);
 let ph,mesh,connect,closed;
 const door={id:'collector-'+method,district:'liberty',tier:1,method,
  pos:new Vector3(x,LEVEL,z),normal:new Vector3(1,0,0),
  setOpen(value){closed=!value;connect(value);ph.setPart(part,closed);mesh.visible=closed}};
 function bind(g){
  connect?.(true);
  connect=doorLinks(g.nav,x,z);
  ph=g.physics;
  const b=new Batch({chunk:0,name:part});
  b.box(x,LEVEL,z,.16,2.33,1.9,L.metalWorn,colour);
  for(const a of [-1,1]){
   for(const h of [.16,.61,1.71,2.16])b.box(x+a*.09,LEVEL+h,z,.059,.082,1.86,L.metalWorn,iron);
   const latch=method==='oneway';
   if(latch&&a===-1)continue;
   b.box(x+a*.141,LEVEL+.9,z+.57,.16,.45,.29,L.metalWorn,iron);
   if(latch)b.box(x+.25,LEVEL+1.09,z+.19,.09,.09,1.11,L.metalWorn,ochre);
   else b.box(x+a*.229,LEVEL+1.17,z+.57,.035,.074,.193,L.paint,0xffbd51,{em:.72})
  }
  mesh=b.build(g.scene,g.world.materials)[0];
  door.setOpen(false)
 }
 return {part,door,bind,shut:()=>closed}
}

// Twelve enamel plates share one small atlas and one draw. Facing the
// opposite direction at each stair, read the surface destination before
// choosing to climb. The far walls of the bypasses repeat the street names.
function plates(scene,mouths){
 if(typeof document==='undefined')return;
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=256;
 const pen=sheet.getContext('2d'),parts=[];
 pen.textAlign='center';
 for(const [i,[ka,en]] of [
  ['სოლოლაკი','SOLOLAKI   /   LERMONTOV ST'],
  ['თავისუფლების მოედანი','FREEDOM SQUARE'],
  ['ბარათი','PASS   /   01'],
  ['ჩამკეტი','LATCH   /   SQUARE SIDE']
 ].entries()){
  const y=i*64;
  pen.fillStyle=i%2?'#195653':'#754422';pen.fillRect(0,y,512,64);
  pen.strokeStyle=pen.fillStyle='#eeddb2';pen.lineWidth=2;pen.strokeRect(5,y+3,502,58);
  pen.font='bold 30px "Sylfaen",sans-serif';pen.fillText(ka,256,y+29,460);
  pen.font='bold 23px sans-serif';pen.fillText(en,256,y+54,460)
 }
 function face(row,x,y,z,ry,w){
  const plane=new PlaneGeometry(w,w/8),uv=plane.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,1-(row+.04+.92*(1-uv.getY(i)))/4);
  parts.push(plane.rotateY(ry).translate(x,y,z))
 }
 for(const [i,{pos:{x,y,z}}] of mouths.entries()){
  const d=i?1:-1;
  face(1-i,x,y+2.615,z-d*.141,i?Math.PI:0,3.03);
  face(i,x,y+2.615,z+d*.141,i?0:Math.PI,3.03);
  for(const b of [-414,-432]){
   face(i,x+d*1.98,LEVEL+1.79,b,-d*Math.PI/2,3.14);
   face(b===-414?2:3,-735+d*.23,LEVEL+2.6,b,d*Math.PI/2,1.78)
  }
 }
 const map=new CanvasTexture(sheet);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({map}));
 mesh.name='Service gallery signs';scene.add(mesh)
}

export function buildSubsurface(B,C,u){
 const south=apron(B,C,u,SOUTH,-330,-1,ochre),north=apron(B,C,u,NORTH,-516,1,teal);
 run(B,C,SOUTH,-330,0,-1,12,south,south-6.6,ochre,true);
 run(B,C,NORTH,-516,0,1,12,north,north-6.6,teal,true);
 run(B,C,SOUTH,-342,0,-1,70,south-6.6,LEVEL,ochre);
 run(B,C,NORTH,-504,0,1,70,north-6.6,LEVEL,teal);
 for(const [x,d,tint] of [[SOUTH,1,ochre],[NORTH,-1,teal]]){
  run(B,C,x,-416,0,-1,14,LEVEL,LEVEL,tint);
  crossing(B,C,x,-414,d,x===NORTH?-1:0,tint);
  crossing(B,C,x,-432,d,x===SOUTH?1:0,tint)
 }
 run(B,C,SOUTH+2,-414,1,0,20,LEVEL,LEVEL,ochre);
 run(B,C,SOUTH+2,-432,1,0,20,LEVEL,LEVEL,teal);
 const gates=[gate(B,C,-414,'card',ochre),gate(B,C,-432,'oneway',teal)];
 const doors=gates.map(k=>k.door);
 const mouths=[
  {id:'collector-south',district:'stairs',pos:new Vector3(SOUTH,south,-330)},
  {id:'collector-north',district:'liberty',pos:new Vector3(NORTH,north,-516)}
 ];
 // A save from before the new stairs can overlap masonry. Don't move
 // occupants of the flight, roof or deeper gallery to the street.
 function resume(pos){
  const [x,y,z]=pos;
  for(const [i,m] of mouths.entries()){
   const a=m.pos,d=i?1:-1,w=Math.abs(x-a.x),t=(z-a.z)*d;
   if(w>2.59||t<-.31||t>6.57||y<a.y-.52||y>=a.y+3.10)continue;
   if(w>1.68||t>5.68||y>a.y+1.1){
    const out=a.z-d*1.15;
    return [a.x,u.ground(a.x,out),out]
   }
  }
  return pos
 }
 // Direct combat steps and already-issued paths can outlive a restore
 // that shuts a leaf. Check the swept position at the gate only.
 function stops(p,nx,nz){
  if(Math.abs(p.y-LEVEL)>1.4||p.x===nx)return false;
  const side=p.x<GATE_X?-1:1;
  if((nx-GATE_X)*side>=.35||(nx-p.x)*side>=0)return false;
  const t=Math.max(0,(GATE_X+.35*side-p.x)/(nx-p.x));
  const z=p.z+t*(nz-p.z);
  for(const k of gates)if(Math.abs(z-k.door.pos.z)<1.3&&k.shut())return true;
  return false
 }
 return {mouths,doors,resume,gateX:GATE_X,stops,prepNav(ph){for(const k of gates)ph.setPart(k.part,false)},
  bind(g){plates(g.scene,mouths);for(const k of gates)k.bind(g);return doors}}
}
