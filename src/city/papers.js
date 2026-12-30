// A single forged dispatch sheet from Lela. It changes one routine check,
// never the watch desk's reports or the list of recognised plates.
export function installPapers(g){
 const survey=!!g.world.uptown?.survey;
 let state='';
 function issue(ghost){
  if(state||!survey)return;
  state=ghost?'ready':'void';
  if(ghost)g.ui?.toast?.('Lela forged one manifest · Use it for your vehicle or a courier at a checkpoint','good')
 }
 g.bus.on('city:guestbook',e=>issue(e.ghost===true));
 function available(){
  // Occupation restores before the register. Defer migration of old saves
  // until the first check. Never derive a second sheet from a spent receipt.
  if(!state&&survey&&g.city.guestbook?.done)issue(g.city.guestbook.ghost===true);
  return survey&&state==='ready'
 }
 function safe(){
  return available()&&g.state==='playing'&&g.mission.id==='stairs'&&g.story?.roaming&&!g.city.chapters?.running&&
   !g.city.occupation?.wanted&&!g.city.life?.alerted&&g.ai.alert==='calm'&&g.player.alive&&
   !g.weapons?.aiming&&!g.weapons?.throwing&&!g.input?.down('fire')&&!g.input?.down('aim')
 }
 function present(check,dt,eligible,inRange=true){
  // Arm on release so a held interrogation key cannot spend a unique item.
  const down=g.input?.down('order');
  if(!eligible||!down){
   check.canSign=eligible&&!down;
   check.signTime=0;
   return false
  }
  if(!inRange){check.signTime=0;return false}
  if(!check.canSign||(check.signTime+=dt)<.4)return false;
  return spend()
 }
 function spend(){
  state='spent';
  g.audio?.play?.('ui_page');
  g.city.requestSave?.();
  return true
 }
 function vehicle(check,dt,ahead,speed){
  const offer=safe()&&g.player.mode==='drive'&&!g.vehicles?.driver?.post&&g.weapons?.hidden&&ahead>=0&&ahead<=31;
  const accepted=present(check,dt,offer,speed>=.55&&speed<=15/3.6);
  if(accepted)return 'accepted';
  if(!offer)return '';
  if(g.input?.down('order')&&!check.canSign)return 'Release Y before showing the manifest';
  return speed>15/3.6?'Stop or slow to 15 km/h · Hold Y for forged manifest':'Stop or hold Y · Spend forged manifest'
 }
 function courier(check,dt){
  const p=g.player;
  const near=safe()&&p.mode==='walk'&&!p.handsBusy&&!p.carrying&&!p.binoculars&&!p.sprinting&&
   g.weapons?.holstered&&p.pos.distanceToSquared(check.e.pos)<5**2&&
   !g.ai.enemies.some(e=>e.yielded&&e.tied&&e.pos.distanceToSquared(p.pos)<=2.25**2);
  if(near){
   const eye=check.e.eye||check.e.pos.clone().setY(check.e.pos.y+1.55);
   if(g.physics.lineOfSight(p.eye(),eye)){
    if(!check.invited){
     check.invited=true;
     g.ui.toast('Hold Y · Spend forged manifest for this courier')
    }
    return present(check,dt,true)
   }
  }
  return present(check,dt,false)
 }
 // Civil checks handle the release and explicit hold for all replies together.
 return {available,vehicle,courier,civilian:()=>safe()&&spend(),snapshot:()=>state,
  restore(s){state=['ready','spent','void'].includes(s)?s:''}}
}
