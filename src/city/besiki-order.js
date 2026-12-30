// The list and the replacement slip share the same spot on the desk. Only
// the planted paper persists. A real guard must read it and walk the beat
// again after loading. Never drive the patrol, aim or perception here.
export const BESIKI='rustaveli-lockup';
export function besikiOrder(g,s,of,guards,held,unlock){
 const {city,player:p,ai}=g;
 const desk=s.desk.clone();desk.y+=.9;
 const [start,end]=s.men.find(m=>m.keys).route;
 const sheet=()=>s.meshes.list;
 const show=on=>{for(const m of sheet())m.visible=on};
 const hasList=()=>city.progression.claimed('list:'+BESIKI);
 const possible=()=>city.guestbook?.copied&&held(s)&&!of(s).key;
 const calm=()=>ai.alert==='calm'&&!city.occupation?.wanted&&!city.life?.alerted;
 const carrier=()=>guards.placed.get(s.keyman);
 const fit=e=>e?.alive&&!e.held&&!e.disarmed&&!e.yielded&&!e.tied&&!e.asleep;
 const enabled=()=>possible()&&!of(s).order&&hasList()&&fit(carrier())&&calm()&&p.alive&&
  p.mode==='walk'&&p.grounded&&!p.handsBusy&&g.weapons.holstered;
 let reader,clip,seconds=0,read=false;
 function putAway(){
  if(!reader||!clip)return;
  const a=reader.actor;
  if(a.kitProps?.M?.kind==='papers')city.armyRoutine?.kit?.hold(a,null);
  if(a.rig?.clip===clip)a.rig.clipOut?.();
  clip=null
 }
 function reset(){
  putAway();reader=null;seconds=0;read=false
 }
 function plant(){
  if(!enabled())return;
  of(s).order=true;show(true);g.audio?.play?.('ui_page');
  g.ui.toast('Order planted · Stay nearby and out of sight until the guard opens the cell');
  city.requestSave?.()
 }
 function update(dt){
  const q=of(s);
  if(!q.order){if(reader)reset();return}
  const e=carrier();
  if(!possible()||!hasList()||!calm()||e&&!fit(e)){
   q.order=false;reset();show(!hasList());city.requestSave?.();
   if(held(s)&&!q.key&&p.pos.distanceToSquared(s.desk)<35**2)g.ui.toast('Order rejected · Try the keys or shoot the lock','warn');
   return
  }
  if(!p.alive||!e||!s.near||p.pos.distanceToSquared(s.desk)>38**2||reader&&e!==reader||
     e.state!=='patrol'||e.awareness>.18||e.turnT>0||e.chat){
   if(reader){reset();show(true)}
   return
  }
  if(read){
   if(e.pos.distanceToSquared(end)>.85**2||e.pos.distanceToSquared(s.door)>1.9**2||
      !g.physics.lineOfSight(e.eye,s.lock))return;
   reset();q.order=false;unlock(s,false,true);return
  }
  if(e.pos.distanceToSquared(start)>1.15**2||e.path||e.waiting||!g.physics.lineOfSight(e.eye,desk)){
   if(reader){reset();show(true)}
   return
  }
  if(!reader){
   reader=e;show(false);
   const a=e.actor;
   if(a.rig&&city.armyRoutine?.kit){
    a.play('rtRead');clip=a.rig.clip;city.armyRoutine.kit.hold(a,{M:'papers'})
   }
  }
  if((seconds+=dt)>=1.1){
   putAway();read=true;
   if(!g.story.talking&&p.pos.distanceToSquared(e.pos)<18**2)g.ui.subtitle('Guard','Hotel Lile. Release them for transfer.',3)
  }
 }
 return {update,reset,enabled,plant,possible,get collected(){return !!reader},get read(){return read}}
}
