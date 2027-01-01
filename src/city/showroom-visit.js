// Sales and invoices are independent of the ticket.
function record(data){
 const s={tags:0,repeat:0};
 if(data?.tags===1||data?.tags===2)s.tags=data.tags;
 if(Number.isSafeInteger(data?.repeat)&&data.repeat>0)s.repeat=data.repeat;
 for(const k of ['read','sold','handover','delivered','service','alarm','stolen','escaped'])s[k]=data?.[k]===true;
 for(const k of ['art','cars','watch','sale']){
  const v=data?.[k];
  s[k]=v&&typeof v==='object'&&!Array.isArray(v)?structuredClone(v):{}
 }
 return s
}
export function showroomVisit(g,site,make){
 if(!g.world.uptown?.survey||g.replayId){
  let archive;
  return {locations:[],snapshot:()=>archive,restore(data){archive=data}}
 }
 const {city,player:p,ui}=g,s=record();
 const roaming=()=>g.mission.id==='stairs'&&g.story.roaming&&!city.chapters?.running;
 const walk=()=>roaming()&&p.alive&&p.grounded&&p.mode==='walk'&&!p.handsBusy&&!p.carrying;
 const save=()=>city.requestSave?.();
 const say=line=>ui.subtitle('Sales desk',line,6);
 let parts,cars,watch,sale,actions=[];
 function read(){
  s.read=true;
  ui.note({title:'Delivery book · Paid in full',author:'Fleet account · Granit',
   body:'Dark green saloon. Property of Granit. Collect from the marked fleet bay. Same officer as the last three photographs.\n\nHandwritten in the margin\nTwo winters waiting and that family still have number 38. The little drawing goes in their window. Check 01 red cloth, then 02 blue leather. Call their ticket at the desk by the red samples. The watchman checks the receipt before service opens.\n\nBlue coupé for sale at the front counter.'})
 }
 function use(id){
  if(id==='counter')return sale.open();
  if(id==='invoice')read();
  else if(id==='alarm'){
   s.alarm=true;ui.toast('Emergency release · Both shutters opening')
  }else if(!g.weapons.holstered)return ui.toast('Press 0 to put your weapon away');
  else if(s.art.wounds?.length)return ui.toast('Give first aid before resuming the handover');
  else if(id==='red'){
   s.tags=1;say('Red cloth, first ticket. Now the blue leather by the family car.')
  }else if(id==='blue'){
   if(!s.tags)return say('Red cloth comes first. Try the other side of the hall.');
   s.tags=2;say('Both match. Call 38 at the desk beyond the red samples.')
  }else if(id==='quiet'){
   if(s.tags<2)return say(s.tags?'Blue leather by the family car, please.':'Check red cloth here first, then blue leather across the hall.');
   if(!s.handover){s.handover=true;say('Ticket 38, please bring your receipt.')}
   else{s.repeat++;say('One more check on that receipt, please.')}
  }
  save()
 }
 function enabled(id){
  if(!walk())return false;
  if(id==='counter'||id==='invoice')return true;
  if(s.escaped||s.alarm)return false;
  if(id==='alarm')return true;
  if(id==='red')return s.tags===0;
  if(id==='blue')return s.tags!==2;
  return !s.handover||s.delivered&&!watch.inspecting&&!watch.ready
 }
 function bind(){
  const labels={counter:'Delivery 38 · Sales counter',invoice:'Read the paid Granit invoice',
   red:'01 · Check red cloth',blue:'02 · Check blue leather',alarm:'Emergency release · Sound alarm',
   quiet:s.handover?'Request another receipt check':'Call ticket 38'};
  for(const remove of actions)remove();
  actions=Object.entries(labels).map(([id,text])=>{
   const pos=site[id];
   return p.addInteractable({kind:'showroom',id,text,pos,once:false,radius:2.15,girth:id==='counter'?.65:.32,
    enabled:()=>enabled(id),onUse(){
     if(!enabled(id)||p.pos.distanceToSquared(pos)>2.25**2)return;
     use(id);
     if(id==='quiet'&&s.handover)bind()
    }})
  })
 }
 g.bus.on('reset',()=>{actions=[]});
 function update(dt){
  if(!(dt>0)||!g.vehicles)return;
  if(!parts){
   cars=make.cars(g,site,s);
   sale=make.sale(g,site,s,cars);watch=make.watch(g,site,s,cars);
   parts=[watch,cars,make.shell(g,site,s),make.art(g,site,s),sale]
  }
  if(!actions.length)bind();
  const before=s.escaped,ready=watch.ready,alarm=s.alarm;
  for(const part of parts)if(part!==watch||roaming())part.update?.(dt);
  if(!before&&s.escaped)ui.toast(s.alarm?'Delivery 38 · Granit saloon taken under alarm':'Delivery 38 · Granit saloon taken unseen');
  else if(!alarm&&s.alarm)ui.toast('Witness spotted the Granit saloon · Alarm raised');
  else if(!ready&&watch.ready&&!s.escaped&&p.pos.distanceToSquared(site.entry)<45**2)
   ui.toast('Service open · Hold E at the dark green Granit saloon')
 }
 function snapshot(){
  for(const part of parts||[])part.snapshot?.();
  return record(s)
 }
 function restore(data){
  Object.assign(s,record(data));
  for(const part of parts||[])part.restore?.();
  if(parts)bind()
 }
 function locations(){
  if(!roaming())return [];
  const status=s.escaped?'Saloon taken':s.alarm?'Alarm raised':s.service?'Service open':s.handover?'Checking 38':'Ticket 38';
  const summary=s.escaped?(s.sold?'Blue coupé sold':'Blue coupé available at the counter'):
   s.service||s.alarm?'Hold E at the dark green Granit saloon and drive out to Rustaveli.':
   s.handover?'Watch the receipt inspection. The emergency switch raises the alarm.':
   'Buy a coupé or take the Granit saloon. Check red cloth then blue leather for ticket 38, or sound the alarm.';
  return [{x:site.entry.x,z:site.entry.z,label:'Delivery 38 · Showroom',status,summary}]
 }
 return {update,snapshot,restore,site,get cars(){return cars},get watch(){return watch},get locations(){return locations()}}
}
