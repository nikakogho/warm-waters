// Liberty Square shelter, in gallery space. All detail shares the opaque
// city atlas and streams with the surrounding gallery cells.
// Pale columns and coloured plinths after the Freedom Square description
// in https://tpa.fund/img/cms/Tatia%20Ghvineria%20Tbilisi%20Metro.pdf#page=14
// The vault, seals and furnishings are original to this shelter.
import {L} from '../world/textures.js';
const chalk=0xefe6d4,ink=0x292b2d,brass=0xd19d54,red=0x8b4235,
 enamel=0x216467,bulb=0xffe8a6,iron=0x494849,oak=0x915d39;
const bays=[-15,-9,-3,3,9,15],pi=Math.PI;

// Sunrise above the Mtkvari. Faces local +Z.
function roundel(B){
 const pt=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
 const ring=(inside,r,z,c,n=36)=>{
  for(let i=0;i<n;i++){
   const a=i*pi*2/n,b=(i+1)*pi*2/n;
   B.quad(pt(a,inside,z),pt(a,r,z),pt(b,r,z),pt(b,inside,z),L.paint,c,{em:.15})
  }
 };
 ring(0,1.55,0,ink);ring(1.44,1.51,.014,brass);ring(0,1.39,.018,enamel);
 ring(1.34,1.37,.023,brass);
 B.at(0,.37,.03,0,()=>{
  ring(0,.36,0,bulb,24);
  for(let i=0;i<=12;i++){
   const a=i*pi/12,r=i%2?.64:.86;
   B.quad(pt(a-.085,.43,0),pt(a-.03,r,0),pt(a+.03,r,0),pt(a+.085,.43,0),L.paint,brass,{em:.18})
  }
 });
 const fill=(v,c)=>B.quad(...v.map(([x,y])=>[x,y,.049]),L.paint,c,{em:.12});
 fill([[-1.24,-.32],[-.32,-.32],[.01,-.18],[-.56,.39]],chalk);
 fill([[.02,-.18],[.37,-.32],[1.24,-.32],[.62,.51]],brass);
 for(let i=0;i<3;i++){
  const y=-.54-i*.22,w=1.12-i*.2;
  for(const j of [-1,1])B.beam([0,y-.04,.06],[j*w,y+.04,.06],.035,.076,L.paint,i===1?brass:chalk,{em:.18})
 }
}

function concourse(B){
 const arch=(a,z,h=0)=>[4*Math.sin(a),3.34+1.43*Math.cos(a)+h,z];
 for(let i=0;i<20;i++){
  const a=(i/20-.5)*pi,b=a+pi/20;
  B.quad(arch(a,-20),arch(b,-20),arch(b,20),arch(a,20),L.plaster,i%2?chalk:0xe7ddcd,{em:.17});
  for(const z of bays)B.beam(arch(a,z,-.04),arch(b,z,-.04),.18,.094,L.plaster,0xb9a88f,{em:.11})
 }
 for(const j of [-1,1]){
  B.at(0,1.86,j*19.95,j>0?pi:0,()=>roundel(B));
  for(const [h,w,k,c,em] of [[3.19,1.21,.16,ink,0],[3.35,1.26,.09,brass,.1],[3.44,1.3,.11,bulb,.8],[3.55,1.34,.24,chalk,.14]]){
   B.box(j*4,h,0,w,k,40,L.paint,c,{skip:'',em})
  }
  for(const z of bays){
   for(const [h,w,k,c] of [[0,1.08,.12,ink],[.12,1.05,.54,red],[.66,1.045,.055,brass],[.715,1,2.24,chalk],[2.955,1.04,.085,brass],[3.04,1.13,.15,red]]){
    B.box(j*4,h,z,w,k,w,L.paint,c,{ao:.72,em:.075})
   }
   for(const u of [-1,1]){
    B.box(j*3.493,.715,z+u*.405,.024,2.24,.035,L.metalWorn,brass);
    B.box(j*4+u*.405,.715,z+Math.sign(z)*.506,.035,2.24,.024,L.metalWorn,brass)
   }
  }
  for(const [x,w,c] of [[2.71,.035,brass],[2.86,.16,0xb3a28a],[3,.04,brass],[5.08,.055,0xb3a28a]]){
   B.quad([j*x-w/2,.012,-20],[j*x-w/2,.012,20],[j*x+w/2,.012,20],[j*x+w/2,.012,-20],L.paint,c)
  }
 }
 for(let z=-18;z<=18;z+=6){
  B.cyl(0,3.86,z,.035,.9,6,L.metal,iron,{cap:false});
  B.lathe(0,3.5,z,[[0,0],[.42,.045],[.55,.26],[.55,.3],[0,.3]],12,L.paint,bulb,{em:.85});
  B.lathe(0,3.8,z,[[.6,0],[.61,.065],[.23,.16],[.07,.23]],12,L.metalWorn,brass);
  const diamond=(w,h,c)=>B.quad([0,h,z-w],[-w,h,z],[0,h,z+w],[w,h,z],L.paint,c);
  diamond(.93,.01,brass);diamond(.84,.016,ink);diamond(.37,.023,enamel)
 }
}

