// Compressed Rustaveli. Local +Z faces the avenue. All meshes share the town's atlas.
import {L} from '../world/textures.js';
import {archBay} from '../world/arch.js';

const cream=0xffe7ba, gold=0xffc045, slate=0x4c585a, dark=0x6b493a;
function liberty(B,C,y){
 const x=-300,z=-286;
 C.cyl('stone',x,y,z,4.85,.46,28);
 C.cyl('stone',x,y+.46,z,2.15,3.45,16);
 C.cyl('stone',x,y+3.91,z,1.18,24,12,.88);
 B.at(x,y,z,.32,()=>{
  B.lathe(0,0,0,[[4.9,0],[4.9,.15],[4.55,.15],[4.55,.32],[4.2,.32],[4.2,.47],[0,.47]],32,L.ashlar,cream,{smooth:false});
  B.lathe(0,.47,0,[[2.5,0],[2.5,.24],[2,.55],[2,2.76],[2.32,3],[2.32,3.24],[1.34,3.55],[1.23,3.83],[.84,25.1],[1.41,25.84],[1.41,26.12],[0,26.12]],24,L.ashlar,0xf3e5d5);
  for(const [h,r] of [[1.1,2.06],[3.16,2.1],[4.28,1.28],[25.38,.92],[26.4,1.5]]) B.cyl(0,h,0,r,.13,24,L.metal,gold);
  for(let i=0;i<8;i++)B.at(0,0,0,i*Math.PI/4,()=>{
   B.box(0,1.43,2,.9,1.49,.04,L.metal,0x845d30);
   for(let k=0;k<5;k++)B.box(0,1.78+k*.13,2.028,.54-.06*(k%3),.03,.02,L.metal,gold);
  });
  // Gilded equestrian group: horse rising above a coiled dragon, rider and spear.
  B.at(0,26.57,0,0,()=>{
   const cast=(a,b,w,h=w)=>B.beam(a,b,w,h,L.metal,gold,{caps:true,em:.14});
   const bead=(u,v,w,r)=>B.lathe(u,v,w,[[0,-r],[.82*r,-.62*r],[r,0],[.82*r,.62*r],[0,r]],10,L.metal,gold,{em:.14});
   bead(0,.38,0,.68);cast([-.95,.16,.3],[1.5,.38,.2],.45);bead(1.55,.44,.2,.4);
   for(const s of [-1,1]){
    const a=.26*s;
    cast([-1,.45,a],[-1.24,1.25,a],.18);cast([-1.24,1.25,a],[-.63,1.94,a],.32);
    cast([.57,2.22,a],[1.37,2.07+a,a],.24);cast([1.37,2.07+a,a],[1.27,1.49+a,a],.15);
    cast([0,2.65,0],[.18,1.92,a*2.2],.24);
    cast([.18,1.92,a*2.2],[-.18,1.39,a*2.25],.15);
   }
   cast([-.91,1.96,0],[.8,2.34,0],.82,.92);bead(-.83,1.96,0,.52);bead(.73,2.31,0,.49);
   cast([.69,2.3,0],[1.02,3.37,0],.5,.57);cast([.85,3.38,0],[1.63,3.04,0],.37,.37);
   cast([-1,2.1,0],[-1.72,1.63,0],.23);cast([-1.72,1.63,0],[-2.07,.97,0],.17);
   cast([0,2.47,0],[.09,3.64,0],.55);bead(.13,3.93,0,.29);
   cast([0,3.5,0],[-.57,4.09,.48],.2);cast([.08,3.48,0],[.78,3,-.23],.18);
   cast([-.57,4.09,.48],[1.58,.46,.48],.085);cast([-.57,4.09,.48],[-1.09,4.97,.48],.085);
   B.tri([0,3.66,0],[-1.9,3.34,.07],[-.68,2.5,0],L.metal,gold);
   B.tri([0,3.66,0],[-.68,2.5,0],[-1.9,3.34,.07],L.metal,gold);
  });
 });
}

