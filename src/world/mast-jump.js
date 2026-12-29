// Service-panel markings and the landing cross are visual only. Leave the
// existing cable opening and solid west rail intact for walkers.
import {Vector3} from 'three';
import {L} from './textures.js';
export const zone={x:-195,z:12};
export function markFlight(G,B){
 const orange=0xff6616,white=0xfff6cc;
 for(let i=0;i<7;i++){
  const z=.75+(i-3)*.28,color=i%2?white:orange;
  B.box(-7,70.98,z,.13,.15,.28,L.paint,color);
  B.box(-6.56,70.008,z,.72,.015,.27,L.paint,color)
 }
 const pt=(x,z)=>[x,G.ground(x,z)+.19,z];
 const mark=(x,z,u,v,color)=>B.beam(pt(zone.x+x,zone.z+z),pt(zone.x+u,zone.z+v),1.32,.12,L.paint,color);
 for(const sign of [-1,1])for(let i=-7;i<7;i++)mark(i,sign*i,i+1,sign*(i+1),Math.abs(i+.5)<5?orange:white);
 for(const offset of [-16,12,25])for(const sign of [-1,1])for(let i=0;i<4;i++)mark(offset+i,sign*i,offset+i+1,sign*(i+1),white)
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
   'On target · Follow the path west to the wheel':'On foot · Meet the operator under the wheel','good')
 })
}
