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
// The rehearsal and the continuous campaign share the same deck, heading
// and departure checks. Only the latter has a translated base and ridge.
export function installJump(g,city){
 const origin=city?.origin||new Vector3(),pos=origin.clone().add(new Vector3(-7,70,.75));
 const x=origin.x+zone.x,z=origin.z+zone.z;
 const line={deployY:origin.y+35,bound:city?.bound,enabled(){
  const p=g.player;
  return (city?city.enabled():g.story.phase==='out')&&!!p.flight&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&
   Math.abs(p.pos.y-pos.y)<.5&&p.pos.z>origin.z-.4&&p.pos.z<origin.z+1.12&&
   p.pos.x>=origin.x-7.1&&p.pos.x<origin.x-5.25
 }};
 if(city)g.player.flight.mastRoute=line;
 let flew=false;
 g.bus.on('reset',()=>{
  flew=false;
  const p=g.player;
  p.addInteractable({id:'balcony',kind:'flight',once:false,text:'Launch wingsuit · Space opens parachute',
   pos,radius:2,hold:.55,enabled:line.enabled,
   onUse(){
    if(!line.enabled())return;
    flew=!!p.flight.launch(Math.atan2(p.pos.x-x,p.pos.z-z),line);
    if(!flew)g.ui.toast('Stand at the striped rail with hands free','warn')
   }})
 });
 g.bus.on('pickup',e=>{
  if(e.kind==='radio'&&e.id==='relay')g.ui.toast('Striped rail · Hold E to fly or take the cable beside it')
 });
 g.bus.on('player:flight',({phase,pos})=>{
  if(!flew||phase!=='land'&&phase!=='crash')return;
  flew=false;
  if(phase==='land')g.ui.toast(Math.hypot(pos.x-x,pos.z-z)<16?
   'Follow the path west to the wheel':'On foot · Meet the operator under the wheel','good')
 })
}
