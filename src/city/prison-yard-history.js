// The perimeter is standardised by the occupation. Inside it, work surfaces,
// faded sports markings and fittings survive from each former workplace.
// All detail shares the streamed opaque batch and is deliberately flush.
import {yardPartitions} from './yard-passages.js';
import {L} from '../world/textures.js';

const chalk=0xe4d7ad,ochre=0xd6a247,tar=0x575553,iron=0x665849;
const finishes={
 baths:[L.ashlar,0x887969,L.brick,0xc29171],
 stairs:[L.pavers,0xad9681,L.asphalt,0x657f75],
 liberty:[L.cobble,0xb2ab9b,L.asphalt,0x727375],
 rustaveli:[L.pavers,0xad8e6a,L.concrete,0x957059],
 vera:[L.gravel,0xb4a989,L.grass,0xb9ab82],
 mast:[L.asphalt,0x8b8479,L.concrete,0x776e61]
};

export function yardHistory(B,t){
 const name=t.district,[base,col,side,tone]=finishes[name]||finishes.stairs;
 const pad=(x,z,w,d,l=base,c=col,h=.012)=>B.quad([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],
  [x+w/2,h,z-d/2],[x-w/2,h,z-d/2],l,c,{age:.6});
 const line=(x,z,w,d,c=chalk,h=.032)=>pad(x,z,w,d,L.concrete,c,h);
 function circle(x,z,r,c,w=.103,h=.033,n=36){
  const p=(i,d)=>[x+Math.cos(i*2*Math.PI/n)*d,h,z+Math.sin(i*2*Math.PI/n)*d];
  for(let i=0;i<n;i++)B.quad(p(i,r),p(i+1,r),p(i+1,r+w),p(i,r+w),L.concrete,c)
 }
 function edge(x,z,w,d,c){
  for(const k of [-1,1]){
   line(x+w*k/2,z,.09,d-.09,c);
   line(x,z+d*k/2,w+.09,.09,c)
  }
 }
 function grate(x,z,w,d){
  pad(x,z,w+.19,d+.19,L.metalWorn,iron,.024);
  pad(x,z,w,d,L.grating,0x47423d,.033)
 }
 function drum(x,z,r){
  circle(x,z,r,iron,.096,.03,20);
  pad(x,z,1.2*r,1.2*r,L.metalWorn,0x726b60,.02)
 }
 B.with(1,()=>{
  // A single approach ends at the cell block. Avoid a perfectly repeated
  // black stripe in every district, especially in the high skyline view.
  pad(0,13.7,name==='liberty'?6:4.8,33.3);
  for(const k of [-1,1]){
   pad(k*10.3,12.1,13.45,24,side,tone);
   if(k>0)pad(25,-1,6.6,39,base,col);
   else{
    // Match the actual 2 m ladder opening at (-27,-14). The left
    // strip of the old paving now runs through a working annex.
    pad(-25,-17.75,6.6,5.5,base,col);
    pad(-25,2.75,6.6,31.5,base,col);
    pad(-23.85,-14,4.3,2,base,col);
    pad(-28.15,-14,.3,2,base,col)
   }
   pad(k*11,-25.3,21.85,4.8,base,col);
   if(name!=='stairs'&&name!=='vera'){
    for(let j=0;j<5;j++)line(k*2.13,3+j*5.7,.108,3.2,ochre)
   }
  }
  if(name==='stairs'){
   // Former workers' basketball court. Both free throw lanes remain
   // visible underneath the later barricades, with a faded centre circle.
   const x=10.3;
   edge(x,12.1,12.8,23.1,chalk);
   // The old timber backboard remains bolted to the end wall.
   B.box(x,2.09,29.67,1.86,1.15,.24,L.planks,0xbdaf91);
   for(const k of [-1,1]){
    B.box(x+.313*k,2.26,29.533,.043,.51,.03,L.paint,0x8d402c);
    B.box(x,2.49+.246*k,29.535,.586,.041,.03,L.paint,0x8d402c)
   }
   for(const k of [-1,1]){
    const z=12.1+k*9.17;
    pad(x,z,4.16,4.68,L.asphalt,0xa5654e,.021);
    line(x,z-2.34*k,4.25,.09);
    for(const s of [-1,1])line(x+s*2.08,z,.09,4.58);
    circle(x,z-2.34*k,1.6,chalk,.085,.037,24)
   }
   circle(x,12.1,1.66,chalk,.095,.037,24);
   line(x,12.1,12.69,.084);
   for(let i=0;i<10;i++)line(-10,1.6+2.25*i,11.9,.085);
   edge(-10,11.725,12,20.3,ochre)
  }else if(name==='baths'){
   // Ends of the boiler trenches. Vary the ashlar patches and iron
   // cross-drains where the boiler feed lines ran behind the hall.
   for(const x of [-11,11]){
    for(const z of [3,9,16,22])grate(x,z,9.36,.38);
    for(const z of [6,12,19])drum(x,z,1.16)
   }
   for(const z of [-16,-7,3,12])grate(-25,z,.46,7.8);
   // Header pipes wrap the narrow service partitions.
   for(const h of [.58,1.28]){
    B.beam([-18.77,h,9.58],[-18.77,h,22.43],.092,.092,L.metalWorn,0xb18057);
    for(const z of [10,14,18,22])B.box(-18.845,h-.071,z,.285,.142,.09,L.metalWorn,iron)
   }
   for(const h of [1.08,1.44]){
    B.beam([-29.59,h,-18],[-29.59,h,18],.13,.13,L.metalWorn,0x966240);
    for(let j=-16;j<=16;j+=4)
     B.box(-29.64,h-.108,j,.26,.216,.091,L.metalWorn,iron)
   }
  }else if(name==='liberty'||name==='mast'){
   const office=name==='liberty';
   // Queue bays at the Permit Office, wider repair lanes at the mast.
   const n=office?7:4,stride=21/n;
   for(const k of [-1,1]){
    for(let i=0;i<=n;i++)line(k*10,1.55+i*stride,10.8,.121,office?chalk:ochre);
    for(let i=0;i<n;i++){
     const z=1.55+stride*(i+.5);
     if(office){
      pad(14.1*k,z,.92,1.9,L.asphalt,0x417698,.024);
      // Horizontal white bars of the old queue markings.
      for(let j=-1;j<=1;j++)line(14.1*k,z+j*.45,.59,.109)
     }else{
      grate(k*10,z,6.9,.59);
      for(const side of [-1,1])line(k*10,z+side*.94,7,.43,tar)
     }
    }
   }
   if(office)for(let i=-3;i<=3;i++)line(i*.79,24.8,.4,2.72)
  }else if(name==='rustaveli'){
   // A laid-out scenic floor, with a circular turntable plot. Stage
   // flats were squared to the faint old grid along the western edge.
   for(const k of [-1,1]){
    edge(k*10.3,12.1,12.45,22.6,ochre);
    for(const z of [6.25,17.95]){
     circle(k*10.3,z,4.65,k===1?chalk:tar,.132,.033,32);
     circle(k*10.3,z,1.5,ochre,.22,.033,18);
     for(const a of [-1,1]){
      line(k*10.3+3*a,z,1.28,.139);
      line(k*10.3,z+3*a,.139,1.28)
     }
    }
   }
  }else if(name==='vera'){
   // Low earthen nursery rows: deliberately no hedge or visual cover.
   for(let i=0;i<16;i++){
    const z=9.81+i*.72,x=16.86;
    B.box(x,.12,z,.08,2.13,.055,L.woodTrim,0x9b7a53)
   }
   for(const h of [.56,1.1,1.64])B.box(16.795,h,15,.065,.071,11.84,L.woodTrim,0xae9264);
   for(const k of [-1,1]){
    for(let i=0;i<5;i++){
     const x=k*(5.14+i*2.56);
     for(const z of [6,18]){
      pad(x,z,1.79,9.69,L.dirt,0x846e55,.021);
      for(const side of [-1,1]){
       pad(x+side*.86,z,.068,9.66,L.woodTrim,0x947756,.028);
       pad(x+side*.36,z,.51,9.45,L.grass,i%2?0x8b935c:0xa6a875,.027)
      }
     }
    }
    pad(10.3*k,12,13.45,1.9,L.pavers,0xbcb4a3,.021)
   }
  }
  // Braced horizontal rails give both the long and short faces of the
  // service corridor a human scale without changing lines of sight.
  const rails=[[-19,16,13],[-19,-2,11.2]];
  yardPartitions((x,z,w,h,d)=>{if(w<d&&rails.length<4)rails.push([x,z,d])},t);
  for(const [x,z,d] of rails){
   for(const h of [.32,1.96])B.box(x,h,z,.28,.088,d,L.metalWorn,iron);
   for(const k of [-1,1])B.box(x,.04,z+k*(d/2-.07),.27,2.36,.13,L.metalWorn,iron)
  }
 })
}
