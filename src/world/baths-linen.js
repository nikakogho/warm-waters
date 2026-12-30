// Bath No. 5's linen hatch, on the promenade side of the existing
// arcade. Use the recessed window as the back of the counter. Nothing
// below head height projects beyond a player's clearance from the wall.
import {L,SIGN} from './textures.js';
import {face,sign} from './arch.js';
import {shade} from './batch.js';

export function linenHatch(G,B,a,b){
 const f=face(a,b),pitch=f.len/Math.floor(f.len/3.1),u=pitch*4.5;
 const [x,z]=f.at(u),y=G.heightAt(...f.at(u,.5));
 if(!Number.isFinite(y)||Math.abs(x-18.3)>.12||Math.abs(z+47)>.12)return;
 apron(G,B);
 if(G.scan)windowBox(G,B,f,u-pitch,pitch);
 B.at(x,y,z,f.ry,()=>{
  const oak=0x805438,blue=0x49777a,cream=0xffebcb,wine=0xb1533b;
  const wood=(x,y,z,w,h,d,c=oak)=>B.box(x,y,z,w,h,d,L.woodTrim,c);
  // Inset panelling and brass-edged sill.
  wood(0,.36,-.139,1.68,.55,.14);
  for(let i=-2;i<=2;i++)wood(i*.323,.4,-.046,.29,.46,.058,0x537370);
  wood(0,.903,.035,2,.083,.47,0xb67a4c);
  B.box(0,.961,.269,1.94,.019,.01,L.metal,0xe5b772);
  for(const side of [-1,1]){
   wood(side*.807,.98,-.034,.071,1.6,.29);
   B.beam([side*.74,.51,-.025],[side*.74,.91,.209],.064,.074,L.woodTrim,oak);
   // Thin blacksmith's brackets for the canopy, above the walking line.
   B.beam([side*1.15,2.02,0],[side*1.15,2.37,.79],.037,.037,L.metal,0x443d36)
  }
  // Woven folded towels, alternating band colours at the folded edge.
  for(let i=0;i<5;i++){
   const w=.453-.014*(i%3),t=.986+i*.082;
   B.box(.49+.012*Math.sin(i*4),t,.011,w,.081,.311,L.cloth,i%3===0?blue:cream);
   B.box(.49,t+.032,.168,w-.036,.021,.006,L.cloth,i%3===0?cream:wine)
  }
  // End-on rolled linens, the spiral suggested with a concentric fold.
  function roll(x,y,c){
   const p=(i,r,z)=>[x+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5),z];
   for(let i=0;i<10;i++){
    B.quad(p(i,.105,-.164),p(i+1,.105,-.164),p(i+1,.105,.173),p(i,.105,.173),L.cloth,c);
    B.quad(p(i,.105,.173),p(i+1,.105,.173),p(i+1,.05,.177),p(i,.05,.177),L.cloth,c);
    B.quad(p(i,.05,.177),p(i+1,.05,.177),p(i,0,.168),p(i,0,.168),L.cloth,shade(c,.58))
   }
  }
  roll(-.56,1.087,cream);roll(-.345,1.087,blue);roll(-.454,1.27,cream);
  // Bowed canvas, stitched hem, scalloped valance. Two-sided without
  // another material or a shadow-casting runtime object.
  wood(0,2.618,0,2.56,.094,.15);wood(0,2.283,.895,2.56,.06,.055);
  for(let i=0;i<13;i++){
   const x=-1.3+i*.2,X=x+.2,c=i%2?cream:blue;
   const cloth=(a,b,d,e)=>{
    B.quad(a,b,d,e,L.cloth,c);
    B.quad(e,d,b,a,L.cloth,shade(c,.71))
   };
   cloth([x,2.45,.47],[X,2.45,.47],[X,2.683,.04],[x,2.683,.04]);
   cloth([x,2.342,.94],[X,2.342,.94],[X,2.45,.47],[x,2.45,.47]);
   cloth([x,2.19,.948],[X,2.19,.948],[X,2.342,.94],[x,2.342,.94]);
   cloth([x+.05,2.15,.954],[X-.05,2.15,.954],[X,2.19,.948],[x,2.19,.948])
  }
 });
 sign(B,f.F,u+pitch/2,y+1.41,.99,.99,SIGN.no5,.094)
}

// Next bay along. Mount the cage flush to the solid pier. Extend the
// 22 cm window reveal with a supported stone sill for the planter.
function windowBox(G,B,f,u,pitch){
 const sill=G.heightAt(...f.at(u,.5))+.35;
 const pier=u+pitch/2;
 const shelf=u+.13,range=44;
 G.scan.put('industrial_wall_lamp',...f.F(pier,G.heightAt(...f.at(pier,.5))+2.02,-.003),f.ry,1.12,{range,shadow:false});
 const base=sill+.055;
 G.scan.put('planter_box_02',...f.F(shelf,base,.034),f.ry,.93,{range});
 B.at(...f.F(shelf,sill,0),f.ry,()=>{
  B.box(0,-.005,.029,1.36,.06,.48,L.ashlar,0xd1baa0);
  for(const side of [-1,1])B.beam([side*.43,-.22,-.01],[side*.43,-.016,.214],.043,.045,L.metal,0x473c33);
  B.box(0,.403,.034,1.035,.04,.339,L.dirt,0x5a4631)
 });
 for(const [du,depth,turn,size] of [[-.33,.05,.46,1.24],[0,.018,1.25,1.44],[.32,.075,2.8,1.27]])
  G.scan.put('grass_medium_02',...f.F(shelf+du,base+.36,depth),turn,size,{piece:'02_c',range:38,shadow:false})
}

// Carry the worn promenade paving out to the hatch, returning under
// the waiting bench. Step around the planted pocket at (17.46,-49.4).
// Use the terrain's metre cells, diagonal and world UVs so the same
// courses of stones continue across the seam. Keep footstep data intact.
function apron(G,B){
 const point=(x,z)=>[x,G.heightAt(x,z)+.009,z];
 for(let z=-52;z< -46;z++){
  const edge=z< -50?19:z< -49?18:17;
  for(let x=edge;x<21;x++){
   const p=[point(x,z),point(x,z+1),point(x+1,z+1),point(x+1,z)];
   const uv=p.flatMap(([x,,z])=>[x/3,z/3]);
   const ao=p.map(([x,,z])=>{
    const bench=Math.max(0,1-Math.hypot(x-20.6,z+51)/1.45);
    const wall=Math.max(0,Math.min(1,z+48));
    const soil=Math.max(0,1-Math.hypot(x-17.46,z+49.4)/1.8);
    return 1-.39*bench-.31*wall-.28*soil
   });
   B.quad(...p,L.pavers,0xfbf5e9,{uv,ao,age:.68})
  }
 }
}
