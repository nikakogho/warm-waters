import {h} from './dom.js';
import {PRISON_STORIES} from '../city/prison-stories.js';
import {tunnelPlan} from '../city/site-tunnels.js';
import {DISTRICTS} from '../city/progression.js';

// Optional, player-requested solutions only. Keep in step with the two
// infiltration controllers. Never infer completion from a captured site.
const solutions={
 baths:['Pulse Lab',
  'Use the switchboard to divert calls for 45 seconds. A guard investigates. The gun stays live.',
  'Open the boiler return. Choose blue for steam when you open 01, or amber for steam as you approach the small gate with Soso. Either lets you unlock 01 quietly.'],
 stairs:['Night Optics',
  'Turn the valve to vent steam around the middle gate for 28 seconds. You still need to open the lock.',
  'Read Neli’s letter. At the blue bench, pull a pick from the shoe heel. Pick 01 slowly or use the amber bench to cut a quiet key.'],
 liberty:['Recovery Works',
  'Pull the levers to open both outer gates. A patrol investigates the small gate. The inner locks stay shut.',
  'Take the seal. File Irma in the amber departures ledger to bypass 01. Blue calls a guard and you’ll have to fetch the seal again.'],
 rustaveli:['Signal Range',
  'Wait until the search ends. Use the radio to send available patrols to the east fence. If nobody answers, wait for them to return to their rounds.',
  'Wind the stage motor. Cue noise in the east hall with blue or outside the main doors with amber. Both distract guards and let you unlock 01 quietly.'],
 vera:['Field Hospital',
  'When the yard is calm, ring the bell for the third officer. Wait by the west lab door, stow your weapon with 0 and hold E behind the officer to steal pass 3.',
  'Prime the irrigation system. Within 45 seconds open the feed at blue, then pressurise the latch at amber. If pressure drops, prime it again below.'],
 mast:['Walker Hangar',
  'Overload the vault lock and stay nearby. It blows loudly after 12 seconds. Expect a search. Take the codes in the vault to operate the walker in the yard.',
  'Disconnect the spare battery. Blue bypasses lock 01. Amber spends the battery on silencing the radio instead, so take the yard keys or force the lock.']
};
function approach(id,kind){
 const distance=Math.abs(tunnelPlan({id},kind).start[0]);
 return 'Face the main gate from outside. Follow the wall '+distance+' m left to the yellow ladder. E to grab, S down, W up. C to duck under pipes.'
}
const base='Before capture, climb into the workshop and hold E at the rear bench.';
const prison='Leave the yard keys. Stow your weapon (0). Out of combat, hold E at the orange cabinet below. Climb up and hold E at a bench.';
function disclosure(btn,title,steps){
 const body=h('div',{},steps.map(line=>h('p',{},line)));
 body.hidden=true;
 const label=h('small',{},'Reveal solution');
 const button=btn([title,label],null,()=>{
  body.hidden=!body.hidden;
  button.setAttribute('aria-expanded',String(!body.hidden));
  label.textContent=body.hidden?'Reveal solution':'Hide solution';
  if(!body.hidden)card.scrollIntoView?.({block:'nearest'})
 });
 button.setAttribute('aria-expanded','false');
 const card=h('article',{},button,body);
 return card
}
export function siteDossiers(btn){
 return h('div',{class:'dossiers scroll',tabindex:0,'data-focus':true},
  h('p',{},'Free roam after The Stairs · M opens the map. Cycle bases with B or prisons with I, then Enter to pin.'),
  Object.entries(solutions).map(([id,[name,action,rescue]])=>h('section',{},
   h('h3',{},DISTRICTS[id]),
   disclosure(btn,'Base · '+name,[approach(id,'base'),base,action,id==='mast'?'The codes work immediately.':'Take the prototype from the lab and leave on foot by a gate or the tunnel.']),
   disclosure(btn,'Prison · '+PRISON_STORIES[id].title,[approach(id,'prison'),prison,rescue,'Hold E at the back left cell (01), then lead '+PRISON_STORIES[id].name+' through a gate to safety.']))))
}
