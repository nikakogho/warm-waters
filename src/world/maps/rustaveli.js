// Local metres, east and south, from 41.70315 N, 44.79155 E. See tools/geo/rustaveli.
const avenue=[[-98,-84],[-85,-55],[-72,-41],[-34,-14],[19,20],[42,30],[60,34],[120,41],[146,58]];
const verge=(offset,spacing)=>{
 const out=[];let dist=0;
 for(let i=1;i<avenue.length;i++){
  const [x,z]=avenue[i-1],dx=avenue[i][0]-x,dz=avenue[i][1]-z,len=Math.hypot(dx,dz);
  for(;dist<len;dist+=spacing)out.push([x+(dx*dist-dz*offset)/len,z+(dz*dist+dx*offset)/len]);
  dist-=len
 }
 return out
};
export default {
 id:'rustaveli',title:['Rustaveli Avenue','რუსთაველის გამზირი'],geo:'./rustaveli-geo.json',
 elsewhere:[1604,-37.1,1664],look:'afternoon',
 fx:{x0:-203,x1:195,z0:-170,z1:135},play:[-190,180,-152,120],lid:[-185,178,-150,116],
 bounds:[-180,172,-145,110],ys:[-50,85],far:[-385,385,-385,385],farAt:[0,0],
 parts:()=>import('../rustaveli.js').then(q=>q.parts(avenue)),
 // Duplicate the narrow crown west of the boulevard median, where OSM represents both directions with one way.
 roads:[-4,4].map(d=>({cls:'primary',pts:verge(d,4)})),
 town:()=>true,hill:()=>false,rough:()=>false,climbs:[],
 pads:[[-166,-132,-126,-99,3,10],[47,78,-20,2,-2,13],[91,123,-98,-66,-6,29]],
 flag:[67,-9],flags:[[40,-9,0],[95,-74,1],[-99,-30,0]],
 alarms:[{id:'square',at:[96,-80],yaw:Math.PI/2},{id:'dispatch',at:[52,-11],yaw:0}],
 anchors:{
  menu:[[-103,-79,14],[-62,-47,4]],road:[[-117,-100,18],[-49,-17,3]],
  tents:[[48,13,7],[62,-8,0]],square:[[81,-60,4],[102,-81,-5]],depart:[[-90,-58,13],[-132,-101,3]]
 },
 hides:[[-129,-85,8,5],[-104,-63,6,7],[-82,-115,7,5],[-36,-123,7,6],[-13,-103,7,5],
  [18,-71,6,4],[63,-33,5,8],[42,-7,5,5],[78,-2,8,5],[87,-66,6,6],[126,-81,6,6],[109,-110,5,7]],
 scatter:[-173,165,-139,105],
 plants:{p:[...verge(12,13),...verge(-12,14),[-120,-98],[-111,-82],[-105,-65],[-89,-116],[-34,-121],[93,-102],[126,-82]].map(([x,z],i)=>[x,z,9+i%5]),f:[],c:[[81,-72,9],[81,-79,10],[81,-86,8]]},
 props:{west:-200,near:[-44,-39],lamps:()=>[...verge(10,23),...verge(-10,24)].map(p=>[...p,0]),
  garrison(K,pi){
   K.bags(-97,-32,3,.2);K.crate(-99,-35,.1);K.jersey(-123,-63,1.3);
   K.truck(-69,-101,2.2);K.bags(-50,-116,3,.65);K.crate(-52,-114);K.jersey(-25,-102,-.7);
   K.hesco(37,-6,3,.35);K.jersey(30,7,-.6);K.bags(56,1,3,-.35);K.crate(73,-7);K.truck(71,-14,1.4);
   K.canopy(60,-10,8,5);K.table(58,-11);K.table(62,-11);K.bags(55,-16,4);K.barrel(49,-14);
   K.bags(81,-30,3,-.7);K.crate(75,-22);K.jersey(96,-4,.6);K.jersey(94,-6,.6);
   K.canopy(105,-80,8,5);K.bags(106,-70,5,0);K.hesco(93,-84,3,1.5);K.crate(98,-75);
   K.table(105,-81);K.truck(117,-84,.3);K.apc(109,-92,1.3);K.crate(110,-79);K.crate(122,-73);K.jersey(132,-66,.1);
   K.jersey(64,-77,-.7);K.jersey(13,-101,.7);K.truck(31,-111,2.2,{back:2.2});K.crate(26,-106);
   K.bags(-115,-23,4,.8);K.truck(-21,9,-2.2)
  },
  boards:(S,pi)=>[[-111,-75,.3,S.ruZone],[-89,-34,-2,S.ruStop],[-41,-116,.2,S.ruKpp],[40,12,-1,S.ruPost],[77,-30,.3,S.ruStop],[98,-69,.2,S.ruZone],[136,-80,1,S.ruZone]],
  lanes:[],poles:[[-150,-65],[-142,-70],[-115,-52],[-102,-33]],benches:[[-113,-82,.25],[77,-40,-.65],[65,-53,-.65],[54,-64,-.65]],
  fountain:null,keep:[[52,-11],[96,-80],[60,-9],[105,-79],[-139,-106],[67,-9]]},
 mapHalf:205,mapAt:[-4,-18],mapView:{x:-4,z:-17,w:358,h:260},
 labels:[['Rustaveli Metro',-148,-120],['Republic Square',80,-106],['Dispatch',54,-5],['Melik-Azaryants',-31,-56],['Cable car',-85,26],['Rustaveli Ave',81,33]]
};
