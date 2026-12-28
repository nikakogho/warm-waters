import {Vector3} from 'three';

// A manifest, not the vehicle id, is the unit of intelligence. A new
// assignment to the same truck requires fresh information.
export function installDispatchIntel(g){
 const aim=new Vector3(),look=new Vector3(),c=g.city;
 let known=null,tip=0,focus=0,sample=0,last=null,marker=null,drop=null;
 function clear(){
  if(c.pin?.transport!=null){c.pin=null;c.footpath=null}
  marker=drop=null;known=null;focus=0
 }
 function identify(d){
  known=d.id;tip=0;
  g.ui.toast('Relief truck · '+d.count+' aboard · Marked on M','warn');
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
  tip=Math.max(0,tip-dt);
  if((sample-=dt)>0)return;
  sample=.1;
  const d=c.posts.delivery?.();
  if(!d){
   if(known!=null||marker)clear();
   last=null;focus=0;return
  }
  if(d.id!==last){last=d.id;focus=0}
  if(known!==d.id){
   if(known!=null)clear();
   if(tip>0)identify(d);
   else{
    const p=g.player;
    if(!p.binoculars){focus=0;return}
    const eye=p.eye(),truck=c.life?.traffic?.[1]?.mesh?.position;
    if(!truck||truck.distanceToSquared(eye)>150**2){focus=0;return}
    aim.copy(truck);aim.y+=1.65;
    if(!g.physics.lineOfSight(eye,aim)||g.camera.getWorldDirection(look).dot(aim.sub(eye).normalize())<.996){
     focus=0;return
    }
    if(++focus<6)return;
    identify(d)
   }
  }
  const station=d.label?.split(' · ')[0]||'Post';
  marker={x:d.x,z:d.z,transport:d.id,label:'Truck · '+d.count+' → '+station};
  drop=Number.isFinite(d.dropX)&&Number.isFinite(d.dropZ)?
   {x:d.dropX,z:d.dropZ,label:'Drop · '+station}:null;
  if(c.pin?.transport===d.id)Object.assign(c.pin,marker)
 }
 return {update,get marker(){return marker},get drop(){return drop},
  snapshot:()=>({known,tip}),
  restore(s){
   clear();sample=0;last=null;
   known=Number.isSafeInteger(s?.known)?s.known:null;
   tip=Math.min(180,Math.max(0,Number(s?.tip)||0))
  }}
}
