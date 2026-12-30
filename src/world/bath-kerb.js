// Only the low, stepable kerb around the zipline roof on Botanikuri.
// Keep the corner distinct from full-height parapets, with worn courses
// on the drop side and timber wear boards at the existing stair landing.
import {L} from './textures.js';
import {face} from './arch.js';
import {hash} from './geo.js';

export function bathKerb(B,P,i,y,landing){
 const west=face(P[i],P[(i+1)%P.length]),north=face(P[(i+P.length-1)%P.length],P[i]);
 const u=(landing[0]-P[i][0])*west.tx+(landing[1]-P[i][1])*west.tz;
 function row(f,a,b){
  const n=Math.round((b-a)/.61);
  for(let j=0;j<n;j++){
   const x=a+(b-a)*j/n+.006,z=a+(b-a)*(j+1)/n-.006;
   const p=(s,d)=>f.F(s,y+.364,-d),t=hash(j,n);
   const edge=[p(x,.011),p(z,.011),p(z,.272),p(x,.272)];
   B.quad(...edge,L.concrete,t<.28?0xb5a99a:0xcac0af,
    {uv:[t,.11,t+.42,.11,t+.42,.32,t,.32],ao:[.97,.92,.76,.72]});
   // A broken remnant of oxide paint near the exposed corner.
   if(f===west?a>.4||j!==1:j!==n-2)continue;
   for(const k of [0,1]){
    const s=x+.035+.226*k,F=(u,d)=>f.F(u,y+.367,-d);
    B.quad(F(s,.025),F(s+.104,.026),F(s+.238,.253),F(s+.138,.252),
      L.concrete,0xb36f49,{uv:[.01,.14,.15,.14,.15,.36,.01,.36],ao:[.78,.93,.93,.68]})
   }
  }
 }
 row(north,.35,north.len-.35);
 row(west,.35,u-.65);row(west,u+.65,west.len-.35);
 // Match the boards to the landing. The old toe marks inside the kerb
 // follow the same width as the step, not the whole run of the wall.
 const at=(s,h,d)=>west.F(u+s,y+h,d);
 for(let j=0;j<5;j++){
  const a=-.64+j*.256,b=a+.247,t=hash(j,32);
  const wood=j===0||j===4?0x99744b:0xd5b18b;
  B.quad(at(a,.365,-.002),at(b,.365,-.002),at(b,.365,-.277),at(a,.365,-.277),
   L.planks,wood,{uv:[.001,t,.124,t,.124,t+.11,.001,t+.11]});
  B.quad(at(b,.012,-.284),at(a,.012,-.284),at(a,.36,-.284),at(b,.36,-.284),
   L.planks,wood,{uv:[.001,t,.124,t,.124,t+.14,.001,t+.14],ao:[.45,.45,.92,.92]})
 }
 for(const s of [-.5,.5]){
  B.quad(at(s-.028,.369,0),at(s+.028,.369,0),at(s+.028,.369,-.28),at(s-.028,.369,-.28),L.metalWorn,0x695447)
 }
}

// The first treads of this open timber flight have been worn pale by boots.
// Match arch.flight's count, overhang and timber thickness exactly.
export function stairWear(B,p,q){
 const dx=q[0]-p[0],dz=q[2]-p[2],h=q[1]-p[1];
 const n=Math.max(1,Math.round(h/.185)),run=Math.hypot(dx,dz)/n;
 B.at(...p,Math.atan2(-dz,dx),B=>{
  for(let j=0;j<Math.min(n,6);j++){
   const a=j*run-.02,y=(j+1)*h/n,t=hash(j,63);
   const s=.52-.038*j+t*.05,depth=.064+t*.08;
   const col=j<2?0xe8c598:j<4?0xcda779:0xab895f;
   const opts={uv:[.01,t,.143,t,.143,t+.49,.01,t+.49],ao:[.98,.59,.62,.96]};
   B.quad([a,y+.004,s],[a+depth,y+.004,s-.095],[a+depth*.92,y+.004,-s+.046],[a,y+.004,-s],
    L.planks,col,opts);
   B.quad([a-.003,y-.052,-s+.05],[a-.003,y-.054,s-.039],[a-.003,y,s],[a-.003,y,-s],
    L.planks,col,{uv:[t,.01,t,.49,t+.05,.49,t+.05,.01]})
  }
 })
}
