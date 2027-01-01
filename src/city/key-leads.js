import {gap,keyOptions} from './key-state.js';
import {SITE} from './key-site.js';

const pin=([x,z],secondKey,label,summary)=>({x,z,secondKey,label,status:'The Second Key',summary});
const steps={
 publish:'Use E at the red stand to publish instead of taking custody. This ends the appointment.',
 recall:'Use E at the dispatch radio to hold the officer for review. You can still publish.',
 take:'Use E beside the officer. Stay close on foot and bring him to the contact.',
 return:'Sign at the brass keys. The couple get a car and the other claims stay open.',
 hearing:'Sign at the paper forms. Every driver gets a hearing and the couple walk home.'
};
export function keyStops(s,paired){
 const lead=s.dead?'A lieutenant died over a wedding car.':s.car!=='ok'?'The wedding car is gone.':
  'A colonel’s son took a red wedding coupé'+(s.escort==='ok'?' with an armed escort.':'.');
 if(!s.read)return [{...pin(SITE.desk,'read','The Second Key · Wedding hire',
  lead+' Rustaveli hire desk · 0 to stow. Read the driver’s copy with E.'),
  status:paired&&!s.dead?'Dispatch available':'Publication only'}];
 if(s.phase==='custody')return [
  pin(SITE.contact,'deliver','Bring the officer alive','Walk with the officer. Press E at the contact when you both arrive.'),
  pin(s.foot,'escort','Lt Sokolov','Stay within nine metres on foot. Return to him if you get separated.')];
 const markers=keyOptions(s,SITE,paired).map(o=>pin(o.at,o.id,o.label,steps[o.id]));
 if(s.phase==='drive')markers.push(pin(SITE.stop,'wait',s.requested?'Dispatch review · Next lap':'Publish at the next appointment',
  s.requested?'Wait beside the kerb for the lieutenant to get out.':'Wait for the car to stop. Use E at the red stand during the visit.'));
 return markers
}

// Waypoints set before action IDs only had a label and a street position.
// Never infer ownership from the letter K, or remove player street pins.
const legacy=new Set(['The Second Key · Wedding hire','In Person','Bring the officer alive','Lt Sokolov',
 'Dispatch review · Next lap','Publish at the next appointment']);
for(const phase of ['visit','recalled','exchange'])for(const car of ['ok','wrecked'])
 for(const o of keyOptions({phase,car,read:true,foot:SITE.contact},SITE,true))legacy.add(o.label);
export function reconcileKeyPin(city,locations){
 const q=city.pin;
 if(!q||q.custom||!q.secondKey&&!legacy.has(q.label))return;
 const match=locations().find(m=>(q.secondKey?m.secondKey===q.secondKey:m.label===q.label)&&gap([q.x,q.z],[m.x,m.z])<2);
 if(match){q.secondKey=match.secondKey;q.label=match.label;return}
 city.pin=null;city.footpath=null
}

export function keyPreview(s,finished){
 if(!finished)return [{...pin(SITE.desk,null,'The Second Key','A colonel’s son has taken a wedding car. Finish One More Turn at Mtatsminda to investigate on Rustaveli.'),status:'After One More Turn',locked:true}];
 if(s.read&&!s.outcome)return [];
 if(!s.outcome||s.after<8)return [{...pin(SITE.contact,null,'In Person',s.outcome?
  'The contact will be ready shortly. Return on foot with your weapon stowed.':
  'Resolve The Second Key by publication or agreement. The contact will offer a separate contract.'),
  status:s.outcome?'Contact pending':'After The Second Key',locked:true}];
 return []
}

export function keyNotices(g,s,available){
 let quiet=0;
 return dt=>{
  const stage=s.outcome?2:1;
  if(s.notified>=stage||stage===1&&s.read||stage===2&&(s.after<8||s.review.accepted)){
   quiet=0;return
  }
  const p=g.player;
  if(g.state!=='playing'||!p.alive||!p.grounded||p.mode!=='walk'||p.handsBusy||g.input?.mapped||
   g.ai?.alert!=='calm'||g.city.occupation?.wanted||g.ui.coversGuide||g.city.pin||!available()){
   quiet=0;return
  }
  if((quiet+=dt)<2)return;
  quiet=0;s.notified=stage;
  g.ui.toast((stage===1?'The Second Key · Wedding hire':'In Person · Return to the contact')+' · M → Story & jobs');
  g.city.requestSave?.()
 }
}
