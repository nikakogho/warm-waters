import {routeToStop} from './directory.js';
import {h} from './dom.js';

export const gearCount=rows=>rows.filter(row=>row.known).length+' / '+rows.length;

// The simulation is paused. Refresh the readouts after a switch without
// moving keyboard focus, losing the scroll position or replaying the arch.
export function gearPanel(g,btn){
 const {city:c}=g,{prototypes}=c;
 const pinStatus=h('span',{role:'status'});
 const pinButtons=[];
 function pinButton(row){
  const target=gearTarget(g,row);
  if(!target)return;
  const b=btn('Pin '+target.label,null,()=>{
   const path=routeToStop(g,target);
   c.pin=target;c.footpath=path;
   for(const other of pinButtons)other.classList.toggle('pinned',other===b);
   pinStatus.textContent=' · Pinned '+target.label
  },'gear-switch');
  pinButtons.push(b);
  return b
 }
 const rows=prototypes.gear(),daily=c.dailyAnswer?.read();
 const cards=rows.map(row=>{
  const status=h('strong',{role:'status'},row.status);
  const hint=h('p',{},row.hint);
  const action=row.known&&row.action&&row.run&&btn(row.action,null,()=>{
   row.run();
   for(const next of prototypes.gear())cards.find(card=>card.id===next.id)?.update(next)
  },'gear-switch');
  if(action)action.setAttribute('aria-label',row.action+' · '+row.name);
  return {id:row.id,el:h('article',{class:row.known?'recovered':'locked'},
   h('h3',{},row.name),status,hint,action,pinButton(row)),
   update(next){
    row=next;status.textContent=row.status;hint.textContent=row.hint;
    if(action){
     action.firstChild.textContent=row.action;
     action.setAttribute('aria-label',row.action+' · '+row.name)
    }
   }}
 });
 return h('div',{class:'gear-list scroll',tabindex:0,'data-focus':true},
  h('p',{class:'gear-note'},gearCount(rows)+' recovered · Use in city free roam.',pinStatus,
   daily&&h('span',{style:'display:block;color:var(--saffron)'},daily.known?
    'Checkpoint · '+daily.answer+' until midnight':'Checkpoint · Tie a soldier who surrendered today.')),
  cards.map(card=>card.el))
}

// Use the same map pin as the street directory. A pin marks the physical
// walker or a captured lab, and never moves the player or creates supplies.
export function gearTarget(g,row){
 const c=g.city;
 if(!g.story.roaming||c.chapters?.running||c.chapters?.inside||g.metro?.active||c.bases?.active)return;
 if(row.id==='mast'&&row.known&&c.walker?.rear){
  const {x,z}=c.walker.rear;return {x,z,label:'Walker'}
 }
 if(!row.known||!['baths','vera'].includes(row.id))return;
 const p=g.player.pos,dist=q=>Math.hypot(q.x-p.x,q.z-p.z);
 const lab=c.bases.sites.filter(s=>s.captured&&(row.id!=='baths'||c.prototypes.has(s.id))).sort((a,b)=>dist(a.lab)-dist(b.lab))[0];
 if(!lab)return;
 const bench=row.id==='vera';
 const {x,z}=bench?[-1,1].map(side=>lab.at(side*19.25,-42,.1)).sort((a,b)=>dist(a)-dist(b))[0]:lab.lab;
 return {x,z,label:(bench?'Side bench':'Lab')+' · '+lab.label}
}
