import {clearSight} from './street-sight.js';
import {Vector3} from 'three';

// A manifest, not the vehicle id, is the unit of intelligence. A new
// assignment to the same truck requires fresh information.
export function installDispatchIntel(g){
 const aim=new Vector3(),look=new Vector3(),c=g.city;
 let known=null,tip=0,focus=0,sample=0,last=null,marker=null,drop=null;
 let dwell=0,elapsed=0,hinted=null;
 function interrupt(){dwell=elapsed=focus=0}
 g.bus.on('state',interrupt);
 function centred(){
  const p=g.player;
  if(!p.binoculars)return false;
  const eye=p.eye(),truck=c.life?.transport?.truck?.mesh?.position||c.life?.traffic?.[1]?.mesh?.position;
  if(!truck||truck.distanceToSquared(eye)>150**2)return false;
  aim.copy(truck);aim.y+=1.65;
  if(g.camera.getWorldDirection(look).dot(aim.sub(eye).normalize())<.996)return false;
  return clearSight(g,eye,aim.copy(truck).setY(truck.y+1.65))
 }
 const station=d=>d.label?.split(' · ')[0]||'Post';
 function destination(){
  if(known==null)return;
  const d=c.posts.delivery?.();
  if(d?.id===known)return station(d)
 }
 function clear(){
  interrupt();hinted=null;
  if(c.pin?.transport!=null||c.pin?.dropFor!=null){c.pin=null;c.footpath=null}
  marker=drop=null;known=null;focus=0
 }
 function identify(d){
  if(known!=null&&known!==d.id)clear();
  known=d.id;tip=0;
  g.ui.toast('Relief truck · '+d.count+' aboard → '+station(d)+' [M]','warn');
  c.requestSave?.()
 }
 g.bus.on('enemy:questioned',()=>{
  const d=c.posts.delivery?.();
  if(d&&known!==d.id)identify(d);
  else if(!d){
   tip=180;
   g.ui.toast('Radio codes · Listening for relief trucks for 3 min','good')
  }
 });
 function update(dt){
  if(!dt||dt<0)return;
  if(!g.player.binoculars||dt>.25)interrupt();
  elapsed+=dt;
  tip=Math.max(0,tip-dt);
  if((sample-=dt)>0)return;
  sample=.1;
  const span=Math.min(elapsed,.2);elapsed=0;
  const d=c.posts.delivery?.();
  if(!d){
   if(known!=null||marker)clear();
   last=null;focus=0;return
  }
  if(d.id!==last){last=d.id;interrupt()}
  let visible;
  if(known!==d.id){
   if(known!=null)clear();
   if(tip>0)identify(d);
   else{
    visible=centred();
    if(!visible){interrupt();return}
    if(++focus<6)return;
    identify(d)
   }
  }
  // Continue the existing observation after identification. Interrogation
  // and old map markers are never substitutes for a current line of sight.
  if(g.player.binoculars&&c.resistance?.canRequest?.(d)&&
     !globalThis.document?.querySelector('#ui.map-open')&&(visible??centred())){
   if(hinted!==d.id){
    hinted=d.id;
    g.ui.toast('Keep the truck centred for 2 s · Request a diversion')
   }
   dwell+=span;
   if(dwell>=2){c.resistance.request(d.id);dwell=0}
  }else dwell=0;
  const post=station(d);
  marker={x:d.x,z:d.z,transport:d.id,label:'Truck · '+d.count+' → '+post};
  drop=Number.isFinite(d.dropX)&&Number.isFinite(d.dropZ)?
   {x:d.dropX,z:d.dropZ,dropFor:d.id,label:'Drop · '+post}:null;
  if(c.pin?.transport===d.id)Object.assign(c.pin,marker)
 }
 return {update,destination,get marker(){return marker},get drop(){return drop},
  snapshot:()=>({known,tip}),
  restore(s){
   clear();sample=0;last=null;
   known=Number.isSafeInteger(s?.known)?s.known:null;
   tip=Math.min(180,Math.max(0,Number(s?.tip)||0))
  }}
}
