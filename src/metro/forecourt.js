import * as T from 'three';
import {L} from '../world/textures.js';
import {portals,pointAt} from './entrances.js';

// Two-stop service diagram, matched to the destination actually available here.
// Mounted in the recessed side bay, leaving every folding door operational.
const stops=[['თავისუფლების მოედანი','Liberty Square'],['რუსთაველი','Rustaveli']];
function diagram(i){
 const board=document.createElement('canvas');board.width=384;board.height=512;
 const c=board.getContext('2d'),ink=i?'#673322':'#12464b',paper='#fff2d6',red='#c53728';
 c.fillStyle=paper;c.fillRect(0,0,384,512);
 c.fillStyle=ink;c.fillRect(0,0,384,96);
 c.fillStyle=red;c.fillRect(0,0,97,96);c.fillRect(39,193,10,182);
 const text=(line,x,y,w,size,col=ink)=>{
  c.fillStyle=col;c.font='700 '+size+'px "Warm Sans", sans-serif';c.fillText(line,x,y,w)
 };
 text('M1',13,64,75,49,paper);text('მეტრო',116,43,240,34,paper);
 text('TBILISI  METRO',116,77,242,25,paper);
 for(let j=0;j<2;j++){
  const [ka,en]=stops[i^j],y=193+j*182;
  c.fillStyle=j?paper:red;c.strokeStyle=red;c.lineWidth=8;
  c.beginPath();c.arc(44,y,17,0,Math.PI*2);c.fill();c.stroke();
  text(j?'შემდეგი   /   NEXT':'აქ ხართ   /   HERE',82,y-38,284,21,red);
  text(ka,82,y+8,284,33);text(en,82,y+49,284,34)
 }
 c.fillStyle=ink;c.fillRect(0,477,384,35);
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.Mesh(new T.PlaneGeometry(.9,1.2),new T.MeshBasicMaterial({map,toneMapped:false}))
}

export function buildForecourts(G,B,u,scene){
 const dark=0x283537,brass=0xcf9a57;
 for(const [i,s] of portals.entries()){
  const h=u.ground(s.x,s.z),wall=i?-.35:-.205,side=i?4.56:4.9;
  const put=(id,x,y,z,size,o={},angle=s.yaw)=>{
   const [X,Z]=pointAt(s,z,x);
   G.scan?.put(id,X,h+y,Z,angle,size,{range:44,...o})
  };
  if(scene&&typeof document!=='undefined'){
   const m=diagram(i),[x,z]=pointAt(s,wall+.108,-side);
   m.name='M1 diagram '+stops[i][1];m.rotation.y=s.yaw;m.position.set(x,h+1.55,z);scene.add(m)
  }
  for(const k of [-1,1])put('industrial_wall_lamp',k*3.78,2.21,.304,1.16,{shadow:false});
  B.at(s.x,h,s.z,s.yaw,()=>{
   B.at(-side,1.55,wall,0,()=>{
    B.box(0,0,.045,1.035,1.345,.115,L.metal,dark);
    for(const k of [-1,1]){
     B.box(k*.471,0,.107,.033,1.28,.044,L.metal,brass);
     B.box(0,k*.622,.107,.94,.036,.044,L.metal,brass)
    }
    B.box(0,.682,.088,1.064,.04,.236,L.tin,dark)
   });
   if(i){
    // Bronze slats across a recessed ventilation grille under the rotunda.
    B.box(side,1.44,wall+.019,.932,1.78,.05,L.metal,0x16191a);
    for(let j=0;j<15;j++)B.box(side,.61+.113*j,wall+.065,.932,.054,.097,L.metal,0xa9784f);
    for(const k of [-1,1])B.box(side+.45*k,1.44,wall+.092,.045,1.8,.068,L.metal,brass)
   }else{
    B.box(side,.47,wall+.22,1.42,.09,.49,L.ashlar,0xd2c2a7);
    for(const k of [-1,1])B.beam([side+k*.44,.155,wall],[side+k*.44,.435,wall+.38],.041,.045,L.metal,dark);
    put('planter_box_02',side,.514,wall+.22,.94);
    B.box(side,.876,wall+.22,1.03,.039,.34,L.dirt,0x58432c);
    for(const [dx,size,a] of [[-.32,1.33,.7],[0,1.56,1.93],[.32,1.18,2.8]])
     put('grass_medium_02',side+dx,.87,wall+.23,size,{range:38,sy:1.77,piece:'02_c',shadow:false},a)
   }
   // Kick plates, paired thumb plates and long scuff strips on the door stiles.
   for(let j=-3;j<=3;j++){
    if(Math.abs(j)<=1)continue;
    const x=j*1.01;
    B.box(x,.18,.054,.929,.19,.031,L.metal,0x795337);
    B.box(x+.36,.78,.056,.126,.787,.051,L.metal,dark);
    B.box(x-.422,1.36,.042,.028,2.29,.057,L.metal,0xb49269);
    for(const y of [.48,1.025])B.box(x+.36,y,.086,.096,.055,.077,L.metal,brass)
   }
  })
 }
}