export function buildBoulevard(G,B,C,mats,scene,ground){
 liberty(B,C,ground(-300,-286));
 function block(x,z,w,depth,h,n,col,style='town'){
  const side=x<-300?1:-1,y=ground(x,z),opera=style==='opera',parl=style==='parliament',pitch=w/n;
  C.box('stone',x-side*(depth-1)/2,y-.2,z,depth+1,h+.2,w);
  B.at(x,y,z,side*Math.PI/2,()=>{
   B.box(0,-.25,-depth/2,w,h+.25,depth,L.ashlar,col,{top:L.tin,topColor:slate});
   const trim=opera?dark:cream;
   const band=(v,d=.42,t=.28)=>B.box(0,v,-depth/2,w+d,t,depth+d*2,L.ashlar,trim);
   band(h-.25,.74,.48);band(.05);band(h-1,.37,.16);
   // Back streets face the hill. Break up the 30–72 m service walls with
   // normal-sized window bays, utility doors and cornices on all three faces.
   for(const turn of [1,2,3]){
    const width=turn===2?w:depth,reach=turn===2?depth:w;
    const bays=Math.round(width/3.45),floors=Math.floor((h-.7)/3.3);
    B.at(0,0,-depth/2,turn*Math.PI/2,()=>{
     const f=reach/2;
     for(let j=0;j<floors;j++){
      const level=j*3.3;
      for(let i=0;i<bays;i++){
       const x=((i+.5)/bays-.5)*width,door=j===0&&i===Math.floor(bays/2);
       B.box(x,level+(door?.08:.92),f+.035,door?1.5:1.28,door?2.4:1.72,.12,door?L.door:L.window,door?0x83694a:0x62717a,{uvw:true});
       B.with(1,()=>{
        B.box(x,level+(door?2.52:.8),f+.08,1.74,.12,.32,L.ashlar,trim);
        if(!door)B.box(x,level+.92,f+.12,.062,1.73,.09,L.metal,0x51493e);
       })
      }
      if(j)B.box(0,level,f+.026,width,.15,.24,L.plaster,trim);
     }
     for(const s of [-1,1])B.box(s*(width/2-.32),0,f+.025,.48,h,.25,L.ashlar,trim);
    })
   }
   const floor=parl?h-2:opera?7.7:5.45;
   band(floor,.58);
   for(let i=0;i<n;i++){
    const a=i*pitch-w/2,b=a+pitch,p=(a+b)/2;
    archBay(B,(u,v,d)=>[u,v,1+d],a,b,0,floor,{w:pitch*.71,spring:floor-pitch*(opera?.72:.52)-.25,k:opera?1.62:1,d:.91,lay:L.ashlar,col,trim:L.ashlar,trimCol:trim,back:i===n>>1?L.door:L.window,backCol:0xa28e78,tw:opera?.25:.14});
    for(let j=0;j<(parl?0:opera?1:Math.round((h-floor-1)/3.8));j++){
     const v=floor+.72+j*3.8;
     if(opera){
      for(const s of [-1,1])archBay(B,(u,y,d)=>[u,y,d+.6],p+(s-1)*pitch/4,p+(s+1)*pitch/4,v,v+5.6,{w:pitch*.35,spring:v+2.9,k:1.67,d:.5,col,lay:L.ashlar,trim:L.ashlar,trimCol:dark});
     }else{
      B.box(p,v,.04,1.73,2.45,.1,L.window,0xabb8b8,{uvw:true});
      B.with(1,()=>{
       B.box(p,v-.14,.16,2.18,.15,.42,L.ashlar,cream);
       B.box(p,v+2.48,.16,2.11,.21,.35,L.ashlar,cream);
       for(const s of [-1,1])B.box(p+s*.91,v,.12,.16,2.48,.22,L.ashlar,cream);
      });
     }
    }
    if(parl){
     B.box(p,0,.18,.16,10,.19,L.metal,cream);
     for(const v of [2.9,5.8,8.7])B.box(p,v,.21,pitch*.72,.16,.2,L.metal,cream);
    }
   }
   if(opera){
    for(const s of [-1,1]){
     const u=s*(w/2-2.15);
     B.box(u,0,-1.66,4.3,h+2.3,5.6,L.ashlar,col);
     for(let j=0;j<18;j++)B.box(u,.48+j*.95,-1.66,4.37,.28,5.71,L.ashlar,dark);
     B.lathe(u,h+2.28,-1.66,[[2.32,0],[2.12,.44],[1.96,1.45],[1.35,2.3],[.19,3.12],[0,4.2]],16,L.tin,slate);
     B.box(u,4,1.24,1.5,5.4,.18,L.window,0x9c8369,{uvw:true});
    }
    for(let i=0;i<32;i++)B.box((i+.5)*w/32-w/2,h+.21,.17,.62,.63,.73,L.ashlar,col);
   }
   if(style==='clock'){
    B.box(0,h,-4.7,7.6,6.7,7.6,L.ashlar,col);
    B.lathe(0,h+6.7,-4.7,[[5.8,0],[2.08,4.9],[1.2,5.12],[0,8.7]],4,L.tin,slate,{a0:Math.PI/4,a1:Math.PI*2.25,smooth:false});
    for(let i=0;i<4;i++)B.at(0,h+3.33,-4.7,Math.PI*.5*i,()=>{
     const v=a=>[2.01*Math.cos(a),2.01*Math.sin(a),3.82];
     for(let j=0;j<24;j++)B.tri([0,0,3.82],v(j*Math.PI/12),v((j+1)*Math.PI/12),L.paint,0xfff4d6);
     B.beam([0,0,3.88],[1.2,1.1,3.88],.12,.12,L.metal,dark);
     B.beam([0,0,3.88],[-.89,.49,3.88],.13,.13,L.metal,dark);
    });
   }
  });
 }
 block(-326,-258,35,22,14,9,0xe1a680,'clock');
 block(-274,-258,35,25,18,9,0xf0d2ba);
 block(-326,-330,53,29,18,13,0xcfaa87);
 block(-274,-330,53,21,14,13,0xf1daa6);
 block(-319,-415,72,31,16,13,0xd8b692,'parliament');
 block(-282,-399,39,28,15,9,0xe4b757,'opera');
 block(-282,-437,31,26,18,7,0xe8c4a5);
}
