// Reused regional works: retain their surfacing, process plant and fittings
// under the common checkpoint markings. No update loop or collision changes.
import {L,SIGN} from '../world/textures.js';
import {sign} from '../world/arch.js';

const iron=0x414747,pale=0xd3c9b3,amber=0xd4a047,oak=0x796151;
const surface={
 baths:[L.cobble,0xd2b397],stairs:[L.pavers,0x998d83],liberty:[L.asphalt,0xbdb1a7],
 rustaveli:[L.asphalt,0xb3a9a1],vera:[L.concrete,0x938f83],mast:[L.asphalt,0xafa7a3]
};

export function dressBase(B,t,blocks,accent){
 const [paving,tint]=surface[t.district];
 const trim=(x,h,z,w,d,l,c=iron,m=L.metalWorn)=>B.box(x,h,z,w,d,l,m,c,{skip:h>0?'':'b'});
 const floor=(x,z,w,d,m=paving,c=tint,h=.011)=>B.quad([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],
  [x+w/2,h,z-d/2],[x-w/2,h,z-d/2],m,c,{age:.53});
 const line=(x,z,w,d,c=amber,h=.024)=>floor(x,z,w,d,L.concrete,c,h);
 const plaque=(x,z,h,w,d,which)=>{
  trim(x,h-.053,z,w+.1,d+.106,.093);
  sign(B,(u,y,q)=>[x+u,y,z+q],0,h,w,d,which,.053,{board:false})
 };
 B.at(0,t.y,0,0,()=>{
  // Main gates and apron continue the 7m road. The inner approach
  // narrows at the search bay immediately before the technical fence.
  floor(0,50,7,12);floor(0,40,85.98,8);
  floor(0,10.75,5.63,50.5);
  for(const k of [-1,1]){
   floor(k*40,-4,6,79.96);
   floor(k*27,-10.4,5.5,68);
   floor(k*14,6.5,19.9,19,L.gravel,0x9b8b7c);
   floor(k*16,31.5,20,6.7,L.dirt,0xaca496);
   floor(k*14,-7,19.9,4.6,L.ashlar,0xa19d8f);
   floor(k*9.4,50,6.3,2,L.gravel,0x87786c)
  }
  floor(-40,49,2.4,9.92,L.gravel,0x837964);
  B.with(1,()=>{
   for(const k of [-1,1]){
    line(3.5*k,50,.112,12);
    line(0,40+k*3.6,84,.123,pale);
    for(let i=0;i<10;i++)line(40*k,-38+i*7.6,.09,3,pale);
    for(let i=0;i<6;i++)line(2.47*k,-9+i*7,.11,4);
    for(let i=0;i<5;i++)line(k*(16+i*2.6),32,.12,5.55);
    for(const z of [31,50]){
     const x=k*(z===31?9:9.4),w=z===31?6:5.2;
     trim(x,.153,z,w+.018,.19,.643,amber,L.concrete);
     for(let j=-2;j<=2;j++){
      const u=x+j*.85;
      B.quad([u-.31,.42,z+.318],[u+.014,.42,z+.318],[u+.31,.94,z+.318],[u,.94,z+.318],L.concrete,iron)
     }
    }
    // Blocky pier caps and the hand-painted level number above each reader.
    for(const [z,x,h,depth,n] of [[54,5.42,5.78,.9,1],[27,3.35,4.98,.62,2]]){
     trim(k*x,h-.08,z,1,.2,depth+.16,accent);
     for(let i=0;i<n;i++)trim(k*x+(i-(n-1)*.5)*.19,2.25,z+depth*.5+.011,.1,.69,.024,pale,L.paint)
    }
   }
   for(let j=-4;j<=4;j++)line(j*.7,47,.36,1.3,pale);
   for(let i=-5;i<=5;i++)line(i*7,40,3.3,.121);
   for(const z of [28.6,52.6])line(0,z,5,.28,pale);
   plaque(0,54.396,4.82,2.8,.77,SIGN.ruKpp);
   plaque(-37,54.363,1.55,1.32,.88,SIGN.ruStop);
   plaque(0,27.322,4.15,2.07,.7,SIGN.ruHQ);
   // Officer's gate lodge, three separate windows under a common hood.
   for(const x of [11.6,13.55,15.5]){
    trim(x,1.02,43.46,1.65,1.39,.097,pale,L.woodTrim);
    trim(x,1.1,43.401,1.49,1.23,.055,0x667886,L.window);
    trim(x,1.1,43.36,.057,1.23,.042);
    trim(x,1,43.39,1.73,.105,.32,oak,L.woodTrim)
   }
   trim(13.5,2.6,43.24,6.8,.093,.6,accent);
   // The feed isolator is operated from the street side.
   trim(-13,1.49,45,.91,.094,.75);
   trim(-13,.806,45.32,.41,.59,.072);
   trim(-13,.75,45.335,.56,.055,.09,amber);
   for(const side of [-1,1])trim(-13+side*.167,.25,45.308,.102,.51,.044,0xa3956c);
   for(const [x,z] of [[47,48],[-48,-46]]){
    B.at(x,0,z,z<0?0:Math.PI,()=>{
     trim(0,.04,2.459,1.47,2.57,.074);
     trim(0,.08,2.51,1.29,2.42,.063,accent,L.tin);
     trim(.43,1.16,2.58,.196,.044,.125,pale);
     trim(0,2.68,2.56,1.84,.095,.61,accent);
     for(const k of [-1,1]){
      trim(2.51*k,0,0,.18,5.65,.22);
      trim(0,6.81,k*2.74,5.79,.11,.24);
      trim(k*2.74,6.81,0,.24,.11,5.22);
      trim(0,8.53,k*2.6,5.79,.42,.11,accent)
     }
    })
   }
   for(const [x,z,kind] of blocks)B.at(x,0,z,x===48?-Math.PI/2:0,()=>{
    if(kind==='tank'){
     for(const h of [.12,2.96,5.89])B.cyl(0,h,0,4.29,.13,16,L.metalWorn,iron,{cap:false});
     B.beam([0,6.53,0],[0,6.53,4.49],.26,.27,L.metalWorn,iron);
     B.beam([0,0,4.49],[0,6.59,4.49],.26,.27,L.metalWorn,iron)
    }else if(kind==='shop'){
     trim(-1,.02,5.034,5.2,3.36,.11,iron);
     trim(-1,.03,5.107,4.94,3.25,.063,accent,L.tin);
     trim(-1,3.48,5.13,5.56,.12,.52,iron);
     trim(2.87,1.3,5.056,1.69,1.22,.12,pale,L.woodTrim);
     trim(2.87,1.38,5.13,1.54,1.06,.043,0x677177,L.window);
     for(let j=0;j<6;j++)trim(-1,.22+.54*j,5.156,4.93,.058,.057);
     for(const k of [-1,1])trim(k*4.77,0,4.99,.17,4.13,.17)
    }else if(kind==='store'){
     // Container locking bars and a painted serial panel.
     for(const k of [-1,1]){
      trim(k*2.86,0,4.52,2.54,2.65,.054,0x978572,L.tin);
      for(const m of [-.63,.63])trim(k*2.86+m,.06,4.58,.072,2.55,.082);
      trim(k*2.86,1.13,4.62,1.48,.09,.091);
      trim(k*2.86,1.93,4.56,.69,.33,.017,pale,L.paint)
     }
    }else if(kind==='antenna'){
     for(const h of [2,4,6,8])trim(0,h,0,2.25,.18,2.25,amber);
     trim(0,11.22,.592,3.64,.93,.064,iron,L.grating);
     trim(0,12.6,0,.084,2.32,.094)
    }else{
     for(const k of [-1,1]){
      trim(0,4.08,4.94*k,9.7,.34,.22);
      for(const j of [-1,1])B.beam([j*4.77,3,4.95*k],[j*3.45,4.14,k*4.95],.17,.12,L.metalWorn,iron)
     }
    }
   })
  })
 })
}
