// All dimensions in metres above the display top. One opaque atlas batch
// per removable display, independent of the console and the wall benches.
import {L} from '../world/textures.js';

const graphite=0x303637,steel=0xb5b5a6,brass=0xbf874b,ochre=0xf3af34,olive=0x778266;
const ids={
 baths:0x68d7ce,stairs:0xe78943,liberty:0xffb835,
 rustaveli:0x73bde9,vera:0xdd5751,mast:0xeec448
};
export function labTint(id){return ids[id]}

export function prototype(B,id){
 const paint=ids[id],metal=L.metal;
 if(!paint)throw Error('Unknown prototype '+id);
 const block=(x,y,z,w,h,d,c=graphite,em=0)=>B.box(x,y,z,w,h,d,metal,c,{skip:'',em});
 const bar=(a,b,w,c=steel)=>B.beam(a,b,w,w,metal,c,{caps:true});
 // Axis along the bench. Side and end faces have independent normals.
 function roll(x,y,z,r,w,color,n=12){
  const p=(d,k)=>[x+d*w/2,y+r*Math.cos(k*2*Math.PI/n),z+r*Math.sin(k*2*Math.PI/n)];
  for(let i=0;i<n;i++){
   B.quad(p(-1,i),p(-1,i+1),p(1,i+1),p(1,i),metal,color);
   for(const s of [-1,1])B.tri([x+s*w/2,y,z],p(s,i),p(s,i+s),metal,color)
  }
 }
 function handle(x,y,z,w){
  for(const s of [-1,1])block(x+s*w/2,y,z,.035,.105,.04,steel);
  block(x,y+.082,z,w+.045,.04,.054)
 }
 switch(id){
  case 'baths':{
   // A suitcase-sized field pulse unit, insulated coils and a switch bank.
   block(0,0,0,1.15,.19,.65,olive);
   block(0,.19,0,1.18,.035,.68);
   for(const s of [-1,1]){
    const x=s*.29;
    B.cyl(x,.225,-.035,.177,.39,14,metal,graphite);
    for(let k=0;k<6;k++)B.lathe(x,.26+k*.055,-.035,[[.176,0],[.194,.007],[.194,.032],[.176,.038]],12,metal,brass);
    B.lathe(x,.595,-.035,[[.2,0],[.2,.045],[.155,.065],[0,.065]],16,metal,steel);
    B.cyl(x,.66,-.035,.045,.064,8,metal,ochre);
    handle(x,.22,.275,.25)
   }
   bar([-.29,.69,-.035],[0,.76,-.035],.03);
   bar([0,.76,-.035],[.29,.69,-.035],.03);
   block(-.22,.04,.33,.34,.105,.026);
   for(let k=0;k<4;k++)block(-.34+.073*k,.068,.349,.054,.048,.014,paint,.36);
   for(const x of [.15,.27,.39])block(x,.059,.343,.077,.077,.065,x===.39?0xc83627:steel);
   break
  }
  case 'stairs':{
   // Twin optical channels on a folding sight stand. Coated front elements
   // are slightly inset in rubber bellows, catching a cool blue reflection.
   B.at(0,0,0,-1.08,()=>{
    for(const s of [-1,1]){
     for(const t of [-1,1])bar([.1,.36,t*.093],[s*.34,.015,t*.23],.041,olive);
     const z=s*.14;
     roll(0,.49,z,.116,.58,olive,16);
     for(const x of [-.26,.19,.29])roll(x,.49,z,.133,.055,graphite,16);
     roll(-.362,.49,z,.078,.17,graphite);
     roll(-.45,.49,z,.092,.049,steel);
     roll(.326,.49,z,.114,.03,brass,16);
     roll(.345,.49,z,.095,.015,0x28486b,16);
     roll(.358,.525,z-.028,.025,.01,0x7fbed5,8)
    }
    block(.013,.314,0,.37,.088,.34);
    block(-.02,.44,0,.38,.165,.129);
    B.cyl(0,.6,0,.077,.088,12,metal,graphite);
    B.cyl(0,.678,0,.082,.019,12,metal,paint)
   });break
  }
  case 'liberty':{
   // Recovery drum with guide roller, wound line and a hanging tow eye.
   block(0,0,0,1.3,.058,.56);
   roll(0,.355,0,.197,.74,steel,16);
   for(let i=0;i<12;i++)roll(-.32+i*.058,.355,0,.205,.032,graphite,12);
   for(const s of [-1,1]){
    roll(.36*s,.355,0,.286,.046,paint,16);
    block(s*.427,.053,0,.106,.364,.42,olive);
    roll(s*.49,.355,0,.184,.222,graphite);
    roll(s*.613,.355,0,.126,.048,steel);
    block(s*.328,.064,.251,.047,.221,.089);
   }
   roll(0,.231,.29,.048,.68,steel);
   bar([0,.265,.14],[0,.303,.341],.028);
   bar([0,.303,.341],[0,.2,.436],.032,ochre);
   const p=i=>[.075*Math.cos(i*Math.PI/5),.126+.074*Math.sin(i*Math.PI/5),.436];
   for(let i=0;i<10;i++)B.beam(p(i),p(i+1),.029,.042,metal,paint);
   break
  }
  case 'rustaveli':{
   // Fold-out decoy drone, four two-blade rotors and a radio whip.
   block(0,.114,0,.415,.137,.358,steel);
   block(0,.149,0,.442,.037,.38);
   block(0,.251,-.026,.31,.074,.272,olive);
   for(const s of [-1,1]){
    block(s*.135,.01,0,.03,.127,.04);
    block(s*.135,0,0,.053,.027,.38);
    for(const t of [-1,1]){
     const x=s*.455,z=t*.334;
     bar([0,.193,0],[x,.19,z],.055,graphite);
     B.cyl(x,.126,z,.066,.145,10,metal,steel);
     B.cyl(x,.265,z,.07,.03,10,metal,t===1?paint:0xbb5144,{em:.15});
     B.at(x,.299,z,s+t*.48,()=>{
      for(const a of [-1,1])B.beam([0,0,0],[a*.298,.012*a,a*.027],.043,.012,metal,graphite,{caps:true});
      B.cyl(0,-.015,0,.041,.05,8,metal,graphite)
     })
    }
   }
   B.cyl(0,.325,-.074,.065,.049,10,metal,graphite);
   bar([0,.37,-.074],[.04,.568,-.18],.015);
   block(0,.149,.202,.124,.048,.017,paint,.42);break
  }
  case 'vera':{
   // Portable pressure sterilizer with a latched lid, dial and a tray.
   const enamel=0xe4ded1;
   block(0,0,0,1.25,.088,.626,olive);
   B.lathe(-.225,.088,0,[[.245,0],[.279,.06],[.279,.49],[.263,.51],[0,.51]],20,metal,enamel);
   B.lathe(-.225,.59,0,[[.29,0],[.29,.05],[.194,.11],[0,.11]],20,metal,steel);
   handle(-.225,.7,0,.22);
   for(let i=0;i<4;i++)B.at(-.225,.54,0,i*Math.PI/2+.5,()=>block(0,0,.278,.047,.14,.042));
   block(-.225,.188,.279,.256,.147,.018,paint);
   const wave=[[-.333,.257],[-.279,.257],[-.245,.302],[-.217,.217],[-.192,.257],[-.12,.257]];
   for(let i=1;i<wave.length;i++)bar([...wave[i-1],.291],[...wave[i],.291],.011,enamel);
   block(.361,.088,-.169,.35,.354,.219,graphite);
   B.at(.361,.29,-.058,-Math.PI/2,()=>{
    roll(0,0,0,.124,.046,steel,16);roll(.026,0,0,.105,.014,enamel,16);
    bar([.041,0,0],[.041,.06,.04],.012,paint)
   });
   block(.347,.11,.126,.43,.032,.278,steel);
   for(let k=0;k<4;k++)B.cyl(.204+k*.09,.14,.136,.038,.154,9,metal,k===3?paint:enamel);
   break
  }
  case 'mast':{
   // Twin-lever control cradle and a scale replica of the engineering walker.
   block(0,0,.376,.92,.106,.307,olive);
   block(0,.107,.367,.396,.018,.233);
   for(const s of [-1,1]){
    bar([s*.33,.1,.37],[s*.33,.247,.41],.044);
    roll(s*.33,.259,.41,.05,.123,graphite,8);
    block(s*.1,.126,.376,.133,.009,.14,0x6293a2,.22)
   }
   block(0,.293,-.2,.544,.187,.616,olive);
   block(0,.47,-.23,.372,.093,.347,graphite);
   for(const s of [-1,1]){
    B.cyl(s*.112,.56,-.28,.055,.134,9,metal,olive);
    B.cyl(s*.112,.693,-.28,.041,.004,9,metal,graphite);
    for(const z of [-.43,.018]){
     const knee=[s*.445,.404,z];
     bar([s*.166,.35,z],knee,.09,olive);
     roll(...knee,.062,.131,steel,8);
     bar(knee,[s*.547,.059,z],.087,graphite);
     block(s*.547,0,z,.179,.066,.151,olive)
    }
    block(s*.18,.259,.096,.088,.077,.056,paint,.24)
   }
   block(0,.134,.128,.784,.149,.07);
   for(let i=-3;i<=3;i++)bar([i*.097-.03,.139,.167],[i*.097+.03,.274,.167],.038,paint);
   break
  }
 }
}
