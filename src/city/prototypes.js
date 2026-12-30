import {installBasePulse} from './base-pulse.js';

const help={
 baths:'J inside a base · Jam nearby defences for 12 s. Recharge at a captured research bench.',
 stairs:'B at night · Amber brackets mark visible people within 85 m.',
 liberty:'Stuck? Hold throttle, exit and hold E at the passenger door to winch clear.',
 rustaveli:'B then T · Send a decoy to the spot in your sights.',
 vera:'Hold E at a captured lab side bench · Pack one dressing for ₾18.',
 mast:'E behind the walker · Drive inside the base, ram or drop smoke.'
};
export function installPrototypes(g){
 const {city:c,player:p}=g,known=new Set(),pulse=installBasePulse(g);
 const enabled=!!g.world?.uptown?.survey&&!g.replayId;
 const has=id=>enabled&&known.has(id);
 const hint=id=>has(id)?help[id]:null;
 const toast=(s,k)=>g.ui?.toast?.(s,k);
 const save=()=>c.requestSave?.();
 const sound=()=>g.audio?.play?.('ui_confirm');
 function unlock(id){
  if(!enabled||known.has(id)||!Object.hasOwn(help,id))return false;
  known.add(id);
  if(known.has('baths'))for(const site of c.bases.sites)if(known.has(site.id))pulse.unlock(site.id);
  toast(hint(id),'good');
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
   g.mission.id!=='stairs'||!g.story.roaming||c.chapters?.running||g.metro?.active)return;
  if(has('baths')&&!p.binoculars&&g.input.pressed('basePulse')&&!globalThis.document?.querySelector('#ui.map-open')){
   if(pulse.activate()){sound();toast('Base pulse · 24 m · 12 s');save()}
   else toast(pulse.left?'Pulse active':pulse.charge?'Enter a base to fire the pulse':'Recharge at a captured research bench')
  }
  if(has('rustaveli')&&p.binoculars&&g.input.pressed('throwRock')&&
    !globalThis.document?.querySelector('#ui.map-open'))c.decoy?.launch()
 }
 return {unlock,has,hint,update,jammed:pos=>has('baths')&&pulse.jammed(pos),
  snapshot:()=>({known:[...known],pulse:pulse.snapshot()}),
  restore(data){
   known.clear();
   for(const id of Object.keys(help))if(Array.isArray(data?.known)&&data.known.includes(id))known.add(id);
   pulse.restore(data?.pulse)
  }}
}
