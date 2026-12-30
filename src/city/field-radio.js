// Written intercepts only. The simulation owns every fact, marker and timer.
// Pending reports are disposable, including when changing layout or reloading.
import {h} from '../ui/dom.js';

const MAJOR='Granit  /  Major Belsky', NET='Resistance  /  Lela';
const interrupt=new Set(['jam','halt','ambush','snag','abort']);
const reports={
 depot:['Leave the lorry on its run. I can’t put another man aboard at the depot.',
  'Our people have the depot. A truck already on the road can still unload.'],
 radio:['If the car is late, please put the time of your call in the margin.',
  'The signals station is ours. It’ll take them longer to send a car.'],
 barracks:['One replacement per stop, please. There’s room on the form for two.',
  'One man a stop now. Listen for the truck coming round a second time.'],
 prison:['Check the visitors’ book, please. Someone has been copying it.',
  'Prison transfers, dates, drivers. We’ve sent the lists to every district.'],
 fuel:['Gently on the accelerator, gentlemen. The fuel yard isn’t answering.',
  'The trucks are saving fuel. You can catch them on the bends.']
};

// Reuse the notification stack so the map and menus hide the card too.
// The usual subtitle stream stays free for voiced lines and instructions.
function receiver(){
 const root=globalThis.document?.getElementById('ui');
 const host=root?.querySelector('.toasts'),subs=root?.querySelector('.subs');
 let card;
 return {
  busy:()=>root?.matches('.cine,.menu-open,.map-open')||!!subs?.firstChild||
   !!root?.querySelector('.cardline.on,.note.on,.field-hint:not([hidden])'),
  clear(){card?.remove();card=null},
  show({speaker,text}){
   if(!host)return;
   const callsign=h('b',{style:'color:var(--k);font-size:.78rem;letter-spacing:.07em;text-transform:uppercase'},speaker);
   card=h('div',{class:'toast field-radio '+(speaker===MAJOR?'warn':'good'),
    style:'display:grid;gap:.23rem;max-width:min(23rem,38vw);padding:.7rem .95rem;font-weight:400'},
    callsign,h('span',{},text));
   host.append(card)
  }
 }
}

export function installFieldRadio(g,view=receiver()){
 const {bus,city}=g;
 let now=0,next=0,poll=0,end=0,live=null;
 const queue=[];
 function tuned(){
  return g.state==='playing'&&g.story?.roaming&&!city.reloading&&!city.chapters?.inside&&
   !city.chapters?.kitchen?.running&&!g.metro?.active&&!city.funicular?.active&&g.player?.mode!=='scene'
 }
 function silence(){if(live){view.clear();live=null}}
 function reset(){queue.length=0;silence();now=next=poll=0}
 function cancel(key){
  if(live?.key===key)silence();
  const i=queue.findIndex(q=>q.key===key);
  if(i>=0)queue.splice(i,1)
 }
 function send(key,speaker,text,rank=1,ttl=23){
  if(!text||!tuned())return;
  if(live?.key===key&&live.text===text)return;
  cancel(key);
  queue.push({key,speaker,text,rank,until:now+ttl});
  queue.sort((a,b)=>b.rank-a.rank);
  if(queue.length>4)queue.pop();
  poll=0
 }
 bus.on('reset',reset);
 bus.on('state',({state})=>{if(state!=='playing')silence()});
 function fort(id,taken){
  const closed=city.forts?.offline?.('depot');
  let text=reports[id]?.[Number(taken)];
  // Check at capture. A later conversation already lets him read the ledger.
  if(id==='prison'&&taken&&city.war?.done?.('stairs-informant'))
   text='Gigo signed for his coat before the transfer. I’ll tell his brother.';
  // Do not promise a second trip if the other installation is down.
  if(id==='barracks'&&closed)text=taken?
   'We have the garrison. With the depot out, they can’t send fresh replacements at all.':
   'The reserve list has burnt. Please tell me you kept a copy at the depot.';
  if(id==='depot')cancel('barracks');
  send(id,taken?NET:MAJOR,text,taken?3:2,40)
 }
 bus.on('city:fortSabotaged',({id})=>fort(id,false));
 bus.on('city:fortCaptured',({id})=>fort(id,true));
 bus.on('city:resistance',({kind,district,text,urgent})=>{
  if(urgent)return;
  const fast=interrupt.has(kind);
  if(kind==='snag'||kind==='abort')cancel('halt');
  send(kind==='halt'||kind==='ambush'?'halt':'cell-'+district,NET,text,fast?4:2,fast?1:16)
 });
 bus.on('city:reliefSent',({manifest})=>{
  if(manifest?.length)send('lorry',MAJOR,manifest.length===1?
   'One passenger. Please don’t sign for the empty seat.':
   'Two men on the lorry. Kindly sign for them when they step down.')
 });
 bus.on('city:repairDetail',({label,id})=>send('repair-'+id,NET,label+' · One of the replacements has spare wire. Break the box to keep it quiet.',3,16));
 bus.on('city:alarmRestored',({label,id})=>send('repair-'+id,NET,label+' · Their alarm is working again.',3,14));
 bus.on('city:reliefLanded',()=>{cancel('lorry');cancel('halt')});
 bus.on('city:reliefLost',({lost})=>{
  cancel('lorry');cancel('halt');
  if(lost?.length)send('loss',MAJOR,lost.length===1?
   'He was still aboard? Then put his name on my copy, please.':
   'Both men were still aboard. I’ll need two envelopes, please.',2)
 });
 bus.on('city:shift',({night})=>send('watch',NET,night?
  'They’re changing the night watch. Check which pavement the sentry walks now.':
  'Morning shift. Take another look before you cross the road.',1,12));
 bus.on('city:postWithdrawn',()=>send('withdrawal',MAJOR,
  'Bring the barrier back, please. The post has closed. We still own the barrier.'));
 function update(dt){
  if(!(dt>0))return;
  now+=dt;
  if(!live&&!queue.length)return;
  if(!tuned()){reset();return}
  if((poll-=dt)>0)return;
  poll=.2;
  while(queue[0]?.until<now)queue.shift();
  const head=queue[0];
  if(live&&(now>=end||head?.rank>live.rank))silence();
  if(!live&&!head)return;
  if(g.voice?.live||view.busy()){silence();return}
  const fast=head?.rank===4;
  if(live||!head||!fast&&(now<next||g.ui?.coversGuide||g.weapons?.aiming||g.player?.binoculars))return;
  live=queue.shift();
  // The convoy can reach the kerb between capture and the end of a dialogue.
  if(live.key==='depot'&&live.speaker===NET&&city.posts?.delivery?.())
   live.text='We have the depot. The last load got out. Watch for the lorry.';
  end=now+Math.min(6.4,3+live.text.length*.037);
  next=now+13;
  view.show(live)
 }
 return {update,restore:reset}
}
