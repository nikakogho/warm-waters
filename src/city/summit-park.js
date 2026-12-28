import * as T from 'three';
import {L} from '../world/textures.js';

// The track model and collision deck share the same local metre frame.
// +Z is uphill. The funicular gives this island no walkable link to town.
export const line={x:-1615,y:105,z:-798,dx:-425,dy:229,dz:53};
export const run=Math.hypot(line.dx,line.dz),yaw=Math.atan2(line.dx,line.dz);
const co=Math.cos(yaw),si=Math.sin(yaw);
export function parkPoint(x,z,h=0){
 return new T.Vector3(line.x+line.dx+co*x+si*z,line.y+line.dy+h,line.z+line.dz-si*x+co*z)
}
export function localPark(p){
 const a=p.x-line.x-line.dx,b=p.z-line.z-line.dz;
 return [a*co-b*si,a*si+b*co]
}
const beds=[-10,10],rows=[13,27];
export function summitPark(C,u){
 const solid=(x,y,z,w,h,d)=>{
  const p=parkPoint(x,z,y);
  C.box('stone',p.x,p.y,p.z,w,h,d,yaw)
 };
 solid(0,-1,23,36,1,38);
 for(const s of [-1,1]){
  solid(17.85*s,0,23,.3,5,38);
  solid(0,0,23+s*18.85,36,5,.3)
 }
 solid(0,0,40,10,5,4);
 for(const x of beds)for(const z of rows){
  solid(x,0,z,4,.66,7);
  solid(x,.66,z,.63,5,.63);
  solid(x*.75,0,z,.9,1,2.45)
 }
 const old=u.ground;
 u.ground=(x,z)=>{
  if(x< -2030&&z> -770&&z< -717){
   const [a,b]=localPark({x,z});
   if(Math.abs(a)<=18&&b>=4&&b<=42)return line.y+line.dy
  }
  return old(x,z)
 }
}
// A single cutout batch softens silhouettes without changing visibility checks.
function spray(B,x,y,z,a,r,h,layer){
 const dx=r*Math.cos(a),dz=r*Math.sin(a);
 const n=[-Math.sin(a)*.8,.6,Math.cos(a)*.8];
 B.kind='cutout';
 B.card([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],
  layer,0xc7d4a6,{wind:[.05,.05,.46,.46],nrm:[n,n,n,n]});
 B.kind='opaque'
}
function evergreen(B,x,y,z,h){
 B.lathe(x,y,z,[[.95,0],[1.56,h*.29],[.82,h*.68],[.07,h*.92]],6,L.grass,0x425d2f);
 for(let j=0;j<6;j++)spray(B,x,y-.35,z,j*2.4,2.3,h+.7,L.cypressSpray)
}
export function parkVisuals(B){
 const iron=0x325149,cream=0xfbe0b2,red=0xaa3830,gold=0xe5aa55;
 const box=(x,y,z,w,h,d,c,l=L.ashlar,o)=>B.box(x,y,z,w,h,d,l,c,o);
 box(0,-6,23,36,6,38,0xc5b6a0,L.pavers);
 box(0,-19,30,45,12.98,42,0x8c846b,L.rock);
 for(const x of [-5,5]){
  box(x,.004,23,.44,.018,37,0x427675,L.tileBand);
  for(let j=0;j<4;j++){
   const z=8+j*8;
   box(x-.24,.003,z,.08,.01,7.98,gold,L.paint)
  }
 }
 for(const s of [-1,1]){
  for(const side of [true,false]){
   const w=side?.29:36,d=side?38:.29,x=side?s*17.85:0,z=side?23:23+s*18.85;
   box(x,0,z,w,.33,d,cream);
   for(const h of [.37,1.14,1.26])box(x,h,z,side?.09:w,.061,side?d:.09,iron,L.metal);
   for(let i=0;i<=(side?126:119);i++){
    const a=side?x:-17.85+i*.30,b=side?4.1+i*.30:z;
    if(i%7)box(a,.33,b,.035,.84,.035,iron,L.metal);
    else{
     box(a,.33,b,.17,.99,.17,cream);
     box(a,1.32,b,.21,.05,.21,gold,L.metal)
    }
   }
  }
  for(let i=0;i<26;i++){
   const x=s*(21+3.5*Math.sin(i*5)**2),z=2+i*1.9,h=6+Math.sin(i*3.3+2*s)*3;
   B.cyl(x,-13,z,.4,11,6,L.bark,0x593c28);
   evergreen(B,x,-4,z,h+1)
  }
 }
 for(const x of beds)for(const z of rows){
  box(x,0,z,4,.61,7,0xba8869);
  box(x,.61,z,4.13,.06,7.11,cream);
  box(x,.67,z,3.68,.02,6.68,0x79934c,L.grass);
  B.cyl(x,.69,z,.34,5.2,10,L.bark,0x674a36,{r1:.21});
  for(let i=0;i<8;i++){
   const a=i*2.4,j=x+2.3*Math.sin(a),k=z+2.3*Math.cos(a),h=4.8+i*.45;
   B.beam([x,2.8,z],[j,h,k],.16,.14,L.bark,0x674a36);
   for(let m=0;m<9;m++){
    const b=a+2.4*m;
    spray(B,j+Math.sin(b),h-1+m*.21,k+Math.cos(b),b,1.6,2.8,L.plane)
   }
  }
  for(let i=0;i<36;i++){
   const a=i*2.4,dx=1.05*Math.sin(a),dz=2.56*Math.cos(a);
   spray(B,x+dx,.64,z+dz,a,.71,.51+(i%4)*.091,i%3?L.flowers:L.shrubLeaf)
  }
  const bx=x*.75;
  for(const d of [-.88,.88]){
   box(bx,0,z+d,.69,.43,.095,iron,L.metal);
   box(bx+Math.sign(x)*.32,.39,z+d,.08,.65,.07,iron,L.metal)
  }
  for(let i=0;i<5;i++)box(bx-.28+i*.14,.43,z,.12,.065,2.45,0xad6a38,L.woodTrim);
  for(let i=0;i<3;i++)box(bx+Math.sign(x)*.3,.62+i*.15,z,.065,.12,2.45,0xad6a38,L.woodTrim)
 }
 // Former service lodge, with a striped mast gate and two lit inspection bays.
 box(0,0,40,10,4.5,4,0xd1b18a,L.plaster);
 box(0,4.5,40,11,.37,5,red,L.tin);
 box(0,-.01,37.96,3.4,3.37,.12,iron,L.corrugated);
 for(const s of [-1,1]){
  box(3.5*s,1.13,37.91,2.55,1.85,.22,0xb2c1c7,L.window);
  for(const h of [1,3])box(3.5*s,h,37.8,2.74,.11,.42,cream);
  box(1.89*s,0,37.78,.28,4.4,.47,cream);
  box(s*.21,1.15,37.85,.06,.5,.12,gold,L.metal);
  box(s*.78,2.97,37.84,.94,.12,.14,0xffc687,L.glass,{em:1});
  for(const z of [6,21,35]){
   const x=s*17.85;
   B.lathe(x,0,z,[[.24,0],[.24,.6],[.09,.85],[.07,3.54],[.31,3.64]],8,L.metal,iron);
   B.cyl(x,3.64,z,.29,.61,6,L.glass,0xffdeb0,{em:1,r1:.36});
   B.cyl(x,4.25,z,.48,.33,6,L.metal,iron,{r1:.04})
  }
 }
 for(let i=0;i<14;i++)box(-1.56+i*.24,2.37,37.84,.24,.18,.08,i%2?cream:red,L.paint);
 for(let i=0;i<20;i++){
  const x=(i-10)*2.4;
  B.cyl(x,-8,46,.41,11,6,L.bark,0x593c28);
  evergreen(B,x,-3,46,10+2*Math.cos(i*6.9))
 }
}

// The surveillance gate is visible all the way from the arrival platform.
export function gatePlate(root){
 if(typeof document==='undefined')return;
 const c=document.createElement('canvas');
 c.width=768;c.height=128;
 const g=c.getContext('2d');
 g.fillStyle='#243730';g.fillRect(0,0,768,128);
 g.strokeStyle='#c7ac75';g.lineWidth=4;g.strokeRect(5,5,758,118);
 g.textAlign='center';g.fillStyle='#ffe3a7';
 g.font='bold 56px system-ui';g.fillText('თბილისის ტელეანძა',384,64);
 g.font='bold 29px system-ui';g.fillText('TV TOWER    •    SERVICE ACCESS',384,107);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(4.92,.82),new T.MeshBasicMaterial({map}));
 plate.rotation.y=Math.PI;plate.position.set(0,line.dy+3.88,run+37.61);
 root.add(plate)
}