// Two separate runs of folding cots leave the west passage open.
function refuge(B){
 for(const z of [-4,-1.4]){
  for(const x of [-12.92,-12.36])for(const j of [-1,1]){
   B.cyl(x,0,z+j*.96,.03,1.78,6,L.metalWorn,iron)
  }
  for(const y of [.29,1.17]){
   B.box(-12.64,y,z,.6,.11,2,L.metalWorn,iron,{skip:''});
   B.box(-12.64,y+.11,z,.56,.1,1.86,L.cloth,0xc6b28b);
   B.box(-12.64,y+.21,z-.67,.47,.11,.34,L.cloth,chalk);
   B.box(-12.64,y+.21,z+.29,.59,.065,1.18,L.cloth,z===-4?0x4a706c:0x916350);
   for(const u of [.57,.72])B.box(-12.64,y+.276,z+u,.58,.009,.053,L.cloth,0xdbbd8a);
   B.beam([-12.36,y+.45,z+.32],[-12.36,y+.45,z+.95],.045,.045,L.metalWorn,iron);
   B.box(-12.36,y+.11,z+.32,.045,.34,.045,L.metalWorn,iron)
  }
 }
 B.box(-12.7,.89,3,.56,.07,1.5,L.planks,oak,{skip:''});
 for(const z of [2.48,3.52])B.beam([-12.96,.59,z],[-12.49,.89,z],.04,.04,L.metal,iron);
 // Prop the register on a writing slope so a crouched player can see it.
 B.box(-12.82,.96,3,.06,.225,.58,L.planks,oak);
 B.box(-12.48,.96,3,.048,.052,.62,L.woodTrim,red);
 const leaf=(x,z,w,d,c,h)=>{
  const p=(u,v)=>[-12.47-u,.99+u*.62+h,3+v];
  B.quad(p(x,z+w),p(x,z-w),p(x+d,z-w),p(x+d,z+w),L.paint,c,{em:.24})
 };
 leaf(0,0,.316,.38,red,0);
 for(const j of [-1,1]){
  const z=j*.148;
  leaf(.024,z,.143,.329,chalk,.012);
  for(let i=0;i<7;i++){
   const x=.076+i*.035;
   leaf(x,z,.125,.002,iron,.014);
   leaf(x+.009,z+j*.03,.037+(i*7%4)*.013,.006,ink,.015)
  }
  leaf(.31,z,.09,.015,red,.016)
 }
 leaf(0,0,.008,.367,red,.022);
 lamp(B,-12.78,3.57,.96)
}

function lamp(B,x,z,y){
 B.cyl(x,y,z,.106,.046,10,L.metalWorn,ink);
 B.cyl(x,y+.046,z,.015,.37,6,L.metal,brass);
 B.lathe(x,y+.4,z,[[.187,0],[.18,.05],[.082,.16],[0,.16]],10,L.metalWorn,enamel);
 B.lathe(x,y+.375,z,[[0,0],[.153,.016],[.155,.03]],10,L.paint,bulb,{em:.96})
}

