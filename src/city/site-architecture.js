// A west works building on the same slab as each checkpoint. All doors,
// floor clearances and fixtures use the local metre frame, including at
// mirrored compounds. No second floor over the hole in the actual slab.
import {buildPipework} from './site-pipework.js';
import {L} from '../world/textures.js';

const iron=0x474b48,oak=0x987450,cream=0xe9ddba;
const skin={
 // outer finish, district trim, north and south roof heights (prison, base)
 baths:[L.brick,0xbe9377,0x56746a,5.35,4.15,4.2,3.98],
 stairs:[L.plasterWorn,0xb6af99,0x787148,4.3,4.92,4.97,3.8],
 liberty:[L.ashlar,0xc4baa3,0x45657b,4.18,4.18,4.9,3.93],
 rustaveli:[L.plaster,0xc6a072,0x8d4537,4.45,5.48,4.4,3.81],
 vera:[L.plasterWorn,0xafb098,0x49755c,4.3,4.1,4.42,3.62],
 mast:[L.tin,0x848a85,0x964e34,5.15,4.3,4.99,3.96]
};

export function buildAnnex(B,C,t,kind){
 const lab=kind==='base',name=t.district;
 const [skinLayer,color,trim,h1,h2,h3,h4]=skin[name];
 const west=lab?-52:-29,east=lab?-43:-23.5,north=lab?-37:-21,south=lab?-11:-2;
 const x0=lab?-47:-27,cut=lab?-22:-10;
 const openings=lab?[-31,-18]:[-12,name==='baths'?-8.5:-6];
 const width=east-west,cx=(east+west)/2;
 t.station=t.at(x0,north+1,1.12);
 if(!lab)t.stationB=t.at(x0,south-1,1.12);
 function block(x,z,w,d,h,layer=skinLayer,col=color,lo=-.045,mat='stone'){
  const p=t.at(x,z,lo);
  C.box(mat,p.x,p.y,p.z,w,h-lo,d,t.yaw);
  B.box(x,t.y+lo,z,w,h-lo,d,layer,col,{skip:lo>0?'':'b',ao:.46})
 }
 function detail(x,z,w,d,y,h,c=iron,layer=L.metalWorn,em=0){
  B.with(1,()=>B.box(x,t.y+y,z,w,h,d,layer,c,{em}))
 }
 // Independently stepped bays enclose the clerestory above the beam.
 for(const [a,b,h,door] of [[north,cut,lab?h3:h1,openings[0]],[cut,south,lab?h4:h2,openings[1]]]){
  const z=(a+b)/2;
  block(west+.14,z,.28,b-a,h);
  block(cx,a===north?a+.14:b-.14,width-.56,.28,h);
  for(const [m,n] of [[a,door-1.05],[door+1.05,b]])block(east-.14,(m+n)/2,.28,n-m,h);
  block(east-.14,door,.28,2.1,h,skinLayer,color,2.46);
  block(cx,z,width+.23,b-a,h+.19,L.metalWorn,iron,h,'metal');
  detail(east+.06,z,.17,b-a,h-.25,.32,trim,L.paint);
  for(const k of [-1,1])detail(east-.07,door+1.1*k,.49,.14,0,2.5,trim);
  detail(east+.13,door,.85,2.61,2.49,.14,trim);
  detail(east+.24,door,.12,1.12,2.421,.07,cream,L.paint,.87);
  detail(cx,z,width-.36,.14,h-.27,.29);
  detail(cx,z,1.72,.29,h-.35,.09,cream,L.paint,.82)
 }
 const top=lab?h3:h1,back=lab?h4:h2;
 block(cx,cut,width-.56,.18,Math.max(top,back)+.18,L.tin,trim,Math.min(top,back)-.33,'metal');
 function bench(z){
  // Lamp and paperwork face into the room. Use the wall, not the pipe
  // fitting above it, to carry the bracket. No dynamic lights per site.
  B.with(1,()=>B.at(x0,t.y,z,z===north+1?0:Math.PI,()=>{
   const box=(x,y,z,w,h,d,c,l=L.paint,em=0)=>B.box(x,y,z,w,h,d,l,c,{em,skip:''});
   const mark=(u,v,w,h,c,l=-.696,e=.07)=>B.quad([u-w/2,v,l],[u+w/2,v,l],
    [u+w/2,v+h,l],[u-w/2,v+h,l],L.paint,c,{em:e});
   box(0,1.708,-.53,1.44,.103,.42,trim,L.metalWorn);
   box(0,1.633,-.367,1.23,.084,.112,z===south-1?0xffda8b:0xe1f6ff,L.cloth,.83);
   // Portable work order at the left end, local trade symbol to the right.
   mark(-.98,1.022,.485,.58,oak);
   mark(-.98,1.062,.414,.46,cream,-.683,.17);
   mark(-.98,1.47,.18,.07,iron,-.674);
   for(const i of [0,1,2])mark(-1+i*.018,1.344-i*.092,.29-i*.036,.026,iron,-.67);
   mark(.97,1.07,.58,.5,trim);
   const stamp=(x,y,w,h)=>mark(.97+x,1.09+y,w,h,cream,-.679,.2);
   if(name==='vera'){
    stamp(0,.01,.111,.414);stamp(0,.16,.419,.111)
   }else if(name==='baths'||name==='stairs'){
    for(const s of [-1,0,1]){
     stamp(s*.135,.05,.049,.268);
     stamp(s*.135+.035,.318,.049,.088)
    }
   }else if(name==='liberty'){
    stamp(0,.042,.39,.069);stamp(0,.18,.167,.21);stamp(0,.132,.29,.052)
   }else if(name==='rustaveli'){
    for(const i of [-2,-1,0,1,2])stamp(i*.089,.036+Math.abs(i)*.063,.043,.38-Math.abs(i)*.126)
   }else{
    stamp(-.073,.005,.078,.24);stamp(.073,.192,.078,.24);stamp(0,.192,.204,.054)
   }
   box(1,.93,.17,.412,.042,.45,trim,L.cloth,.08);
   mark(1,.943,.316,.018,cream,.403)
  }));

  block(x0,z,2.6,1.16,.93,L.planks,oak,-.04,'wood');
  detail(x0,z,2.67,1.2,.85,.08);
  for(const k of [-1,1])detail(x0+k*1.19,z,.09,1.2,0,.85)
 }
 buildPipework(B,t,kind);
 bench(north+1);
 if(!lab)bench(south-1);
 const screen=(x,z,w,d,h=2.64)=>block(x,z,w,d,h,L.tin,trim,-.04,'metal');
 const stack=(x,z,w,d,h=1.78)=>block(x,z,w,d,h,L.planks,oak,-.04,'wood');
 const tank=(x,z,r,h)=>{
  const p=t.at(x,z);
  C.cyl('metal',p.x,p.y,p.z,r,h,10);
  B.cyl(x,t.y,z,r,h,10,L.metalWorn,trim);
  B.with(1,()=>{
   for(const y of [.24,h-.33])B.cyl(x,t.y+y,z,r+.041,.088,10,L.metalWorn,iron);
   B.cyl(x,t.y+h,z,.119,.49,8,L.metalWorn,iron)
  })
 };
 // The rear half of each room has an independent sightline break.
 // Leave x=-47 clear north of the main shaft and x=-24.7 beside the
 // small shaft. Doors can be reached from outside without descending.
 if(lab)switch(name){
  case 'baths':
   // Quiet telephone exchange. A staggered acoustic barrier shields
   // the switchboard without screening both ends of the aisle.
   screen(-45.84,-31.5,.2,5.3);screen(-49,-29.2,2.32,.22);
   stack(-50.3,-34.5,1.6,2,2.14);screen(-48.8,-18,.3,5.7);
   break;
  case 'stairs':
   // Pressure room. Leave a narrow maintenance walk between vessels.
   for(const z of [-33.7,-29.65,-19.6,-15.6])tank(-50,z,1.12,3.02);
   screen(-45.5,-33.7,.28,4.6);break;
  case 'liberty':
   // Loading dock. The high stack cuts the reader off from the door.
   stack(-45.1,-33.55,2.15,1.63,2.17);
   stack(-49.92,-31.2,2.9,3.4,1.39);
   stack(-50.17,-15.85,2.61,7,2.27);
   stack(-45.18,-20.14,2.55,1.46,1.1);break;
  case 'rustaveli':
   // Radio booths face each other across the distribution aisle.
   for(const x of [-49.5,-45]){
    screen(x,-32.85,2.6,.26);screen(x,-16.35,2.6,.26);
    screen(x,-20.4,2.6,.26)
   }
   break;
  case 'vera':
   // Two triage cubicles, low examination cots and a nursing screen.
   for(const z of [-33,-18]){
    screen(-49,z,.23,5.2);
    block(-50.36,z,1.22,2.24,.72,L.cloth,cream,0,'metal')
   }
   screen(-45.4,-30.4,.23,5);
   break;
  case 'mast':
   // Walk the flywheel pit or emerge behind its insulated motor banks.
   tank(-50.2,-31,1.27,3.8);tank(-50.2,-17,1.27,3.31);
   screen(-45.32,-33.91,.39,3.51);screen(-45.32,-15.25,.39,3.55);
   break
 }else switch(name){
  case 'baths':tank(-27.82,-10.07,.79,3.17);screen(-25.68,-17.61,.16,2.15);break;
  case 'stairs':stack(-27.95,-7.18,1.18,4.21,2.33);stack(-25.06,-18.9,1.56,2,1.43);break;
  case 'liberty':stack(-27.66,-9,1.73,1.09,2.5);stack(-27.66,-7.1,1.73,1.09,2.5);screen(-25.53,-18,.21,2.7);break;
  case 'rustaveli':screen(-26,-8,.16,4.3,3.56);screen(-25.31,-17.76,1.7,.17);break;
  case 'vera':tank(-27.59,-8.25,1,1.47);screen(-25.53,-18,.21,2.7);break;
  case 'mast':screen(-26.51,-8.18,.27,4.31);stack(-25.26,-19,1.47,2.59,2.37);break
 }
}
