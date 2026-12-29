import * as T from 'three';
import {L} from '../world/textures.js';
import {planeTree} from './street-trees.js';
import {R} from '../player/motor.js';

const iron=0x293935,brass=0xc8a365,limestone=0xdac5a3;
function lettering(scene,X,Y,Z,yaw){
 if(!scene||typeof document==='undefined')return;
 const c=document.createElement('canvas');c.width=512;c.height=128;
 const p=c.getContext('2d');
 p.fillStyle='#103c34';p.fillRect(0,0,512,128);
 p.textAlign='center';p.fillStyle='#fff0ce';p.font='bold 57px Sylfaen,sans-serif';
 p.fillText('ვერის პარკი',256,64,485);
 p.fillStyle='#efc682';p.font='bold 35px sans-serif';p.fillText('V E R A   P A R K',256,111);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(5.2,1.3),new T.MeshStandardMaterial({map:tex,roughness:.78}));
 sign.rotation.y=yaw;sign.position.set(X,Y,Z);
 scene.add(sign)
}

// The final surveyed tangent points into the garden. The planted court fits
// entirely inside the 34 m overlook, beyond the 15 m turning circle.
export function buildVeraPark(B,C,u,scene){
 const road=u.roads[0],[X,Z]=road.at(-1),[a,b]=road.at(-2);
 const yaw=Math.atan2(a-X,b-Z),sn=Math.sin(yaw),cs=Math.cos(yaw);
 const at=(x,z)=>[X+x*cs+z*sn,Z-x*sn+z*cs];
 const ground=(x,z)=>u.ground(...at(x,z));
 const base=ground(0,-19);
 const footprints=[];
 const where=u.navWhere;
 u.navWhere=(x,z)=>{
  const dx=x-X,dz=z-Z;
  if(dx*dx+dz*dz<33**2&&Math.abs(dx*cs-dz*sn)<13&&dx*sn+dz*cs< -12)return true;
  return where(x,z)
 };
 function solid(x,z,w,h,d,angle=0,mat='stone',bottom=-.12){
  const [i,j]=at(x,z);C.box(mat,i,base+bottom,j,w,h-bottom,d,yaw+angle);
  if(bottom<1.85)footprints.push([x,z,w/2,d/2,Math.cos(angle),Math.sin(angle)])
 }
 // Warm carved pilasters and a lantern on each jamb.
 function pier(x,h){
  solid(x,-19,.94,h,.94);
  B.box(x,-.26,-19,.89,h+.26,.89,L.ashlar,limestone,{ao:.61});
  B.box(x,-.2,-19,1.1,.74,1.1,L.concrete,0x908273);
  B.box(x,.54,-19,1.01,.14,1.01,L.ashlar,limestone);
  B.box(x,h-.34,-19,1.02,.11,1.02,L.concrete,limestone);
  B.box(x,h-.14,-19,1.18,.2,1.18,L.concrete,0xf0dec3);
  if(h<3)return;
  B.lathe(x,h,-19,[[.3,.06],[.3,.18],[.109,.27],[.13,.46]],8,L.metal,iron);
  B.lathe(x,h+.46,-19,[[.14,0],[.28,.12],[.31,.32],[.24,.48],[.07,.59]],10,L.glass,0xffefcc,{em:.55});
  B.lathe(x,h+1,-19,[[.19,0],[.09,.13],[0,.3]],8,L.metal,iron)
 }
 function rail(x,z,width,angle,leaf){
  // Open ironwork has no solid panel. Use narrow bars for collision too,
  // allowing a shot through the railings.
  const n=Math.round(width/.24),y=leaf?.14:.46;
  if(!leaf)solid(x,z,width,.43,.49);
  B.at(x,0,z,angle,()=>{
   if(!leaf)B.box(0,-.24,0,width,.67,.49,L.ashlar,limestone);
   for(const h of [y,1.71,1.93])B.box(0,h,0,width,.07,.088,L.metal,iron,{skip:''});
   for(let i=0;i<=n;i++){
    const dx=width*(i/n-.5),bar=i%4===0?.075:.036;
    B.box(dx,y,0,bar,2.07-y,bar,L.metal,iron);
    solid(x+dx*Math.cos(angle),z-dx*Math.sin(angle),.078,2.1,.078,angle,'metal',y);
    B.with(1,()=>B.lathe(dx,2.06,0,[[.025,0],[.061,.06],[0,.2]],4,L.metal,i%4===0?brass:iron))
   }
  })
 }
 function bench(x,z,angle){
  solid(x,z,2.18,.89,.58,angle,'wood');
  B.at(x,0,z,angle,()=>{
   for(const side of [-1,1]){
    B.box(.86*side,-.11,0,.11,.51,.51,L.metal,iron);
    B.beam([.86*side,.38,-.17],[.86*side,.96,-.32],.075,.076,L.metal,iron)
   }
   for(let j=0;j<4;j++){
    B.box(0,.4,.22-.135*j,2.2,.06,.12,L.woodTrim,0xb47a4c);
    B.box(0,.53+.107*j,-.173-.027*j,2.2,.093,.046,L.woodTrim,0xa36a45)
   }
  })
 }
 B.at(X,base,Z,yaw,()=>{
  // Paving fans into a closed promenade instead of pointing off the map.
  const p=(x,z)=>[x,ground(x,z)-base+.028,z];
  const ring=(i,r)=>[Math.sin(i*Math.PI/16)*(7+r),-26+Math.cos(i*Math.PI/16)*(4+r)];
  function pave(points){
   B.quad(...points,L.pavers,0xd4c2aa,{uv:points.flatMap(([x,,z])=>[x/3,z/3])})
  }
  for(let i=0;i<32;i++){
   const q=(j,r)=>p(...ring(j,r));
   pave([q(i,1.15),q(i+1,1.15),q(i+1,-1.15),q(i,-1.15)])
  }
  for(let j=-2;j<2;j++){
   const lip=i=>p(i,-Math.sqrt(14**2-i*i)),join=i=>p(...ring(i,1.15));
   pave([lip(j),lip(j+1),join(j+1),join(j)])
  }
  for(const s of [-1,1]){
   pier(3.42*s,3.94);pier(11.5*s,2.58);
   rail(7.46*s,-19,7.22,0,false);
   const angle=-s*1.13;
   rail(s*(2.96-1.43*Math.cos(angle)),-19-1.43*Math.sin(1.13),2.86,angle,true);
   bench(s*4.2,-26,s*Math.PI/2);
   bench(s*10,-25,-s*Math.PI/2)
  }
  solid(0,-19,6,4.53,.18,0,'metal',3.11);
  B.box(0,3.11,-19,6,1.42,.18,L.metal,iron,{skip:''});
  for(const y of [3.13,4.44])B.box(0,y,-18.9,5.84,.064,.045,L.metal,brass);
  for(const s of [-1,1])B.beam([s*2.93,2.39,-19],[s*2.04,3.15,-19],.086,.104,L.metal,iron);
  for(const s of [-1,1])for(let i=0;i<8;i++){
   const arc=j=>[s*j*.38,4.53+.64*Math.cos(j*Math.PI/16),-19];
   B.beam(arc(i),arc(i+1),.08,.08,L.metal,iron);
   B.beam([s*i*.38,4.53,-19],arc(i),.044,.044,L.metal,iron)
  }
 });
 const [sx,sz]=at(0,-18.9);
 lettering(scene,sx,base+3.82,sz,yaw);
 const trees=[[0,-26,12],[-8,-21,10],[8,-20.8,12],[-11,-29,12],[11,-28,10],
  [-15,-16,11],[16,-16,13],[-19,-23,9],[20,-21,10]];
 for(const [i,[x,z,h]] of trees.entries()){
  const [tx,tz]=at(x,z);planeTree(B,C,tx,ground(x,z),tz,h,i);(u.crowns??=[]).push([tx,ground(x,z),tz,h])
 }
 // Old lawn saves may be entirely inside a pier. Leave legal positions
 // alone, including those directly below the new overhead sign.
 u.veraResume=(x,z)=>{
  const dx=x-X,dz=z-Z;
  if(dx*dx+dz*dz>34**2)return null;
  const a=dx*cs-dz*sn,b=dx*sn+dz*cs;
  if(trees.some(([i,j])=>(a-i)**2+(b-j)**2<(.22+R)**2))return at(0,-13);
  for(const [i,j,w,d,c,s] of footprints){
   const left=Math.abs((a-i)*c-(b-j)*s)-w,forward=Math.abs((a-i)*s+(b-j)*c)-d;
   if(Math.max(left,0)**2+Math.max(forward,0)**2<R*R)return at(0,-13)
  }
  return null
 }
}
