import {L} from '../world/textures.js';
import {sign} from '../world/arch.js';

// All heights are taken from the *centre* of the corresponding game solid.
// The terrain can vary along a single wall. No new obstacles or lights.
export function fortProps(B,t){
 const h=(x,z)=>t.at(x,z).y;
 const steel=0x515958,iron=0x313938,chalk=0xece0bb,oxide=0x995535;
 const box=(x,y,z,w,a,d,c=steel,l=L.metalWorn)=>B.box(x,y,z,w,a,d,l,c,{skip:'b',ao:.68});
 const plate=(x,y,z,w,a,c,l=L.paint)=>B.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+a,z],[x-w/2,y+a,z],l,c);
 const rod=(a,b,r,c=steel)=>B.beam(a,b,r,r,L.metal,c);
 const both=[-1,1];

 if(t.id==='prison')for(const x of [-7,6]){
  // Iron stockades on a repurposed masonry plinth. The permanent frame
  // supports the old flat awning even beyond the cutout mesh's draw range.
  B.at(x,h(x,-2.5),-2.5,0,()=>{
   const roof=x<0?0x825649:0x56696c;
   box(0,.09,0,4.075,.26,2.97,0x81796a,L.plasterWorn);
   box(0,.945,0,4.13,.14,3,0x958b78,L.concrete);
   box(0,2.8,0,4.12,.17,3,iron);
   // Folded zinc, gabled end cheeks and gutters.
   for(const s of both){
    for(const z of [-1.46,1.46])box(s*1.98,-.08,z,.135,3.18,.135,iron);
    box(s*2,1.06,0,.09,1.8,.092,steel);
    box(s*2,1.86,0,.09,.076,2.94,iron);
    const a=[-2.18*s,3.105,1.65*s],b=[2.18*s,3.105,1.65*s];
    B.quad(a,b,[b[0],3.55,0],[a[0],3.55,0],L.tin,roof);
    const e=2.105*s;
    B.tri([e,3.09,1.61*s],[e,3.09,-1.61*s],[e,3.55,0],L.corrugated,steel);
    rod(a,b,.095,iron);
    box(0,1.84,s*1.47,4,.082,.083,iron);
    // Barred sides and back. The front has a locked central grille.
    for(let i=-4;i<=4;i++)box(2*s,1.055,i*.283,.042,1.78,.042,iron);
    for(let i=-6;i<=6;i++)box(i*.29,1.055,s*1.46,.042,1.78,.042,iron);
   }
   box(0,3.51,0,4.39,.091,.14,steel);
   box(0,.025,1.5,1.54,1.07,.083,steel);
   for(const s of both)box(s*.747,.025,1.54,.065,2.75,.072,iron);
   // Bed boards and folded blankets visible through the gate.
   box(0,1.1,-.86,3.77,.18,.85,0x786146,L.planks);
   for(const s of both)box(s*.97,1.28,-.84,1.61,.14,.72,s<0?0x6e7c65:0x988e71,L.cloth);
   B.with(1,()=>{
    for(const s of both)for(let i=-3;i<=3;i++)
     rod([i*.65,3.55,0],[i*.65,3.106,s*1.65],.035,roof);
    sign(B,(u,y,d)=>[u,y,1.544+d],0,.22,.58,.58,x<0?20:17,.024);
    box(.65,1.37,1.543,.32,.13,.1);
    box(.635,1.3,1.62,.093,.126,.047,0xc9a255);
    // Rainwater downpipe and iron diagonal braces at the ends.
    B.cyl(-2.055,.13,1.58,.051,2.98,7,L.metal,steel);
    for(const s of both)rod([2.037*s,1.08,-1.39],[2.037*s,2.8,1.39],.056);
   })
  })
 }

 if(t.id==='radio'){
  // Faceted microwave dish and feed horn fixed to the mast's upper frame.
  B.at(-7,h(-7,-2.5)+10,-2.5,.61,()=>{
   const point=(i,r,z)=>[r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8),z];
   for(let i=0;i<16;i++){
    const a=point(i,1.17,1.79),b=point(i+1,1.17,1.79),p=[0,0,1.31];
    B.tri(p,a,b,L.paint,0xe6dfc8);B.tri(p,b,a,L.metal,0x969984);
    if(i%4===0)rod(a,[0,0,2.19],.032)
   }
   box(0,-.082,2.2,.155,.163,.21,iron);
   box(0,-.15,1,.23,.3,.81)
  })
 }

 B.with(1,()=>{
  // Bands turn the walkable pallet into individually crated cargo. Canvas
  // seams and webbing give the low sand cover a readable silhouette too.
  const c=h(8,1),s=h(-8,1);
  for(const z of [-.2,2.2]){
   rod([6.65,c+.15,z],[9.35,c+1.62,z],.107,0x966538);
   box(8,c+.08,z,2.83,.108,.085,iron);
   box(8,c+1.55,z,2.83,.1,.085,iron)
  }
  for(const a of both)box(8+1.38*a,c+.81,1,.08,.115,2.405,0x855e3c,L.woodTrim);
  sign(B,(u,y,d)=>[u,y,2.21+d],8.59,c+.29,.46,.46,22,.013);
  for(const z of [.2,1.8])for(const y of [.27,.61])box(-8,s+y,z,3.615,.049,.055,0x594837,L.burlap);
  for(const x of [-9,-8,-7])box(x,s+.922,1,.106,.045,1.628,0x706045,L.cloth);
  // Upper lamps are controlled by signals(). Keep their faces uncovered.
  const a=h(-12,.5),u=h(11,-3);
  box(-12,a+.08,.5,.77,.14,.51,iron);
  for(let i=0;i<4;i++)plate(-12,a+.64+i*.062,.739,.43,.036,iron);
  for(const d of both){
   box(-12+d*.319,a+.92,.75,.046,.44,.042,chalk);
   box(11+d*.527,u+.13,-2.585,.055,1.15,.055,iron)
  }
  box(11,u+.085,-3,1.23,.139,.845,iron);
  plate(10.85,u+.73,-2.592,.54,.16,chalk);
  for(let i=0;i<4;i++)plate(10.85,u+.755+i*.03,-2.586,.42,.012,iron);
  box(11.34,u+.7,-2.55,.102,.196,.13,0xd1b269);
  if(t.id==='depot')for(const [x,z,w,y] of [[-7,-2.8,5,2.65],[5,-2.7,2.6,2.6],[-15,-2,3,1.5]]){
   const base=h(x,z),front=z+1.1;
   // Locking rods, door hinges and a contrasting painted customs seal.
   for(const d of both){
    const q=x+d*w*.16;
    B.cyl(q,base+.15,front+.081,.036,y-.29,6,L.metal,0xbbb49d);
    box(q+d*.14,base+.58,front+.126,.31,.051,.042);
    for(const ht of [.26,y-.36])box(x+d*w*.445,base+ht,front+.034,.25,.104,.082,0xb7bbab);
    box(x+d*.49*w,base+y-.093,z,.086,.126,2.24,iron)
   }
   box(x,base+.47,front+.094,.22,.092,.04,oxide)
  }
  if(t.id==='fuel')for(const x of [-7,6,-15]){
   const y=h(x,-2.5);
   // Fill cap, goose-neck vent and a banded gauge against the tank.
   B.cyl(x,y+3.62,-2.5,.38,.135,12,L.metal,iron);
   B.cyl(x+.76,y+3.32,-2.5,.067,.8,7,L.metal,oxide);
   B.lathe(x+.76,y+4.08,-2.5,[[.155,0],[.155,.06],[0,.14]],8,L.metal,iron);
   box(x,y+.39,-1.128,.116,2.57,.099,iron);
   for(let j=0;j<12;j++)plate(x,y+.48+j*.2,-1.073,.086,.099,chalk);
   B.at(x,y,-2.5,-Math.PI*.15,()=>sign(B,(u,v,d)=>[u,v,1.345+d],0,1.22,.615,.615,14,.039))
  }
  if(t.id==='barracks')for(const x of [-7,6]){
   const y=h(x,-2);
   box(x,y+3.65,-2,.145,.12,3.8,iron);
   // A sleeved flue under a conical rain cap.
   const pipe=x+(x<0?-.81:1.16),z=x<0?-2.82:-1.37,top=y+3.7-Math.abs(pipe-x)*1.22/2.95;
   B.cyl(pipe,top-.16,z,.202,.245,8,L.metalWorn,oxide);
   B.cyl(pipe,top+.08,z,.128,1.045,8,L.metalWorn,iron);
   B.lathe(pipe,top+1.12,z,[[.221,0],[.221,.049],[0,.167]],8,L.metal,0x858477);
   for(const d of both){
    for(const offset of [-.51,-1.85,-3.47])
     B.beam([x,y+3.713,offset],[x+2.946*d,y+2.495,offset],.092,.022,L.cloth,0x514932);
    for(const edge of [-3.41,-.98])box(x+d*2.48,y-.14,edge,.125,2.68,.124,iron);
    rod([x+d*2.515,y+.18,-3.39],[x+d*2.515,y+2.33,-.97],.07,steel);
    box(x+d*2.76,y+2.48,-2,.1,.12,3.67,0x676448,L.cloth);
    rod([x,y+3.67,-3.75],[x+2.89*d,y+2.49,-3.75],.111,0x65634c)
   }
   // Watch rosters and maps fixed to the rear wall of the open shelter.
   box(x,y+.94,-3.325,3.23,1.25,.101,0x695539,L.woodTrim);
   for(let i=0;i<5;i++)plate(x+(i-2)*.605,y+1.18+(i%2)*.086,-3.268,.49,.73,i===0?0xcfa979:chalk);
   for(let i=0;i<5;i++)for(let j=0;j<6;j++)plate(x+(i-2)*.605,y+1.299+(i%2)*.086+j*.087,-3.26,j===5?.29:.4,.02,0x786958)
  }
 })
}
