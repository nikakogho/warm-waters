import {installBasePulse} from './base-pulse.js';

const help={
 baths:'J in a base · Jam the gun and alarm within 24 m for 12 s. Return to a captured lab to recharge.',
 stairs:'B at night, O to toggle · Brackets mark two untagged soldiers up to 85 m. Glass blocks heat.',
 liberty:'Wedged? Hold throttle for 2 s, exit, then hold E at the passenger door when safe.',
 rustaveli:'B then T · Send a noise decoy up to 42 m along your sightline. Recharges in 45 s.',
 vera:'Hold E at a captured lab side bench when safe. Pack one dressing for ₾18.',
 mast:'Hold E behind the walker in the Mast yard. Click to ram, G for smoke. Repair at its side after capture.'
};
export function installPrototypes(g){
 const {city:c,player:p}=g,known=new Set(),pulse=installBasePulse(g);
 const enabled=!!g.world?.uptown?.survey&&!g.replayId;
 const has=id=>enabled&&known.has(id);
 let thermal=true;
 const hint=id=>has(id)?help[id]:null;
 const toast=(s,k)=>g.ui?.toast?.(s,k);
 const save=()=>c.requestSave?.();
 const sound=()=>g.audio?.play?.('ui_confirm');
 function toggle(){
  if(!has('stairs'))return;
  thermal=!thermal;
  sound();
  // A pause-menu change may be followed immediately by leaving the game.
  if(g.state!=='paused'||!c.save?.())save()
 }
 const seconds=t=>Math.ceil(t)+' s';
 function status(id){
  switch(id){
   case 'baths':return pulse.left?'Active '+seconds(pulse.left):pulse.charge?'Charged':'Needs recharge';
   case 'stairs':return !thermal?'Off':c.weather?.daylight<.16?'On · Night':'On · Waiting for night';
   case 'liberty':return c.winch?.status||'Civilian cars only';
   case 'rustaveli':return c.decoy?.flying?'In flight':c.decoy?.cooldown?'Charging '+seconds(c.decoy.cooldown):'Ready';
   case 'vera':return c.sterilizer?.cooldown?'Cooling '+seconds(c.sterilizer.cooldown):p.medkits>=p.maxMedkits?'Pouch full':'Ready';
   case 'mast':return c.walker?.hp?'Hull '+c.walker.hp+'% · Smoke '+c.walker.smokes:'Disabled · Repair ₾120'
  }
 }
 // Evaluated only on opening equipment, after every city system is installed.
 function gear(){
  if(!enabled)return [];
  return c.bases.sites.map(({id,label,reward:name,state})=>{
   if(!has(id))return {id,name,known:false,status:(state?.taken?'Carrying':'Locked')+' · '+label,
    hint:id==='mast'?'Take the walker codes in the hangar vault.':'Take the prototype from the lab and leave on foot through either gate or the tunnel.'};
   const row={id,name,known:true,status:status(id),hint:hint(id)};
   if(id==='stairs'){row.action=thermal?'Switch off':'Switch on';row.run=toggle}
   return row
  })
 }
 function unlock(id){
  if(!enabled||known.has(id)||!Object.hasOwn(help,id))return false;
  known.add(id);
  if(known.has('baths'))for(const site of c.bases.sites)if(known.has(site.id))pulse.unlock(site.id);
  const name=c.bases.sites.find(s=>s.id===id)?.reward;
  toast((name?name+' unlocked · ':'')+hint(id),'good');
  return true
 }
 if(enabled){
  g.bus.on('city:basePulseReady',()=>{sound();toast('Pulse charged · J inside a base','good');save()});
  g.bus.on('city:basePulseEnd',()=>toast('Pulse ended'))
 }
 function update(dt){
  if(!enabled||!known.size)return;
  if(has('baths'))pulse.update(dt);
  if(!p.alive||p.mode!=='walk'||p.blocked||p.handsBusy&&!p.binoculars||g.state!=='playing'||
   g.mission.id!=='stairs'||!g.story.roaming||c.chapters?.running||c.chapters?.inside||g.metro?.active)return;
  if(p.binoculars&&has('stairs')&&g.input.pressed('thermal')&&!globalThis.document?.querySelector('#ui.map-open'))toggle();
  if(has('baths')&&!p.binoculars&&g.input.pressed('basePulse')&&!globalThis.document?.querySelector('#ui.map-open')){
   if(pulse.activate()){sound();toast('Base pulse · 24 m · 12 s');save()}
   else toast(pulse.left?'Pulse active':pulse.charge?'Enter a base to fire the pulse':'Recharge at a captured research bench')
  }
  if(has('rustaveli')&&p.binoculars&&g.input.pressed('throwRock')&&
    !globalThis.document?.querySelector('#ui.map-open'))c.decoy?.launch()
 }
 return {unlock,has,hint,gear,update,get thermal(){return thermal},jammed:pos=>has('baths')&&pulse.jammed(pos),
  snapshot:()=>({known:[...known],thermal,pulse:pulse.snapshot()}),
  restore(data){
   known.clear();thermal=data?.thermal!==false;
   for(const id of Object.keys(help))if(Array.isArray(data?.known)&&data.known.includes(id))known.add(id);
   // In early saves only the lab receipt existed. Capture alone is
   // independent of extraction. The walker is a physical vehicle whose
   // ignition accepts codes immediately at the vault.
   if(enabled)for(const s of c.bases.sites){
    if(s.state?.extracted||s.id==='mast'&&s.state?.taken)known.add(s.id)
   }
   pulse.restore(data?.pulse);
   if(has('baths'))for(const id of known)pulse.unlock(id)
  }}
}
