// Translate east/south chapter coordinates once before submitting batches.
import {fair} from '../world/mast-fair.js';
import {kit} from '../world/kit.js';
import {planeTree} from './street-trees.js';
import {rng} from '../world/geo.js';
import {L} from '../world/textures.js';
import mission from '../missions/mast.js';

// A weatherproof call station facing the path. Leave the wheel centre
// and the existing objective point clear, even with a cabin overhead.
function intercom(B,C,{x,y,z}){
 const blue=0x157ac1,navy=0x183954,cream=0xfff5cf,metal=0x99acac;
 C.box('metal',x,y,z,.25,1.82,.44);
 B.at(x,y,z,Math.PI/2,()=>{
  const box=(a,h,b,w,d,t,c,l=L.paint)=>B.box(a,h,b,w,d,t,l,c,{skip:''});
  box(0,-.04,0,.46,.14,.43,0x887e71,L.concrete);
  B.cyl(0,.1,0,.125,.11,10,L.metalWorn,navy);
  B.cyl(0,.21,0,.071,.87,10,L.metal,blue);
  for(const h of [.35,.84,.92])B.cyl(0,h,0,.074,.043,10,L.paint,cream);
  box(0,1.03,0,.43,.76,.24,blue);
  box(0,1.085,.126,.35,.58,.024,navy);
  box(0,1.115,.142,.31,.52,.01,metal,L.metal);
  // Slotted grille and fasteners set into the brushed faceplate.
  for(let i=-3;i<=3;i++)box(0,1.483+.021*i,.15,.21-i*i*.009,.011,.007,0x222c32);
  for(const a of [-.134,.134])for(const h of [1.139,1.607])box(a,h,.152,.012,.012,.009,navy,L.metal);
  // Raised push button in a steel bezel. The status light is emissive only.
  const ring=(r,t,R,T,col)=>{
   const p=(i,r,t)=>[r*Math.cos(Math.PI*i/7),1.268+r*Math.sin(Math.PI*i/7),t];
   for(let i=0;i<14;i++)B.quad(p(i,r,t),p(i+1,r,t),p(i+1,R,T),p(i,R,T),L.paint,col)
  };
  ring(.086,.147,.073,.166,navy);
  ring(.073,.166,.059,.166,cream);
  ring(.059,.166,.05,.185,0xd76a12);
  ring(.05,.185,0,.19,0xffbf32);
  B.box(0,1.388,.15,.055,.012,.009,L.cloth,0x43f593,{em:.84});
  // White telephone pictogram on the folded rain hood.
  box(0,1.79,.05,.5,.04,.41,navy);
  box(0,1.69,.244,.49,.11,.021,blue);
  box(0,1.753,.259,.15,.019,.01,cream);
  for(const s of [-1,1]){
   box(.08*s,1.734,.259,.055,.025,.01,cream);
   box(.09*s,1.718,.259,.048,.017,.01,cream)
  }
 })
}

// A pair of side walks around the open glider approach. Keep the centre
// free even on an early pull. Paving follows the terrace, with no new floor.
function gardens(G,B,C,{at}){
 const R=rng(31459),cream=0xe9c99b,teal=0x226663;
 function walk(path,width){
  let last;
  for(let i=0;i<path.length;i++){
   const [x,z]=path[i],[a,b]=path[Math.max(0,i-1)],[c,d]=path[Math.min(path.length-1,i+1)];
   const p=w=>at(x+(d-b)*w/Math.hypot(d-b,c-a),z-(c-a)*w/Math.hypot(d-b,c-a),.021).toArray();
   const row=[width,width-.15,.15-width,-width].map(p);
   if(last)for(let j=0;j<3;j++){
    const q=[last[j],last[j+1],row[j+1],row[j]];
    B.quad(...q,j===1?L.pavers:L.ashlar,j===1?0xc7b196:cream,
     {uv:q.flatMap(([x,,z])=>[x/2,z/2])})
   }
   last=row
  }
 }
 walk([[-70,12],[-80,22],[-95,28],[-111,31],[-124,31],[-148,31],[-168,36],[-184,40],
  [-200,40],[-214,40],[-232,39],[-244,38],[-260,37],[-270,32],[-277,26]],1.8);
 walk([[-139,12],[-152,2],[-166,-2],[-184,-3],[-204,-3],[-218,-1],[-233,5],[-244,7],[-261,7],[-278,12]],1.35);
 walk([[-197,13],[-208,22],[-214,33]],1.5);

 // Circular mosaic and a low stone basin surrounded by gravel seating.
 const hub=at(-214,40);
 B.at(hub.x,hub.y,hub.z,0,()=>{
  B.cyl(0,-.07,0,9,.11,32,L.cobble,0xd1b39a);
  B.cyl(0,.04,0,7.6,.021,32,L.pavers,cream);
  B.cyl(0,.061,0,3.7,.12,24,L.ashlar,cream);
  B.cyl(0,.18,0,3.18,.56,24,L.tileBlue,0xffffff);
  B.cyl(0,.74,0,3.29,.12,24,L.ashlar,cream);
  B.cyl(0,.86,0,2.97,.013,24,L.glass,0x54989a);
  B.lathe(0,.87,0,[[.85,0],[.72,.24],[.35,.36],[.33,.78],[1.35,1.18],[1.38,1.3],[0,1.3]],16,L.ashlar,cream)
 });
 C.cyl('stone',hub.x,hub.y,hub.z,3.25,.87,18);
 C.cyl('stone',hub.x,hub.y+.87,hub.z,.52,1.3,10);

 // Repeated inclined flower sprays read from above and at eye level.
 for(const [x,z,w,angle] of [[-151,36,9,.2],[-186,35,8,.13],[-224,33,7,-.3],
     [-239,34,6,0],[-162,-7,6,.1],[-206,-7,9,.03],[-236,-.6,6,.42]]){
  const p=at(x,z);
  C.box('stone',p.x,p.y,p.z,w,.78,1.7,angle);
  B.at(p.x,p.y,p.z,angle,()=>{
   B.box(0,-.1,0,w,.79,1.7,L.brick,0xca9370,{ao:.55});
   B.box(0,.69,0,w+.18,.09,1.81,L.ashlar,cream);
   B.box(0,.78,0,w-.2,.02,1.45,L.dirt,0x674832);
   B.kind='cutout';
   const n=[0,1,0],nrm=[n,n,n,n];
   for(let i=0;i<w*5;i++){
    const a=(R()-.5)*(w-.6),b=R()-.5,h=1.05+R()*.43;
    B.card([a-.6,.75,b-.32],[a+.6,.75,b-.32],[a+.6,h,b+.32],[a-.6,h,b+.32],
     i%3?L.flowers:L.shrubLeaf,0xeed7af,{nrm,wind:[0,0,.35,.35]})
   }
   B.kind='opaque'
  })
 }
 for(const [x,z,a] of [[-132,34,3.14],[-180,44,3],[-209,45,-2.3],[-219,45,2.3],[-238,42,3.1],[-179,-6,0],[-193,-6,0]]){
  const p=at(x,z);
  G.scan.put('painted_wooden_bench',p.x,p.y,p.z,a,1.45,{range:165});
  C.box('wood',p.x,p.y,p.z,1.7,.55,.6,a)
 }
 // Break the cypress line into small groves with broad shade canopies.
 for(const [x,z] of [[-83,34],[-102,38],[-126,39],[-137,38],[-157,43],[-174,46],[-184,45],
  [-207,48],[-221,47],[-232,45],[-242,46],[-146,-9],[-176,-9],[-195,-9],[-213,-8],[-228,-6],[-243,-7]]){
  const p=at(x,z);
  planeTree(B,C,p.x,p.y,p.z,8+R()*6,x)
 }
}

