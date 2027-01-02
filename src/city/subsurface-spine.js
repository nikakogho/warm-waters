import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {buildRelay} from './subsurface-relay.js';
import {buildClinic} from './subsurface-clinic.js';
import {buildLine} from './subsurface-line.js';
import {buildStation} from './subsurface-station.js';
import {buildPump} from './subsurface-pump.js';
import {buildBreach} from './subsurface-breach.js';
import {buildVeraBreach} from './subsurface-vera-breach.js';

const amber=0xe1a54b,green=0x40978d,blue=0x5482a3,red=0xb7543d;

// Service galleries are 4m across. Each turn shares a landing so neither
// the walls nor the graded floor cross the mouth of another passage.
export function buildSpine(B,C,u,{run,apron,gate,legs},north,south){
 const mouths=[],gates=[],landings=[],lanes=[];
 const end=(x,z,y)=>({x,z,y});
 function room(x,z,y){
  const q={x,z,y,ports:[]};
  landings.push(q);
  return q
 }
 function passage(a,b,tint=blue){
  const dx=Math.sign(b.x-a.x),dz=Math.sign(b.z-a.z);
  if(Math.abs(dx)+Math.abs(dz)!==1)throw Error('Gallery needs a right angle');
  const h=a.ports?2:0,k=b.ports?2:0;
  const n=Math.abs(b.x-a.x)+Math.abs(b.z-a.z)-h-k;
  if(n<=0)throw Error('Gallery junctions overlap');
  a.ports?.push(dx+2*dz);b.ports?.push(-dx-2*dz);
  run(B,C,a.x+h*dx,a.z+h*dz,dx,dz,n,a.y,b.y,tint);
  lanes.push([Math.min(a.x,b.x)-2,Math.max(a.x,b.x)+2,Math.min(a.z,b.z)-2,Math.max(a.z,b.z)+2])
 }
 function entrance(district,x,z,d,tint){
  const y=apron(B,C,u,x,z,d,tint);
  mouths.push({id:'relay-'+district,district,pos:new Vector3(x,y,z)});
  run(B,C,x,z,0,d,12,y,y-6.6,tint,true);
  return end(x,z+12*d,y-6.6)
 }
 function draw({x,z,y,ports}){
  const box=(a,b,c,w,h,d)=>{
   C.box('stone',a,b,c,w,h,d);
   B.box(a,b,c,w,h,d,L.concrete,0x817a67,{skip:''})
  };
  box(x,y-.13,z,4,.13,4);
  box(x,y+2.95,z,4,.12,4);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(ports.includes(dx+2*dz))continue;
   const along=!!dz;
   box(x+dx*2.09,y,z+dz*2.09,along?4.18:.18,2.95,along?.18:4.18);
   B.box(x+dx*1.99,y+.97,z+dz*1.99,along?4:.04,.37,along?.04:4,L.paint,blue)
  }
  B.box(x,y+2.81,z,1.25,.14,.35,L.metalWorn,0x353d40,{skip:''});
  B.box(x,y+2.765,z,1.09,.05,.27,L.paint,0xf5da9a,{skip:'',em:.77})
 }

 const liberty=entrance('liberty',-801,-648,-1,green);
 const rustaveli=entrance('rustaveli',-909,-822,1,blue);
 // Reuse both existing Freedom Square stair ends, leaving the original
 // through-route unimpeded on the straight leg of this T.
 const split=room(-723,-498,north-6.9);
 passage(end(-723,-504,north-6.6),split,green);
 passage(split,end(-723,-434,10),green);
 const join=room(-801,-666,15),spur=room(-821,-710,15);
 const square=room(-741,-498,13.6),turn=room(-789,-573,14.3);
 const path=[split,square,room(-741,-573,14),
  turn,room(-789,-666,15),join,room(-821,-666,15),
  spur,room(-821,-735,15),end(-840,-735,15)];
 for(let i=1;i<path.length;i++)passage(path[i-1],path[i]);
 passage(liberty,join,green);
 // Two independent foot approaches on the public side of the relay locks.
 const line=buildLine(B,C),loop=room(-789,-553,13.6),bay=room(-864,-553,10.6);
 passage(turn,loop,amber);passage(loop,bay,amber);passage(bay,end(-864,-532,10),amber);
 const store=room(-784,-498,10.5);
 passage(square,store,amber);passage(store,end(-784,-518,10),amber);
 const vent=room(-846,-710,15);
 passage(spur,vent,red);passage(vent,end(-846,-723,15),red);
 const west=room(-885,-735,15),bend=room(-885,-786,16),foot=room(-909,-786,16.5);
 passage(end(-870,-735,15),west);
 const entryA=room(-885,-746,15.2),entryB=room(-885,-774,15.8);
 passage(west,entryA);passage(entryA,entryB);passage(entryB,bend);
 passage(entryA,end(-891,-746,15.5),green);passage(entryB,end(-891,-774,15.5),green);
 const station=buildStation(B,C);
 passage(bend,foot);passage(foot,rustaveli);
 // The way to Vera leaves the foot of the Rustaveli stairs by the open side, so it needs no door.
 const vera=room(-921,-786,16.5);
 passage(foot,vera);passage(vera,end(-921,-862,17.5));
 const clinic=buildClinic(B,C,u,{run,apron,gate,legs});
 mouths.push(clinic.mouth);
 const pump=buildPump(B,C,u,{run,apron,gate,legs,room,passage},south-6.6);
 mouths.push(...pump.mouths);
 const breach=buildBreach(B,C,u,{gate,legs,room,passage},spur);
 const veraBreach=buildVeraBreach(B,C,u,{gate,legs,room,passage});
 for(const q of landings)draw(q);
 gates.push(gate(B,C,-735,'card',amber,{x:-835,y:15,branch:'relay'}));
 gates.push(gate(B,C,-716,'blast',red,{x:-846,y:15,branch:'relay',alongZ:true}));

 // The surface road mask has gaps under the blocks. Extend only along
 // the occupied space so the baked grid includes the full linked route.
 const old=u.navWhere;
 u.navWhere=(x,z)=>old(x,z)||line.inside(x,z)||station.inside(x,z)||clinic.where(x,z)||pump.where(x,z)||breach.where(x,z)||veraBreach.where(x,z)||(x>=-923&&x<=-720&&z>=-862&&z<=-434&&(
  x>=-870&&x<=-840&&z>=-747&&z<=-723||
  lanes.some(([w,e,n,s])=>x>=w&&x<=e&&z>=n&&z<=s)
 ));
 gates.push(...clinic.gates,...pump.gates,...breach.gates,...veraBreach.gates);
 return {mouths,gates,line,station,relay:buildRelay(B,C,u),clinic:clinic.clinic,pump:pump.pump,breach,veraBreach,signs(g){clinic.bind(g.scene);pump.bind(g);station.bind(g.scene);line.bind(g.scene);breach.bind(g.scene);veraBreach.bind(g.scene)}}
}
