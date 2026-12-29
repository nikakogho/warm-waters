// The flag ends scoring. The chapter change at Betlemi removes the old cage
// interactions, so keep rescue directions until the player chooses to leave.
const HOLD=1.1;
export function lastCall(g){
 const p=g.player,i=g.input;
 const active=()=>g.mission.id==='baths'&&g.story.roaming;
 const count=()=>g.world.markers.cages.length-g.story.rescued.length;
 let held=0,ready=false;
 function cancel(){held=0;ready=false}
 function locations(){
  if(!active())return [];
  const freed=g.story.rescued,d=q=>(q.x-p.pos.x)**2+(q.z-p.pos.z)**2;
  return g.world.markers.cages.filter(q=>!freed.includes(q.id)).map(({pos,id,who})=>({
   x:pos.x,z:pos.z,label:'Free '+who[0].toUpperCase()+who.slice(1),detained:id
  })).sort((a,b)=>d(a)-d(b))
 }
 function clearPin(id){
  const c=g.city;
  if(c.pin?.detained&&(!id||c.pin.detained===id)){c.pin=null;c.footpath=null}
 }
 g.bus.on('reset',cancel);
 g.bus.on('state',cancel);
 g.bus.on('captive:freed',({id})=>{
  if(!active())return;
  clearPin(id);cancel();g.city.requestSave()
 });
 function announce(){
  const rows=locations();
  if(rows.length){
   const people=rows.map(q=>q.label.slice('Free '.length)).join(', ');
   g.ui.toast(rows.length+' still held · '+people+' · M then C for nearest rescue','warn')
  }
 }
 function stationary(){
  return p.grounded&&!p.handsBusy&&!p.blocked&&!p.carrying&&!p.binoculars&&Math.hypot(p.vel.x,p.vel.z)<.75
 }
 function prompt(){
  const n=count();
  if(!n)return '[E]  Meet the resistance · The Stairs';
  if(!stationary())return 'Stop to meet the resistance · '+n+' still held';
  return n+' still held · Last chance [M then C] · Hold E to leave for The Stairs'+(held?' '+Math.floor(held/HOLD*100)+'%':'')
 }
 // Only a fresh press after a quiet frame can start the hold. Re-entering
 // range, closing a map or dismounting with E still down cannot commit.
 function confirm(dt,eligible){
  if(!eligible||!active()){cancel();return false}
  if(!count())return i.pressed('interact');
  if(!stationary()){cancel();return false}
  if(!i.down('interact')){held=0;ready=true;return false}
  if((ready&&i.pressed('interact'))||held>0)held+=Math.min(dt,.1);
  ready=false;
  if(held<HOLD)return false;
  cancel();return true
 }
 return {get locations(){return locations()},announce,prompt,confirm,cancel,clearPin}
}
