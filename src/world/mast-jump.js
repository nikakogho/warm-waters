// Only stripe the balcony. The launch heading already leads to the path by the wheel.
import {Vector3} from 'three';
import {L} from './textures.js';
export const zone={x:-195,z:12};
export function markFlight(_G,B){
 const orange=0xff6616,white=0xfff6cc;
 for(let i=0;i<7;i++){
  const z=.75+(i-3)*.28,color=i%2?white:orange;
  B.box(-7,70.98,z,.13,.15,.28,L.paint,color);
  B.box(-6.56,70.008,z,.72,.015,.27,L.paint,color)
 }
}
export function installJump(g){
 let flew=false;
 g.bus.on('reset',()=>{
  flew=false;
  const p=g.player;
  p.addInteractable({id:'balcony',kind:'flight',once:false,text:'Launch wingsuit · Space opens parachute',
   pos:new Vector3(-7,70,.75),radius:2,hold:.55,
   enabled:()=>g.story.phase==='out'&&p.flight&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&
    p.pos.z>-.4&&p.pos.z<1.12&&p.pos.x< -5.25,
   onUse(){
    flew=!!p.flight.launch(Math.atan2(p.pos.x-zone.x,p.pos.z-zone.z),{deployY:35});
    if(!flew)g.ui.toast('Stand at the striped rail with hands free','warn')
   }})
 });
 g.bus.on('pickup',e=>{
  if(e.kind==='radio'&&e.id==='relay')g.ui.toast('Striped rail · Hold E to fly or take the cable beside it')
 });
 g.bus.on('player:flight',({phase,pos})=>{
  if(!flew||phase!=='land'&&phase!=='crash')return;
  flew=false;
  if(phase==='land')g.ui.toast(Math.hypot(pos.x-zone.x,pos.z-zone.z)<16?
   'Follow the path west to the wheel':'On foot · Meet the operator under the wheel','good')
 })
}
