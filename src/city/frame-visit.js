// The negative survives departure. Nobody can recreate the exchange later.
const receipt='job:honest-frame';
const copy=x=>x&&typeof x==='object'&&!Array.isArray(x)?structuredClone(x):{};
function record(q){
 const delivered=['truck','roll'].includes(q?.delivered)?q.delivered:'';
 const published=q?.published===true,negative=published||q?.negative===true;
 const carrying=!delivered&&q?.carrying===true,departed=!!delivered||carrying||q?.departed===true;
 return {started:!!delivered||carrying||negative||q?.started===true,negative,published,departed,carrying,delivered,
  shop:{claimed:q?.shop?.claimed===true,lastDay:Number.isSafeInteger(q?.shop?.lastDay)?q.shop.lastDay:null},
  car:copy(q?.car),inspector:copy(q?.inspector),photo:copy(q?.photo)}
}
export function frameVisit(g,site,make){
 if(!site||g.replayId){
  let archive;
  return {locations:[],target:()=>null,snapshot:()=>archive,restore(q){if(!g.replayId)archive=q}}
 }
 const {player:p,city:c,ui,bus}=g,s=record();
 const roaming=()=>g.story?.roaming&&g.mission.id==='stairs'&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const free=()=>roaming()&&!c.bases?.active&&!c.prisons?.active&&!c.extraction?.active&&!c.fatherRide?.active&&
  !c.secondKey?.active&&!c.deadLetter?.active&&!c.activities?.summary?.()&&!c.funicular?.active&&!c.boxing?.active&&
  !['loaded','across'].includes(c.smuggling?.phase)&&!c.occupation?.inspection?.active;
 const walking=()=>p.alive&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.carrying&&!p.blocked&&!p.binoculars;
 const calm=()=>g.ai.alert==='calm'&&!c.occupation?.wanted&&!c.occupation?.inspection?.active;
 const save=()=>c.requestSave?.();
 const say=line=>ui.subtitle('Dali · Needle Co-op',line,7);
 const spill=site.wreck.clone();
 let parts,cars,inspector,shop,camera,actions=[];
 const truck=()=>cars?.truck;
 const atBay=()=>{
  const k=truck();
  return s.departed&&k&&!k.wreck&&!k.burning&&Math.abs(k.body.speed)<.5&&k.body.pos.distanceToSquared(site.stop)<6.5**2
 };
 const inCab=()=>!!truck()&&g.vehicles.mine===truck();
 const canShoot=()=>!s.departed&&!inspector?.lost&&!truck()?.wreck;
 const canPublish=()=>s.negative&&!s.published;
 const canCarry=()=>!!cars?.spill&&truck()?.wreck&&!s.carrying&&!s.delivered;
 function start(){
  s.started=true;
  const offer=canShoot()?'B for binoculars. When he lifts a roll, frame his white cuff, red cloth and the stamped tailboard together. Press E. Take the truck first and you lose the picture.':'The exchange is over. We can still recover the stock.';
  ui.note({title:'One Honest Frame · Inventory 41',author:'Dali, machinist · Needle Co-op',
   body:'Granit signed our truck out empty. Across the road they’re selling the cloth we saved for dressings.\n\n'+offer+
    '\n\nThe press will publish your picture. Or bring the truck past the checkpoint to our sewing counter. Park at the kerb and come in on foot once it’s quiet. If it’s wrecked, carry back one roll. Photograph first to do both.'});
  save()
 }
 function expose(){
  if(!s.started||s.negative||!canShoot()||!inspector.working||!free())return false;
  s.negative=true;save();
  say('That’s his cuff. Take the picture to the press. You can still bring the cloth back too.');
  return true
 }
 function finish(type){
  if(type==='press')s.published=true;
  else{s.delivered=type;s.carrying=false}
  if(!c.progression.claimed(receipt))c.progression.award(receipt,{xp:180});
  if(s.published&&s.delivered)say('They can read his signature over our counter now. Come by for a dressing.');
  else if(s.published)say('The gate watch is on the audit board. I still have a room full of sewing machines and nothing to put through them.');
  else say((type==='truck'?'Enough to reopen the counter.':'Just enough for one dressing.')+(canPublish()?' The press still needs your picture.':' Thank you.'));
  save()
 }
 function putBack(){
  if(!s.carrying)return;
  s.carrying=false;
  ui.toast('Cloth left at the recovery point · collect it on foot');save()
 }
 bus.on('vehicle:enter',({id})=>{
  if(s.carrying)putBack();
  if(id==='frame-truck'&&s.started&&!s.departed){
   s.departed=true;save();
   ui.toast('Needle Co-op · Park at the marked kerb. Military trucks face inspection.')
  }
 });
 function offer(id,pos,hold,text,enabled,use){
  const valid=()=>(s.started||id==='start')&&walking()&&free()&&enabled()&&pos.distanceToSquared(p.pos)<2.45**2;
  actions.push(p.addInteractable({kind:'frame',id:'frame-'+id,pos,hold,radius:2.15,girth:.23,once:false,
   enabled(){if(!valid())return false;this.text=text();return true},
   onUse(){if(valid())use()}}))
 }
 function bind(){
  for(const off of actions.splice(0))off?.();
  offer('start',site.intro,.35,()=>'Read the clipping · One Honest Frame',()=>!s.started,start);
  offer('print',site.press,.85,()=>'Publish the exchange · open the audit board',()=>canPublish()&&calm(),()=>finish('press'));
  offer('roll',spill,.75,()=>'Recover one roll · carry on foot',canCarry,()=>{
   s.carrying=true;save();say('Carry it to Needle Co-op on foot. Getting into a vehicle leaves it at the recovery point.')
  });
  offer('return',site.shop,.95,()=>s.carrying?'Give the last roll to the machinists':'Unload the truck · reopen Needle Co-op',
   ()=>!s.delivered&&calm()&&(s.carrying||atBay()),()=>finish(s.carrying?'roll':'truck'))
 }
 bus.on('reset',()=>{actions=[];camera?.restore?.()});
 function update(dt){
  if(!(dt>0)||!g.vehicles)return;
  if(!parts){
   cars=make.cars(g,site,s,canShoot);
   inspector=make.inspector(g,site,s,cars);
   inspector.restore();
   camera=make.camera(g,site,s,cars,inspector,expose);
   shop=make.shop(g,site,s);
   parts=[cars,inspector,camera,shop]
  }
  if(!actions.length)bind();
  cars.update(dt);
  if(cars.spill)spill.copy(cars.spill);
  if(s.carrying&&p.alive&&(p.mode==='drive'||p.carrying))putBack();
  if(!s.departed&&truck()?.wreck){
   s.departed=true;save();
   if(s.started)ui.toast('Truck lost · recover the last roll on foot')
  }
  if(roaming())inspector.update(dt);
  camera.update(dt,!!(free()&&s.started&&canShoot()));
  shop.update(dt)
 }
 function snapshot(){
  if(parts){cars.snapshot();inspector.snapshot()}
  return record(s)
 }
 function restore(data){
  Object.assign(s,record(data));
  for(const part of parts||[])part.restore();
  if(cars?.spill)spill.copy(cars.spill)
 }
 const point=({x,y,z},label)=>({x,y,z,label});
 function cargo(){
  if(s.delivered)return null;
  if(s.carrying||atBay())return point(site.shop,!calm()?'Needle Co-op · lose pursuit':'Needle Co-op · hand in on foot');
  if(truck()?.wreck)return point(spill,'Pick up the last roll of cloth');
  if(inCab())return point(site.stop,'Needle Co-op · park at the kerb');
  return point(truck()?.body.pos||site.truck,'Take back the cloth truck')
 }
 function target(){
  if(!s.started||!free())return null;
  if(s.carrying||!s.delivered&&(inCab()||atBay()))return cargo();
  if(canPublish())return point(site.press,calm()?'Publish the exchange · or return the cloth first':'Press · lose pursuit');
  if(!s.negative&&canShoot())return point(site.tail,inspector?.waiting&&p.pos.distanceToSquared(site.tail)<30**2?
   'Step away from the bay for the next shift':'B · white cuff, red cloth and tailboard · E to photograph');
  return cargo()
 }
 function locations(){
  if(!roaming())return [];
  const row=(id,at,status,summary)=>({id,district:'rustaveli',label:'One Honest Frame',x:at.x,z:at.z,status,summary});
  if(!s.started)return [row('honest-frame',site.intro,'Dali’s clipping','Granit lists a truck of seized fabric as empty. Find the machinist’s clipping opposite the loading bay.')];
  const rows=[],stock=cargo();
  if(canPublish())rows.push(row('frame-press',site.press,'Picture ready','Take the picture to the press when calm. Publishing opens the gate watch.'));
  if(stock)rows.push(row('honest-frame',stock,stock.label,!s.negative&&canShoot()?
   'Photograph the inspector before taking the truck. B to frame the white cuff, red cloth and tailboard together. E to expose.':
   'Return the truck to Needle Co-op or carry a surviving roll on foot. Stop by the counter and hand it over when calm.'));
  return rows.concat(shop?.locations||[])
 }
 return {state:s,site,update,snapshot,restore,target,get locations(){return locations()},get active(){return s.carrying},
  get cars(){return cars},get inspector(){return inspector},get camera(){return camera},get shop(){return shop}}
}
