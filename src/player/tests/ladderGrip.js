import {Vector3} from 'three';

// Start on each ladder rather than navigating the map. Exercise the actual player,
// camera and arm solve. Check in world space, with a new gaze every tick.
export function run(g){
 const {player:P,input}=g,{move,hands}=P._,out=[],draw=g.render,god=P.godMode;
 const grip=new Vector3(),error=(hand,ladder)=>{
  const {first,step,end}=ladder.rungs;
  hand.palm(grip).sub(first);
  const normal=ladder.normal;
  return Math.max(Math.abs(grip.dot(normal)),Math.abs(grip.y-step*Math.round(grip.y/step)),
   Math.abs(Math.abs(grip.x*normal.z-grip.z*normal.x)-.145),
   -grip.y,grip.y+first.y-end);
 };
 try{
  g.render=()=>{};P.godMode=true;
  for(const [i,k] of (g.world.markers.climbs||[]).entries()){
   if(!k.rungs){out.push('FAIL missing rung geometry '+i);continue}
   input.clear();P.teleport(k.bottom.clone());move.startClimb({k,end:'bottom'});
   let max=0,frames=0,left=0,right=0;
   for(let n=0;n<900&&P.mode==='climb';n++){
    P.yaw=P.faceYaw+1.87*Math.sin(n*.23);P.pitch=1.5*Math.cos(n*.19);
    input.set('forward',n>20&&!(n>=40&&n<50));input.set('back',n>=40&&n<50);
    g.step(.5/60,1/60);if(P.mode!=='climb')break;
    hands.arms.group.updateWorldMatrix(true,false);
    const l=error(hands.arms.left,k),r=error(hands.arms.right,k);
    max=Math.max(max,Math.min(l,r));if(l<.001)left++;if(r<.001)right++;frames++;
   }
   out.push((max<.001&&left&&right&&P.mode==='walk'?'ok ':'FAIL ')+
    'climb '+i+' contact over '+frames+' ticks, worst drift '+(max*1000).toFixed(3)+' mm');
  }
  if(!out.length)out.push('FAIL no ladders on this map');
 }finally{input.clear();P.godMode=god;g.render=draw}
 return out;
}