export function buildMastProps(G,B,C,mats,scene,u){
 if(!u.mast)return;
 const {at,ground}=u.mast;
 gardens(G,B,C,u.mast);
 intercom(B,C,at(mission.exit[0]-1.3,mission.exit[1]));
 const pos=(x,z)=>{const p=at(x,z);return [p.x,p.z]};
 const span=([x,z,u,v])=>[...pos(x,z),...pos(u,v)];
 const sea=0x218c8b,ruby=0xe04530,gold=0xffb330;

 // Tickets on the approach, souvenirs by the relay, food at the wheel.
 // The cable and parachute share an unobstructed central landing meadow.
 const stall=[
  [68,71,-.61,sea,'ბილეთები'],[74,66,-.61,ruby,'ნაყინი'],[22,7,.07,gold,'სუვენირები'],
  [-264,41,2.45,gold,'ყავა'],[-305,32,1.25,sea,'ბილეთები'],[-312,7,1.35,ruby,'ნაყინი']
 ];
 const festoon=[[43,87,66,69],[36,72,54,55],[-270,21,-268,43],[-300,9,-296,36]];
 const rail=[[43,78,57,89],[12,61,24,75],[-323,16,-339,28],[-304,46,-315,54]];
 fair({ground},B,C,mats,scene,{
  stall:stall.map(([x,z,...more])=>[...pos(x,z),...more]),
  festoon:festoon.map(span),rail:rail.map(span)
 });

 // Break sightlines beside the path, leave the central approach exposed.
 // The summit surface sits above the city navmesh. Register cover with
 // explicit heights so it cannot accidentally snap to a street.
 const coverPts=[];
 const K=kit({ground,scan:G.scan,coverPts},B,C);
 K.jersey(...pos(51,73),.4,2);
 K.bags(...pos(28,58),3,.6);
 K.hesco(...pos(9,48),3,-.65,1.75);
 K.bags(...pos(12,43),4,.1);
 K.jersey(...pos(-7,28),-.3,2);
 K.generator(...pos(-13,16),.15);
 K.bags(...pos(-10,10),3,-.4);
 K.bags(...pos(1,18),3);
 K.canopy(...pos(21,20),7,5);
 K.table(...pos(21,21));
 K.flood(...pos(24,22),.6);
 K.bags(...pos(13.5,23),3,.3);

 // The cable run-out gives way to staggered cover and a staffed gate.
 K.bags(...pos(-237,21),4,1.4);
 K.jersey(...pos(-249,28),.6,2);
 K.generator(...pos(-256,14),.7);
 K.bags(...pos(-272,23),3,1.4);
 K.canopy(...pos(-291,14),7,6);
 K.table(...pos(-291,15));
 K.flood(...pos(-288,12),1.5);
 K.hesco(...pos(-288,27),2,-.3,1.75);
 K.bags(...pos(-302,40),3);
 for(const [x,z,nx,nz] of coverPts)G.coverPts.push([x,z,nx,nz,ground(x,z)]);
}
