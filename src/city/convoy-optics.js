import {Raycaster} from 'three';

// Reuse the binocular range sensor's physical depth and 150 ms cadence.
// Only test the body meshes. A light pool is never part of the silhouette.
export function convoyScope(){
 const ray=new Raycaster(),hits=[];
 return (g,eye,dir,depth)=>{
  const life=g.city?.life;
  if(!life?.traffic)return null;
  ray.set(eye,dir);ray.far=Math.min(125,depth);
  let target,point;
  for(const a of life.traffic){
   const m=a.mesh;
   if(a.captured||!m.visible||eye.distanceToSquared(m.position)>(ray.far+5)**2||
      ray.ray.distanceSqToPoint(m.position)>25)continue;
   m.updateWorldMatrix(true,false);
   hits.length=0;ray.intersectObject(m,false,hits);
   if(!hits.length)continue;
   target=a;point=hits[0].point;ray.far=hits[0].distance
  }
  if(!target||target.i>1&&!target.army||g.city.steam?.blocks?.(eye,point))return null;
  // A parked van in front of the subject should also block identification.
  for(const k of g.vehicles?.cars||[]){
   if(!k.view?.root?.visible||ray.ray.distanceSqToPoint(k.body.pos)>25||
      eye.distanceToSquared(k.body.pos)>(ray.far+5)**2)continue;
   k.view.root.updateWorldMatrix(true,true);
   hits.length=0;ray.intersectObject(k.view.root,true,hits);
   if(hits.some(h=>h.object.visible))return null
  }
  return {distance:ray.far,target,label:readHull(target,life,g.city.seizures,g.city.resistance,g.city.dispatchIntel)}
 }
}
export function readHull(a,life,seizures,resistance,intel){
 const carrier=a.i===0||a.army==='apc',crew=a.crew;
 const title=a.extra?(carrier?'Patrol carrier':'Patrol truck'):carrier?'Carrier':'Army truck';
 let note;
 if(a.wreck)note=a.fire>0?'Burning':'Wreck';
 else if(a.i===1&&life.transport?.manifest?.length){
  const t=life.transport,n=t.manifest.length;
  const post=intel?.destination?.();
  if(post)return title+' · '+n+(n===1?' rider':' riders')+(t.arrived?' unloading at ':' → ')+post;
  note=(t.arrived?'Unloading':'Troops aboard')+' · '+n+(n===1?' rider':' riders')
 }
 else if(a.i===1&&seizures?.truckBusy)note='Cargo aboard';
 else if(a.checkingIn)note='Checking in';
 else if(crew?.driverOutside)note='Secure the driver';
 else if(crew?.isolated)note=carrier?'Aim at driver’s hatch · Y':'Aim at driver’s side · Y';
 else if(crew?.driverStatus)note=crew.driverStatus;
 else if(crew?.empty){
  note=a.health<a.max*.3?'Hull disabled':life.capture?.canTake(a)?
   (a.extra?'Temporary · E at either cab door':'E at either cab door'):life.capture?.restriction?.(a)||(a.extra?'Ignition locked':'Cab empty')
 }else if(a.driverOut)note='Changing seats';
 else if(crew?.away)note=carrier?'Gunner outside':'Co-driver outside';
 else if(!a.i&&!life.turretReady)note='Gun offline';
 else if(!a.i&&life.answeringFire)note='Gunner engaging resistance';
 else if(!a.i&&resistance?.spikes)note='Gunner can spot the spikes';
 else note='Crew aboard';
 return title+' · '+note
}
