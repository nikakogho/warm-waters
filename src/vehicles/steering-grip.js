// Work in the fixed column frame. The wheel mesh spins underneath at
// full lock, while each forearm follows its own side of the rim.
import {Vector3,Matrix4} from 'three';

export function steeringGrip(){
 const column=new Matrix4(),body=new Matrix4(),finger=new Vector3(),thumb=new Vector3();
 const wrist=new Vector3(),elbow=new Vector3(),reach=new Vector3(),upper=new Vector3();
 const pole=[new Vector3(),new Vector3()],socket=[new Vector3(),new Vector3()];
 function restore(arm,i){
  if(arm.visible){arm.pole.copy(pole[i]);arm.shoulder.copy(socket[i])}
 }
 return function steer(A,view,inverse,eye,out){
  column.multiplyMatrices(inverse,view.column.matrixWorld);
  body.multiplyMatrices(inverse,view.root.matrixWorld);
  const turn=view.rim.rotation.z,shallow=view.column.rotation.x>-.5;
  // The carrier's hatch has its wheel close to the chest.
  const close=Math.abs(eye[2]-view.column.position.z)<.26;
  for(let i=0;i<2;i++){
   const s=i?1:-1,arm=i?A.right:A.left;
   if(i&&out){arm.visible=false;continue}
   const stroke=s*turn,travel=stroke>0?.73:.69;
   const t=.31+travel*Math.tanh(stroke*(shallow?.75:1)/travel),x=s*Math.cos(t),y=Math.sin(t);
   const g=arm.pos.set(.185*x,.185*y,.001).applyMatrix4(column);
   if(out&&(g.z>-.16||g.length()>.95)){arm.visible=false;continue}
   arm.visible=true;
   thumb.set(-s*y,s*x,0).transformDirection(column);
   const lift=close?.02+.45*y:shallow?.43+.40*y:-.18+.12*y;
   finger.set(-s*(close?.30:shallow?.32:.18),lift-.15,-1).transformDirection(body);
   arm.orient(finger,thumb);
   arm.radius=shallow?.017:.012;arm.fingers('grip');
   // The radius of the rim falls away from the fingertips on both sides.
   arm.curls.pinky[0]=shallow||close?1:.92;
   arm.curls.ring[0]=1.17;
   arm.curls.middle[0]=shallow?.89:close?.97:1.1;
   arm.curls.index[0]=shallow?.575-.17*y:close?.55-.14*y:.92-.07*y;

   if(shallow){arm.curls.index[1]=.61+.4*y;arm.curls.index[2]=.41+.18*y}
   // Place the elbow a forearm's length behind the wrist, then fit the
   // upper arm toward its socket. All dimensions match actors/arms.js.
   wrist.set(-s*(.018+arm.radius),-.002,-.078).applyQuaternion(arm.quat).negate().add(g);
   reach.set(-s*(close?.40:shallow?.44:.21),lift,-1).transformDirection(body);
   elbow.copy(wrist).addScaledVector(reach,-.262);
   upper.set(eye[0]+.202*s,eye[1]-.215,eye[2]+.055).applyMatrix4(body).sub(elbow).normalize();
   socket[i].copy(arm.shoulder);pole[i].copy(arm.pole);
   arm.shoulder.copy(elbow).addScaledVector(upper,.29);
   arm.pole.subVectors(elbow,arm.shoulder);
  }
  A.update();
  restore(A.left,0);restore(A.right,1)
 }
}
