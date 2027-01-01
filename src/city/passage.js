import {Vector3} from 'three';
import {districtAt} from './occupation.js';

// A resistance lift is only for quiet free-roam. Normal Metro and street
// vehicles keep their own access rules, including trips into occupied areas.
export function refusal(g,id){
 const c=g.city,p=g.player;
 if(!c.territories.liberated(id))return 'Liberate this district first.';
 const here=districtAt(p.pos,!!g.world.uptown?.survey);
 if(!c.territories.liberated(here))return 'Depart from a liberated district.';
 if(here===id)return 'Already in this district.';
 if(c.chapters?.running||c.chapters?.inside||!g.story.roaming||g.state!=='playing'||c.reloading)return 'Finish the current operation.';
 if(c.activities?.target()||c.home?.snapshot().remaining)return 'Finish the conversation or request.';
 if(!p.alive||p.mode!=='walk'||!p.grounded||p.handsBusy||c.funicular?.active||g.metro?.active)return 'Stand on foot with hands free.';
 if(!g.weapons.holstered)return 'Holster your weapon with 0.';
 if(c.secondKey?.active)return 'Finish the handover or walk away first.';
 if(c.honestFrame?.active)return 'Deliver the cloth roll first.';
 if(c.occupation?.wanted||c.occupation?.inspection?.active||g.ai.alert!=='calm'||!g.canTravel())return 'Lose your pursuers first.';
 return ''
}

// Notice boards and the park table are on public pedestrian approaches. Find
// attached street nodes near them, avoiding roofs, traffic and live soldiers.
export function arrival(g,id){
 const survey=!!g.world.uptown?.survey;
 const site=id==='vera'?g.city.residents.table:g.city.activities.locations.find(b=>districtAt(b,survey)===id);
 if(!site)return;
 const base=g.world.groundAt(site.x,site.z),at=new Vector3();
 for(const r of [2.5,4,6])for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=site.x+Math.sin(a)*r,z=site.z+Math.cos(a)*r;
  const n=g.nav.nearest(at.set(x,base,z),2);
  if(!n||Math.abs(n.y-base)>1.1||districtAt(n,survey)!==id)continue;
  if(Math.hypot(n.x-site.x,n.z-site.z)<1.9||Math.hypot(n.x-x,n.z-z)>1.3)continue;
  if(survey&&n.z< -180&&g.world.uptown.distance(n.x,n.z)<10)continue;
  if(g.ai.enemies.some(e=>e.alive&&Math.hypot(e.pos.x-n.x,e.pos.z-n.z)<24))continue;
  at.set(n.x,n.y+.05,n.z);
  const blocked=g.physics.depenetrate(at,.38,1.85);
  if(blocked.wall||blocked.ceil)continue;
  return {at,yaw:Math.atan2(at.x-site.x,at.z-site.z)}
 }
}

export function travel(g,id){
 const reason=refusal(g,id);
 if(reason)return reason;
 const target=arrival(g,id);
 if(!target)return 'No clear arrival point. Try later.';
 const p=g.player;
 if(!g.city.save())return 'Cannot save before departure.';
 p.teleport(target.at,target.yaw);p.pitch=-.07;
 g.city.pin=null;g.city.footpath=null;
 g.city.requestSave();
 g.input.tap('map');
 g.ui.fade?.(.95,.05)?.then?.(()=>g.ui.fade(0,.38));
 return ''
}
