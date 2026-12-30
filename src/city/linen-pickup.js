import {Vector3} from 'three';

// The central gap between the two piles on the brass sill of Bath No. 5.
// The same mesh starts at rest on the sill and leaves on the walker's hand.
export function linenPickup(g,pack){
 const y=(g.world.heightAt||g.world.groundAt)(18.31,-47.52);
 const strap=new Vector3(18.29,y+.986+.435,-47.10);
 const target=new Vector3(),hand=new Vector3();
 let parcel;
 const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t)};
 function show(){
  if(!g.scene)return;
  parcel??=pack.laundry();
  parcel.position.copy(strap);parcel.rotation.set(0,Math.PI,0);parcel.visible=true;
  g.scene.add(parcel)
 }
 function stop(a){
  if(a?.rig)a.rig.linenReach=null
 }
 function hide(a){
  stop(a);parcel?.removeFromParent()
 }
 function reach(a,wait,seed){
  const r=a.rig;
  if(!r||!parcel||wait>3.4)return;
  if(wait<=.5)return stop(a);
  const scale=a.scale||1;
  target.copy(strap).sub(a.root.position).applyAxisAngle(up,-a.root.rotation.y).divideScalar(scale);
  target.x+=.003;target.y+=.071;target.z+=.006;
  const wrist=r.linenReach??=new Vector3();
  hand.set(-.31,.94,-.052);
  if(wait>2.2){
   wrist.copy(hand).lerp(target,smooth((3.4-wait)/.68));
   return
  }
  if(!r.shopping)pack(a,seed,true,parcel);
  // Lift clear of the lip, pull the bag in, then let its weight settle.
  const lift=smooth((2.2-wait)/.44),pull=smooth((1.95-wait)/.6);
  wrist.copy(target);
  wrist.y+=lift*.10;
  wrist.z+=(hand.z-target.z)*pull;
  wrist.x+=(hand.x-target.x)*pull;
  wrist.lerp(hand,smooth((1.87-wait)/1.15));
 }
 return {show,hide,stop,reach}
}
const up=new Vector3(0,1,0);