function roster(B){
 B.box(0,-.38,.02,1.54,.76,.04,L.woodTrim,oak);
 B.box(0,-.32,.043,1.44,.64,.012,L.paint,enamel);
 for(const j of [-1,0,1]){
  const x=j*.4,y=-.21+j*.024;
  B.box(x,y,.052,.331,.433,.009,L.paint,chalk,{em:.13});
  B.box(x,y+.368,.061,.243,.032,.008,L.paint,j===0?red:ink);
  B.box(x,y+.412,.067,.056,.043,.025,L.metalWorn,brass);
  for(let i=0;i<5;i++)B.box(x,y+.065+i*.048,.059,.17+(i*3%5)*.028,.009,.005,L.paint,iron)
 }
}

function intake(B){
 // Keep the centre clear for the removable carbon copy.
 B.at(-9.25,1.85,-6.125,pi,()=>roster(B));
 B.at(-12.996,1.84,3,pi/2,()=>roster(B));
 lamp(B,-10.18,-12.23,.9);
 for(const j of [-1,1])for(let i=0;i<3;i++){
  const x=-9.25+j*(.64+.013*i),z=-11.9+.035*i,y=.9+.046*i;
  B.box(x,y,z,.32,.04,.45,L.paint,i%2?0xc9b58f:chalk);
  B.box(x,y+.04,z,.34,.006,.46,L.cloth,i%2?enamel:oak);
  B.box(x+.12,y+.046,z,.05,.004,.17,L.paint,chalk)
 }
 for(let i=0;i<3;i++)B.box(-9.96+i*.08,.9,-11.6,.06,.16,.06,L.metalWorn,iron);
 B.box(-9.88,1.06,-11.6,.24,.02,.07,L.metalWorn,brass);
 for(const x of [-10.38,-8.12])B.box(x,.04,-12.511,.052,.85,.035,L.paint,brass);
 B.box(-9.25,.78,-12.511,2.45,.053,.035,L.paint,brass)
}

function dispatch(B){
 B.at(-9,1.4,19.99,pi,()=>{
  B.box(0,-.37,.08,.6,.74,.16,L.paint,enamel,{skip:'',em:.14});
  B.box(.075,-.305,.164,.36,.61,.028,L.paint,0xb5b092,{em:.21});
  for(let i=0;i<7;i++)B.box(.075,.05+i*.029,.181,.27,.014,.012,L.paint,ink);
  for(let i=0;i<3;i++)B.box(-.035+.108*i,-.205,.194,.072,.112,.05,L.paint,[red,ink,bulb][i],{em:i===2?.82:0});
  B.box(-.2,-.2,.193,.076,.4,.067,L.paint,ink);
  for(const j of [-1,1])B.box(-.2,j*.215-.06,.211,.132,.11,.145,L.paint,ink,{skip:''});
  const cord=[[-.2,-.31,.24],[-.19,-.53,.19],[-.11,-.61,.16],[-.02,-.61,.137],[.05,-.53,.105],[.05,-.37,.09]];
  for(let i=1;i<cord.length;i++)B.beam(cord[i-1],cord[i],.017,.017,L.paint,ink);
  B.box(0,.37,.04,.044,3.03,.044,L.metalWorn,iron);
  B.box(0,.52,.11,.62,.09,.22,L.metalWorn,brass,{skip:''});
  B.box(0,.48,.11,.52,.04,.19,L.paint,bulb,{em:.92,skip:''})
 })
}

// Enamel route boards, backed by the existing patrol screens.
function routes(B){
 for(const z of [-6.5,6.5])B.at(8.5,0,z,-pi/2,()=>{
  for(const y of [.09,2.25])B.box(0,y,0,7,.098,.27,L.paint,brass,{em:.14});
  for(const d of [-1,1])B.box(d*3.43,0,0,.105,2.35,.29,L.paint,iron);
  B.box(0,1.33,.137,5.94,.86,.035,L.paint,ink);
  const stop=i=>[i*.84,i<0?1.24:1.48,.17];
  for(let i=-3;i<=3;i++){
   const [x,y]=stop(i);
   if(i>-3)B.beam(stop(i-1),stop(i),.025,.05,L.paint,brass,{em:.3});
   B.box(x,y-.089,.181,.178,.178,.02,L.paint,chalk,{em:.33});
   B.box(x,y-.048,.194,.096,.096,.015,L.paint,i===0?red:ink,{em:.12})
  }
 })
}

export function stationArt(B){
 B.with(1,()=>{concourse(B);refuge(B);intake(B);dispatch(B);routes(B)})
}
