import {L} from '../world/textures.js';

// The rear passage stays open along z=-5.35. Between these two blast
// screens a crouching player can reach the document locker undetected.
export function barracks(B,t,solid){
 const olive=0x40513d,iron=0x293434,ochre=0xd09a3a,canvas=0x8d8464;
 const y=(x,z)=>t.at(x,z).y;
 const box=(x,Y,z,w,h,d,c,l=L.metalWorn)=>B.box(x,Y,z,w,h,d,l,c,{skip:'b',ao:.71});
 for(const x of [-11.38,-5.15]){
  solid(x,-4.22,.42,1.56,1.41,L.burlap,canvas,'sand');
  const base=y(x,-4.22);
  B.with(1,()=>{
   for(const h of [.12,.84,1.48])box(x,base+h,-4.22,.45,.065,1.44,olive);
   for(const z of [-4.89,-4.21,-3.55])box(x,base-.08,z,.461,1.676,.066,iron)
  })
 }
 solid(-7,-3.68,1.04,1.31,.34,L.metalWorn,olive,'metal');
 const h=y(-7,-3.68);
 box(-7,h+.15,-3.853,.97,1.11,.022,iron);
 box(-7,h+.19,-3.87,.892,1.03,.027,olive,L.paint);
 box(-7,h+1.31,-3.707,1.09,.056,.4,ochre);
 const paper=0xe7dcbe,red=0x9c3727,zinc=0x98a194;
 const face=(x,Y,z,w,d,c)=>B.quad([x+w/2,Y,z],[x-w/2,Y,z],[x-w/2,Y+d,z],[x+w/2,Y+d,z],L.paint,c);
 const rod=(a,b,r,c)=>B.beam(a,b,r,r,L.metal,c);
 B.with(1,()=>{
  // A brass combination wheel, hinge pins, and a clipped consignment
  // slip. Keep the objective point just clear of the front at -3.92.
  for(const a of [.3,.98])box(-7.46,h+a,-3.88,.058,.15,.064,zinc);
  const dial=(i,r,z)=>[-6.79+Math.cos(i*Math.PI/6)*r,h+.8+Math.sin(i*Math.PI/6)*r,z];
  for(let i=0;i<12;i++){
   B.quad(dial(i,.134,-3.89),dial(i,.094,-3.9),dial(i+1,.094,-3.9),dial(i+1,.134,-3.89),L.metal,ochre);
   B.tri(dial(i,.094,-3.9),dial(0,0,-3.9),dial(i+1,.094,-3.9),L.paint,iron);
   if(i%4===0)rod(dial(0,0,-3.906),dial(i,.1,-3.906),.019,zinc)
  }
  box(-7.221,h+.704,-3.891,.042,.255,.036,ochre);
  face(-6.993,h+1.084,-3.889,.375,.084,ochre);
  box(-7.268,h+1.366,-3.704,.379,.042,.255,paper,L.paint);
  box(-7.269,h+1.408,-3.698,.394,.015,.265,0xa87446,L.cloth);
  box(-7.316,h+1.422,-3.698,.034,.008,.267,red,L.cloth);
  face(-7.01,h+.272,-3.886,.295,.337,paper);
  for(let i=0;i<6;i++)face(-7.01,h+.308+i*.044,-3.89,i===5?.135:.226,.012,i===5?red:iron)
 });

 // Weatherproof gables. The two stencilled bay numbers read from the
 // assembly ground and the front gate, even with the rosters out of LOD.
 for(const x of [-7,6]){
  const base=y(x,-2);
  for(const s of [-1,1]){
   const z=s>0?-.283:-3.63;
   B.tri([x-2.82*s,base+2.5,z],[x+2.82*s,base+2.5,z],[x,base+3.66,z],L.corrugated,olive);
   box(x,base+2.47,z,5.73,.12,.141,iron);
   box(x+s*2.339,y(x+s*2.4,-2.2)-.1,-.924,.169,2.62,.136,olive);
   rod([x+s*2.304,base+1.94,-.93],[x+s*1.69,base+2.51,-.33],.076,iron)
  }
  B.with(1,()=>{
   const bar=(u,v,w,d,c)=>B.quad([x+u,base+v,-.2],[x+u+w,base+v,-.2],
    [x+u+w,base+v+d,-.2],[x+u,base+v+d,-.2],L.paint,c);
   box(x,base+2.62,-.255,1.31,.662,.104,iron);
   for(const v of [2.718,3.108])bar(-.34,v,.29,.066,paper);
   for(const u of [-.34,-.115])bar(u,2.785,.065,.325,paper);
   bar(.225,2.925,.069,.249,paper);
   if(x<0)bar(.225,2.718,.069,.213,paper);
   else{
    for(const v of [2.718,2.919,3.108])bar(.026,v,.265,.066,paper);
    bar(.026,2.78,.066,.145,paper)
   }
   for(const s of [-1,1])bar(.55*s-.034,2.662,.068,.555,ochre);
   box(x,base+2.284,-.84,1.23,.132,.22,iron);
   box(x,base+2.287,-.72,1.076,.078,.042,0xffe6ae,L.paint)
  })
 }

 // Corner lighting gantries are fixed to existing perimeter posts. No
 // new point lights, draw calls or unwalkable patches around their feet.
 for(const x of [-18.5,18.5]){
  const base=y(x,-7);
  for(const s of [-1,1])box(x+s*.29,base+2.28,-7,.092,4.74,.098,olive);
  for(let i=0;i<5;i++){
   const a=i%2?.29:-.29;
   rod([x+a,base+2.29+i*.9,-7],[x-a,base+3.19+i*.9,-7],.051,zinc)
  }
  box(x,base+6.75,-7,1.9,.14,.352,iron);
  for(const a of [-.62,0,.62]){
   box(x+a,base+6.88,-7,.555,.432,.321,olive);
   box(x+a,base+6.93,-6.833,.445,.324,.036,0xffedc3,L.paint)
  }
 }
}
