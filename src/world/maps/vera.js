// Map: Vera Park, on the slope above the river, with the shelter under it. Its own frame (tools/geo/vera/build.py): x east, z south, the shelter's corridor floor at 0, its hatch at 24.8.
// The park, its paths, buildings and heights are survey data; the bar, the guard hut, the hatch and the bank over the tunnel are invented (vera.js).
export default{id:'vera',title:['Vera Park','ვერის პარკი'],geo:'./vera-geo.json',elsewhere:[1912.8,-8.5,2287.7],plain:true,deep:0,
 fx:{x0:-141,x1:124,z0:-114,z1:191},
 play:[-118,112,-110,150],lid:[-116,108,-108,146],bounds:[-113,104,-103,139],ys:[-20,62],
 far:[-385,385,-360,385],farAt:[0,20],
 parts:()=>import('../vera.js').then(v=>v.parts()),
 gi:'assets/gi-vera.bin',giY:-14,look:'afternoon',
 // the beaten path of the two guards; the rest of the paths are the real ones
 roads:[{cls:'path',pts:[[9.2,13.2],[-6.8,11.2],[-41,8.9],[-88,6],[-101,-8]]}],
 pads:[[-24,6.5,14,27.5,24.8,6],[-99,-91.5,-4.2,4.2,28.7,4]],
 // the shelter is an old one and the hill has moved: a bank of spoil over the tunnel, held by a wall at its end
 edit({nx,nz,ix,H,x0,z0,vnoise}){for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i,z=z0+j;if(x<50||x>99||z<-22||z>32)continue;const d=Math.max(Math.abs(z-5.4)-6,0)+Math.max(0,x-94)*4,t=6.6-d*.6+vnoise(x*.2,z*.2,9)*.6-.3;if(t>H[ix(i,j)])H[ix(i,j)]=t}},
 town:()=>false,rough:()=>false,hill:()=>false,climbs:[],
 flag:[-90.5,-8.5],flags:[[84.5,-36,1],[-76.5,108,0],[70,-68,1]],
 alarms:[{id:'alarmHut',at:[-92.9,2.4],yaw:-Math.PI/2}],
 anchors:{menu:[[-78,-46,5],[0,10,24]],park:[[-104,-46,9],[0,20,22]],swings:[[-83,-61,1.5],[-72,-70,23.6]],hut:[[-84,12,2.2],[-95,-1,30]],box:[[13,28,2],[2,19,25]]},
 hides:[[-63,-44,8,6],[-54,-58,7,5],[-78,-28,7,5],[-46,-18,7,6],[-66,-8,6,5],[-50,19,8,5],[-30,-2,6,4.5],[-17,3,6,4],[-4,29.5,5,3.4],[10,31,6,4],[-34,26,5,6],[20,-30,7,5],[2,-46,8,6],[56,-34,7,5],[-84,26,6,6],[-76,44,7,5],[-56,72,7,6],[-88,-16,5,4],[13,3,5,4],[60,28,7,5],[-16,33,5,3],[-44,36,6,5]],
 plants:{p:[],f:[],c:[]},scatter:[-113,104,-103,139],
 props:{west:-600,near:[-15,20],lamps:()=>[],
  garrison(K,PI){
   K.canopy(-88,-13.5,4.2,3,.1);K.table(-88.8,-13.6,0);K.crate(-86.6,-12.6,.3);K.crate(-99.8,4.4,1.4);K.bags(-89.8,9.4,2.6,.1);K.bags(-103.5,-11.5,2.4,PI/2);K.barrel(-99.4,-5.6,0);K.barrel(-98.7,-6.1,1);
   K.truck(71.6,-62,0);K.jersey(62,-22.5,.8);K.jersey(44.5,-80.5,.3);K.bags(84.6,-32.2,2.8,.5);K.bags(88,-28,2.2,1.4);K.crate(82,-36,.4);
   K.bags(-64.4,98,2.4,.6);K.crate(-77.6,109.4,.8);K.jersey(-46,104,.2);K.jersey(38,69,.9);K.crate(-26.4,10.2,.2);
   K.wire(-104,-100,-96,-101)},
  boards:(S,PI)=>[[-39.4,-93,PI,S.ruZone],[33,68,-PI/2-.8,S.ruStop],[-91.6,-3.4,PI/2,S.ruPost,.8],[60,-27,.9,S.ruKpp],[-58.5,112,0,S.ruCurfew],[90,-24,PI,S.ruZone]],
  lanes:[],poles:[],benches:[],fountain:null,keep:[]},
 mapHalf:150,mapAt:[-4,18]};
