// One night in the reclaimed hotel. Checking out consumes a saved room key.
// The office furniture changes only once the occupying detail has left.
export function lodging(g,h,active,finished,ghost){
 const {player:p,city}=g;
 let paid=false,open=false;
 const tariff=(clean,bargain)=>Math.round((clean?20:32)*(bargain ? .85 : 1));
 const price=()=>tariff(ghost(),city.progression.has?.('bargain'));
 const standing=()=>active()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.binoculars&&p.alive&&h.inside(p.pos.x,p.pos.z)&&Math.abs(p.pos.y-h.y)<1;
 function allowed(){
  if(!open||!standing())return false;
  const busy=city.activities?.snapshot?.();
  if(city.chapters?.running||busy?.active||busy?.remaining>0){
   g.ui.toast('Finish the current job first','warn');return false
  }
  if(!g.canTravel()||city.occupation?.wanted||city.occupation?.inspection?.active||g.ai.alert!=='calm'||city.life?.alerted){
   g.ui.toast('Lose your pursuers before checking in','warn');return false
  }
  return true
 }
 function rent(){
  if(paid||!allowed())return;
  const cost=price();
  if(!city.progression.spend(cost)){g.ui.toast('A room costs ₾'+cost,'warn');return}
  paid=true;
  g.bus.emit('city:trade',{shop:'lile',item:'room',price:cost});
  g.audio?.play?.('lock_snap');
  g.ui.toast('Key 01 · Use the bed in the old archive','good');
  city.requestSave?.()
 }
 function sleep(hour){
  if(!paid||!allowed())return;
  const clock=city.weather;
  paid=false;
  clock.advance((hour-clock.hour+24)%24||24);
  p.heal(50);
  g.audio?.play?.('ui_page');
  g.ui.toast('Checked out · '+(hour===6?'06:00':'21:00')+' · Key returned','good');
  city.requestSave?.()
 }
 function register(){
  const add=(id,pos,text,enabled,onUse)=>p.addInteractable({
   kind:'lodging',id,pos,text,enabled:()=>open&&standing()&&enabled(),onUse,
   radius:1.85,hold:1.25,low:true,once:false
  });
  // The interaction system copies text on registration. A skill purchase
  // between visits must change both the displayed quote and the debit.
  for(const clean of [true,false])for(const bargain of [true,false]){
   const amount=tariff(clean,bargain);
   add('lile-key-'+amount,h.at(-3.4,1.22),'Rent Room 01 · ₾'+amount+' · One rest, 50 HP',
    ()=>!paid&&price()===amount,()=>{if(price()===amount)rent()})
  }
  for(const [x,hour,when] of [[-4.9,6,'dawn'],[-3.1,21,'nightfall']])
   add('lile-rest-'+hour,h.at(x,-5.53),'Rest until '+when+' · Return key',()=>paid,()=>sleep(hour))
 }
 function setOpen(v){
  if(v===open)return;
  open=v;h.room?.(v)
 }
 return {
  register,get open(){return open},
  snapshot:()=>paid,
  restore(s){paid=finished()&&s===true;setOpen(finished())},
  update(){
   if(!finished()||open||h.inside(p.pos.x,p.pos.z)||g.ai.enemies.some(e=>e.hotelGuard&&e.alive&&!e.yielded))return;
   setOpen(true);h.power(true);
   g.ui.toast('Hotel Lile reopened · Rooms at reception','good')
  },
  get locations(){
   if(!finished()||!active())return [];
   const q=paid?h.at(-4,-4.6):h.at(-3.4,2.1);
   return [{x:q.x,z:q.z,id:'lile-room',district:h.district,
    label:'Hotel Lile · '+(!open?'Closed':paid?'Room 01':'Reception'),
    status:!open?'Guard detail on duty':paid?'Key in hand':'One stay',
    summary:!open?'Leave the area until the detail withdraws.':paid?'Old archive · Choose dawn or nightfall at the bed.':'Rent a room for ₾'+price()+' · Rest and recover up to 50 HP.'}]
  }
 }
}
