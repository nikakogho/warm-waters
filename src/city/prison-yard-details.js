// All markings and fittings stay within the yard's existing occupied solids.
import {L,SIGN} from '../world/textures.js';
import {sign} from '../world/arch.js';

const iron=0x454947,brass=0xcf9f51,ivory=0xd8c8a3;
export function yardDetails(B,t,paint){
 B.at(0,t.y,0,0,()=>{
  const trim=(x,y,z,w,h,d,c=iron,l=L.metalWorn)=>B.box(x,y,z,w,h,d,l,c,{skip:y>.2?'':'b'});
  const patch=(x,z,w,d,l,col,y=.013)=>B.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],
    [x+w/2,y,z-d/2],[x-w/2,y,z-d/2],l,col);
  // Trucks wear a double track through the checkpoint. The assembly
  // square is reused from the original works and remains off the escape line.
  patch(0,15,5.62,32,L.asphalt,0x948778);
  for(const s of [-1,1]){
   patch(1.16*s,15,.63,31.92,L.asphalt,0x6e655c,.021);
   patch(2.76*s,15,.095,32,L.concrete,ivory,.025);
   patch(9.5*s,9.6,11,20,L.pavers,0x948b7a);
   patch(9.5*s,15,7.4,1.32,L.gravel,0x645646,.022);
   patch(6*s,25,6.2,1.3,L.gravel,0x746b60)
  }
  trim(0,4.84,30,7.1,.2,1.03,paint);
  trim(-23,2.42,30,2.5,.16,.63,iron);
  // Wicket locked open against the outside, its old door frame remains.
  for(const x of [-24.15,-21.85])trim(x,0,30,.125,2.45,.55);
  trim(-25.18,.03,30.31,1.98,2.33,.085,paint,L.corrugated);
  for(const s of [-1,1]){
   const x=5.29*s;
   trim(x,.09,30.315,3.16,3.68,.08,paint,L.corrugated);
   trim(x,3.69,30.35,3.2,.12,.11);
   trim(x,.12,30.35,3.2,.14,.11);
   B.beam([x-1.53,.19,30.37],[x+1.53,3.7,30.37],.08,.104,L.metalWorn,iron);
   trim(s*3.76,.12,30.368,.09,3.66,.09);
   // Service doors in the tower bases face into the yard.
   B.at(s*26,0,s*25,s>0?Math.PI:0,()=>{
    const intake=s>0;
    trim(-1,.02,2.015,1.25,2.24,.082,iron);
    trim(-1,.05,2.067,1.14,2.14,.039,0x877964,L.metalWorn);
    trim(-.61,1.06,2.10,.22,.05,.06);
    trim(0,2.57,2.33,3.84,.115,.91,paint);
    trim(.76,.94,2.031,1.84,1.32,.111,ivory,L.woodTrim);
    trim(.76,1.03,2.085,1.69,1.14,.058,0x514e46,L.window);
    trim(.76,.92,2.145,1.95,.088,.41,0x745336,L.woodTrim);
    trim(.76,1.51,2.141,1.74,.062,.054);
    const face=(m,h,d)=>[m,h,d];
    sign(B,face,0,2.95,2.01,.82,intake?SIGN.ruPost:SIGN.danger,2.01,{board:false});
    B.with(1,()=>{
     for(const side of [-1,1])
      B.beam([1.74*side,2.18,2],[1.74*side,2.56,2.68],.049,.072,L.metalWorn,iron);
     for(let i=-3;i<=3;i++)trim(.76+i*.219,1.02,2.148,.034,1.18,.042);
     if(intake){
      trim(.54,1.01,2.25,.48,.078,.184,ivory,L.concrete);
      trim(1.26,1,2.21,.26,.16,.22)
     }else{
      trim(-.09,.28,2.04,.17,1.38,.17,0x76715e);
      for(const h of [.44,1.1,1.57])trim(-.09,h,2.054,.213,.06,.2)
     }
    });
    trim(0,7.57,2.09,4.38,.31,.11,paint);
    trim(0,5.81,2.22,4.69,.088,.24);
    B.with(2,()=>{for(let j=0;j<5;j++)trim(0,1.54+.066*j,2.10,.63,.042,.026)})
   })
  }
  // Actual intercom bell and electrical isolator, not just coloured boxes.
  trim(8,1.54,10,.8,.075,.64);
  trim(8,1.055,10.27,.41,.38,.063,0x372d22);
  trim(8,1.15,10.314,.225,.195,.052,0xeac159,L.paint);
  B.cyl(8,1.59,10,.169,.12,10,L.metalWorn,iron);
  B.cyl(8,1.71,10,.148,.218,10,L.paint,0xe44826,{em:.34,r1:.107});
  trim(-19,1.435,4,.93,.072,.71);
  for(const s of [-1,1]){
   trim(-19+s*.414,.81,4,.06,.5,.22,iron);
   trim(-19+s*.46,1.14,4,.075,.11,.33,brass)
  }
  trim(-9,.927,21,1.79,.024,1.08,0x705e45,L.woodTrim);
  for(const s of [-1,1])trim(-9+s*.655,.025,21,.06,.936,1.091);
  B.with(1,()=>{
   const F=(x,y,d)=>[x,y,30.33+d];
   sign(B,F,-1.48,4.02,2.42,.71,SIGN.ruKpp,.008,{board:false});
   for(const s of [-1,1])trim(s*5.29,1.44,30.386,1.63,1.18,.066);
   sign(B,F,-5.29,1.48,1.55,1.1,SIGN.ruZone,.095,{board:false});
   sign(B,F,5.29,1.48,1.55,1.1,SIGN.ruStop,.095,{board:false});
   sign(B,F,-25.18,1.08,.62,.66,SIGN.danger,.03,{board:false});
   for(const s of [-1,1]){
    // Only the outer face projects over the guard side. Painted bars
    // coincide with the existing concrete block in front of the gate.
    for(let i=-3;i<=3;i++){
     const x=s*6+i*.66;
     B.quad([x-.24,.22,25.331],[x+.04,.22,25.331],[x+.29,.83,25.331],[x+.01,.83,25.331],
      L.concrete,i%2===0?iron:0xd4ab64)
    }
    trim(s>0?17:-19,.1,s>0?15:16,.236,.09,s>0?12.04:13.04);
    for(const z of [9.1,12,15,18,20.9])trim(s>0?17:-19,0,z+(s<0?1:0),.21,s>0?2.44:2.5,.13);
    for(let i=0;i<4;i++)patch(10*s,8+i*1.78,7,.064,L.concrete,ivory,.027)
   }
   patch(-23,28.1,1.9,5.1,L.gravel,0x948a75);
   patch(-19,4,2.1,1.5,L.gravel,0x746657);
   patch(-9,21,2.72,1.96,L.gravel,0x736550)
  })
  B.with(2,()=>{
   for(let i=0;i<6;i++)trim(-19,.51+.077*i,4.31,.53,.036,.036);
   for(const x of [-12,14])for(const k of [-1,1]){
    const a=x===14?1.21:1.87;
    trim(x+k*(x===14?1.05:.77),.04,x===14?11:20,.114,a,x===14?1.433:2.03,0x524532)
   }
  })
 })
}
