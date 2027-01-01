import {Vector3} from 'three';
import {vehicleScreens} from './vehicle-screen.js';

// The binocular overlay uses a centred 1600 x 900 viewBox. Keep the
// marks inside the glass, including where the two circles meet.
export function inGlass(x,y,aspect){
 const width=Math.max(1600,900*aspect),height=width/aspect;
 return (Math.abs(x)*width*.5-245)**2+(y*height*.5)**2<=335**2
}

// A sleeve on the far side of a turning torso cannot prove a handoff.
function torso(a,b,feet){
 if(!feet)return false;
 const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;
 let lo=0,hi=1;
 if(Math.abs(y)<1e-6){
  if(b.y<feet.y+.84||b.y>feet.y+1.49)return false
 }else{
  const u=(feet.y+.84-b.y)/y,v=(feet.y+1.49-b.y)/y;
  lo=Math.max(0,Math.min(u,v));hi=Math.min(1,Math.max(u,v));
  if(lo>hi)return false
 }
 const t=Math.min(hi,Math.max(lo,((feet.x-b.x)*x+(feet.z-b.z)*z)/(x*x+z*z||1)));
 return (b.x+x*t-feet.x)**2+(b.z+z*t-feet.z)**2<.175**2
}

export function frameSight(g,cars,inspector){
 const eye=new Vector3(),dir=new Vector3(),screen=new Vector3();
 return function sample(){
  const camera=g.camera;
  camera.getWorldPosition(eye);
  function test(id,pos){
   const mark={id,x:0,y:0,visible:false,reason:''};
   function miss(reason){mark.reason=reason;return mark}
   if(!pos||!Number.isFinite(pos.x+pos.y+pos.z))return miss('absent');
   screen.copy(pos).applyMatrix4(camera.matrixWorldInverse);
   if(screen.z>=-camera.near)return miss('behind');
   const depth=-screen.z;
   screen.applyMatrix4(camera.projectionMatrix);
   mark.x=screen.x;mark.y=screen.y;
   if(!inGlass(mark.x,mark.y,camera.aspect))return miss('edge');
   const d=dir.subVectors(pos,eye).length();
   // At least four reference pixels across an eight-centimetre cuff.
   if(d>75||.08*450*camera.projectionMatrix.elements[5]/depth<4)return miss('distance');
   dir.divideScalar(d);
   if(id==='tail'&&cars.outward&&dir.dot(cars.outward)>-.12)return miss('turn');
   if(torso(eye,pos,inspector.enemy?.pos))return miss('turn');
   if(!g.physics.lineOfSight(eye,pos)||g.city?.steam?.blocks?.(eye,pos)||vehicleScreens(g,eye,pos))return miss('blocked');
   // Query vehicles directly. The weapon-facing physics wrapper
   // records hit effects and must stay out of a photo.
   const hit=g.vehicles?.raycast?.(eye,dir,d-.04);
   if(hit&&hit.pane==null&&!(id==='tail'&&hit.car&&hit.car===cars.truck))return miss('blocked');
   mark.visible=true;return mark
  }
  const marks=[test('cuff',inspector.cuff),test('bolt',inspector.bolt),test('tail',cars.tail)];
  const reason=marks.find(m=>!m.visible)?.reason||'';
  return {ok:!reason,reason,marks}
 }
}
