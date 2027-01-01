import {vehicleScreens} from '../city/vehicle-screen.js';
// Sight where it is dark. lightAt(p) returns 0 in darkness, 1 in a beam, -1 in daylight. Searchlights work without a handheld torch.
//  no light on the player: seen from about 4 m standing, 3 m crouched, 2 m crouched and still, farther by men who already hunt
//  his torch in view: noticed from 30 m at once, full alarm in about a second when it points at the man
//  the spot of light lands where a man can see it: he looks, then walks to the spot, not to the player
import {wrap,yawTo,d3} from './types.js';
export const inDark=(A,p)=>{const f=A.ctx.world.lightAt;return f?f(p)>=0:false};
// The city uses the hillside's ranges, except in the closed shelter under Vera Park, which is as dark as on its own map.
const outdoor=(A,p)=>{const w=A.ctx.world;return !!(w.MAP?.city||w.map==='sololaki')&&!w.closedDark?.(p)};
export function cap(A,e,hot){const P=A.P;if(!(P.lit>=0))return 1e9;
 // An outdoor silhouette is easier to follow than a shape underground. Keep the sniper dangerous on open ground.
 if(outdoor(A,P.pos)){
  if(P.lit>=.55)return 1e9;
  const base=P.crouched?9:P.speed>5?20:14;
  return (base+48*P.lit)*(hot?1.7:1)*(e.type==='sniper'?1.6:1);
 }
 const base=P.crouched?(P.speed<.3?2:3):P.speed>5?6:4,k=Math.min(1,P.lit/.55);return(base+34*Math.pow(k,1.4)+(k>=1?1e9:0))*(hot?1.7:1)}
export const bodyCap=(A,p)=>{const f=A.ctx.world.lightAt,l=f?f(p):-1;return l<0?24:Math.min(24,(outdoor(A,p)?9:3)+21*Math.min(1,l*1.6))};
// -> awareness per second from the torch itself; sets the stimulus for a lit spot
export function torchSight(A,e,dt){const T=A.ctx.torch,P=A.P;if(!T?.on||!P.active||e.asleep||!inDark(A,e.eye))return 0;const d=d3(e.eye,T.pos);
 if(d<30&&Math.abs(wrap(yawTo(e.eye,T.pos)-e.yaw))<1.3&&A.los(e.eye,T.pos)&&!vehicleScreens(A.ctx,e.eye,T.pos)){const to=((e.eye.x-T.pos.x)*T.dir.x+(e.eye.y-T.pos.y)*T.dir.y+(e.eye.z-T.pos.z)*T.dir.z)/(d||1);e.awareness=Math.max(e.awareness,.4);return(to>.94?1.05:.42)*A.D.detection}
 if(T.spot&&e.awareness<.75&&(e.spotT=(e.spotT||0)-dt)<=0){e.spotT=.45;const s=d3(e.eye,T.spot);if(s<18&&Math.abs(wrap(yawTo(e.eye,T.spot)-e.yaw))<1.15&&A.los(e.eye,T.spot)&&!vehicleScreens(A.ctx,e.eye,T.spot)&&e.state!=='combat'&&e.state!=='alarm'){if(e.state!=='investigate'||d3(e.stim,T.spot)>2.5)e.stim.copy(T.spot);e.awareness=Math.max(e.awareness,.62);e.calmT=0;e.heard='light';e.curious=true}}
 return 0}
