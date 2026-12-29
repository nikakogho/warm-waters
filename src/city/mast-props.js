// Translate east/south chapter coordinates once before submitting batches.
import {fair} from '../world/mast-fair.js';
import {kit} from '../world/kit.js';

export function buildMastProps(G,B,C,mats,scene,u){
 if(!u.mast)return;
 const {at,ground}=u.mast;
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
