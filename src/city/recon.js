import {Vector3} from 'three';

// Optional approach notes from actual sight lines. No AI queries, tags or
// reward for scanning. Do not keep stale mission pins after hand-in.
export function hotelRecon(g){
 const u=g.world.uptown,h=u?.hotel,p=g.player;
 let notes=0,selected=-1,focus=0,poll=0,hinted=false;
 const sights=h?[
  [-10,7.38,1.55,'Staff entrance','The service corridor leads around reception.'],
  [0,7.38,1.55,'Hotel lobby','The main entrance faces the reception desk.'],
  [-6,7.54,1.18,'Street box','Leave the pages here if nobody sees you and everyone lives.'],
  [9,7.6,1.28,'Street phone','Ring reception from here to draw a guard away.']
 ].map(([i,j,y,label,summary])=>({aim:h.at(i,j,y),pin:{...h.at(i,8.4),label,summary}})):[];
 const look=new Vector3(),delta=new Vector3();
 const active=()=>h&&g.story.roaming&&g.mission.id==='stairs'&&!g.city.guestbook.done;
 const reset=()=>{poll=focus=0;selected=-1};
 g.bus.on('state',reset);
 g.bus.on('city:guestbook',()=>{
  if(sights.some(s=>s.pin.label===g.city.pin?.label)){g.city.pin=null;g.city.footpath=null}
 });
 return {
  get locations(){return active()?sights.filter((_,i)=>notes&(1<<i)).map(s=>s.pin):[]},
  snapshot:()=>notes||undefined,
  restore(n){notes=Number.isInteger(n)?n&15:0;reset()},
  update(dt){
   if(!active()||notes===15||dt<=0)return;
   if(!p.binoculars){if(selected!==-1)reset();return}
   if((poll+=dt)<.12)return;
   const elapsed=Math.min(poll,.16);poll=0;
   const eye=p.eye();if(eye.distanceToSquared(h.phone)>100**2){reset();return}
   g.camera.getWorldDirection(look);
   let pick=-1,best=.99925;
   for(let i=0;i<sights.length;i++){
    const d=delta.subVectors(sights[i].aim,eye);
    const aim=d.normalize().dot(look);
    if(aim>best){best=aim;pick=i}
   }
   if(pick<0||(notes&(1<<pick))||!g.physics.lineOfSight(eye,sights[pick].aim)){reset();return}
   if(pick!==selected){focus=0;selected=pick}
   if((focus+=elapsed)<.65)return;
   notes|=1<<pick;
   const {label,summary}=sights[pick].pin;
   g.ui.toast(label+' · Marked on M');
   if(!hinted){g.ui.subtitle('Tako',summary,3.5);hinted=true}
   g.city.requestSave?.();reset()
  }
 }
}
