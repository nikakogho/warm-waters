import {button} from './map-actions.js';
import {refusal,travel} from '../city/passage.js';
import {h} from './dom.js';
import {DISTRICTS} from '../city/war-plan.js';
import {trips,tripName,tripLabel} from '../city/trips.js';

// These are report pins for resistance sectors, not surveyed ward boundaries.
// Repeater approaches follow the actual play space in each layout.
const areas=[
 ['baths','Abanotubani',[0,0],[0,0]],
 ['stairs','Sololaki',[-383,-89],[-383,-89]],
 ['liberty','Freedom Square',[-300,-304]],
 ['rustaveli','Rustaveli',[-257,-413]],
 ['vera','Vera Park',[-338,-513]],
 ['mast','Mtatsminda',[-456,-320]]
];
const colors={occupied:'#ff9c80',contested:'#ffcf6c',liberated:'#77e3c8'};
export const cordons=['Vake','Saburtalo','Avlabari'];
// how many soldiers are in the streets there, in words
const manning=n=>n>1.15?'Streets full of soldiers':n>.8?'Heavily guarded':n>.5?'Thinned out':'Few soldiers left';
const WORDS={base:'Base',outpost:'Outposts',supply:'Supply dump',tower:'Signal mast',lockup:'Lockup',reserve:'Reserve',informant:'Informants'};
// Use the campaign's actual next departure. A district can be cleared
// militarily several chapters before its story becomes available.
function chapterReport(g,id,war){
 const index=trips.findIndex(t=>t.id===DISTRICTS[id]?.main),trip=trips[index];
 if(!trip)return {};
 const title=tripName(trip),nextId=g.city.chapters?.nextId;
 if(war.main||war.lockedForce!=null)return {title};
 const next=trips.findIndex(t=>t.id===nextId);
 if(next<0){
  if(g.mission?.id==='stairs'&&!g.story?.roaming)
   return {title,hint:'First finish '+tripName(g.mission)+' in Sololaki'};
  return {title}
 }
 const where=tripLabel(trips[next],true);
 if(next===index)return {title,hint:title+' · '+where};
 if(next>index)return {title};
 const first=tripName(trips[next]);
 const hint=next===index-1?'Finish '+first+' to unlock '+title+'.':title+' opens after '+tripName(trips[index-1])+'. Next up · '+first;
 return {title,hint:hint+'\n'+where}
}
// the list under a district: what it takes, then what helps
export function warLines(q){
 if(!q.war)return [];
 const {kinds,main,left,lockedForce}=q.war,row=([k,v])=>(v.done===v.all?'✓ ':'· ')+WORDS[k]+(v.all>1?' '+v.done+' / '+v.all:'');
 const list=Object.entries(kinds),need=list.filter(([k])=>k==='base'||k==='outpost').map(row),extra=list.filter(([k])=>k!=='base'&&k!=='outpost').map(row);
 const pressure=main?'':lockedForce!=null?' · '+lockedForce.toFixed(1)+'× locked':
  left<.08?'':' · about '+(1+left).toFixed(1)+'× the men';
 return [['To free it',[...need,(main?'✓ ':'· ')+(q.chapter?.title||'Main mission')+pressure]],['Weakens them',extra],[q.men,[]]]
}
export function sectorReports(g){
 const u=g.world.uptown,api=g.city.territories;
 if(!api)return [];
 return areas.map(([id,label,compact,old],i)=>{
  const {state,objective,war}=api.status(id);
  const [x,z]=u.survey?(old||u.relays[i-2]):compact;
  return {id,label,x,z,state,objective,color:colors[state],...(war&&{war,chapter:chapterReport(g,id,war),men:manning(g.city.war.density(id))})}
 })
}
export function districtPanel(g,board,act=()=>{}){
 let selected=-1,rows=[],last='',confirm=false,error='';
 const ticket=h('p');ticket.style.color='#ffcc80';
 const list=h('section'),details=h('section',{class:'sector-detail'}),panel=h('aside',{class:'district-list'},
  h('strong',{},'District control'),list,details,
  h('strong',{class:'closed-title'},'Army cordon'),
  h('div',{class:'blocked'},cordons.join('  ·  ')),
  h('small',{},'Routes sealed by the occupation. No civilian passage.')
 );
 const chapter=h('p',{class:'crew-report'});chapter.hidden=true;
 const couriers=h('p',{class:'crew-report'});couriers.hidden=true;
 const controls=h('nav',{class:'map-buttons'});
 const travelButton=button('Request lift',()=>act('Enter'),'map-travel');
 const back=button('↑  Street index',()=>act('ArrowUp'),'map-back');
 function select(id){
  const i=rows.findIndex(q=>q.id===id);
  if(i<0)return false;
  selected=i;confirm=false;error='';refresh(false);return true
 }
 const guide=h('aside',{class:'street-index map-note control-guide'},
  h('strong',{},'District report'),
  back,ticket,travelButton,chapter,couriers,
  h('p',{},g.world?.uptown?.survey?'A district is free when its base, every outpost and its main mission are done, in any order. Weaken the army first for fewer guards. Their number locks when you start the mission.':'In occupied areas, break line of sight and stay hidden to stop reinforcements.'),
  h('p',{},'Liberation stops new local patrols. Remaining garrisons and passing troops are still hostile.'),
  controls);
 guide.hidden=true;board.append(guide);
 const key=h('small',{class:'sector-toggle'});
 panel.append(key);board.append(panel);
 function refresh(atlas){
  panel.hidden=atlas||!g.city.territories;
  guide.hidden=panel.hidden||selected<0;
  if(panel.hidden)return;
  const next=sectorReports(g);
  if(selected>=0){
   const hint=next[selected].chapter?.hint||'';
   chapter.hidden=!hint;if(chapter.textContent!==hint)chapter.textContent=hint;
   const field=g.mission?.id==='stairs'&&g.story?.roaming&&g.city.resistance?.report?.(next[selected].id);
   couriers.hidden=!field;
   if(field){
    const info='Local resistance\nCrews '+field.crews+' · Tools '+field.tools+' · Intel '+field.intel+(field.jammed?'\nEnemy radio jammed':'');
    if(couriers.textContent!==info)couriers.textContent=info
   }
  }
  const deny=selected>=0?refusal(g,next[selected].id):'';
  if(deny)confirm=false;
  travelButton.disabled=!!deny;
  const travelLabel=deny?'Travel unavailable':confirm?'Enter  Confirm lift':'Enter  Request lift';
  if(travelButton.textContent!==travelLabel)travelButton.textContent=travelLabel;
  const message=deny||error||(confirm?'Travel to '+next[selected].label+'?':'');
  if(ticket.textContent!==message)ticket.textContent=message;
  const sig=selected+'|'+next.map(q=>q.state+q.objective+JSON.stringify(q.war||'')+(q.chapter?.hint||'')).join('|');
  if(sig===last)return;
  rows=next;last=sig;
  list.replaceChildren(...rows.map(({label,color,state},i)=>{
   const value=h('b',{},state);value.style.color=color;
   return button([h('span',{},label),value],()=>select(rows[i].id),'sector-row'+(i===selected?' chosen':''))
  }));
  details.replaceChildren();details.hidden=selected<0;
  if(selected>=0){
   const q=rows[selected];
   if(q.war)for(const [head,list] of warLines(q))details.append(h('b',{},head),...list.map(t=>{const p=h('p',{class:'war-line'},t);if(t[0]==='✓')p.style.color=colors.liberated;return p}));
   else details.append(h('b',{},q.state==='liberated'?q.label:'Remaining work'),h('p',{},q.objective));
  }
  key.textContent=selected<0?'← →   Inspect districts':'← →   Change district\n↑ ↓   Street index'
 }
 return {
  shortcuts(local,story){
   const sig=String(local)+story;
   if(controls._sig===sig)return;
   controls._sig=sig;
   controls.replaceChildren(...[
    local&&button('O  Local operations',()=>act('KeyO'),'map-operations'),
    story&&button('S  Pin next story',()=>act('KeyS')),
    button('J  Geography',()=>act('KeyJ'),'map-atlas')
   ].filter(Boolean))
  },
  select,
  refresh,book(){
   const q=rows[selected];
   if(!q||refusal(g,q.id))return;
   if(!confirm){confirm=true;error='';return}
   confirm=false;error=travel(g,q.id);
   if(!error)g.ui.toast('Arrived · '+q.label,'good')
  },reset(){confirm=false;error='';selected=-1;guide.hidden=true},
  step(delta){
   confirm=false;error='';
   if(!rows.length)return;
   selected=selected<0?(delta>0?0:rows.length-1):(selected+delta+rows.length)%rows.length
  },
  get active(){return selected>=0},get rows(){return rows},get index(){return selected}
 }
}

// Move callouts into clear space and leave the playable road network visible.
// Red edge labels point outward, and are deliberately not routable stops.
export function controlLayer(g,report,w,h,k,view,u,font,hit){
 g.save();
 g.fillStyle='#101c2590';g.fillRect(-w/2,-h/2,w,h);
 g.lineJoin=g.lineCap='round';g.textBaseline='middle';g.textAlign='center';
 const compact=view.w<1000;
 const callouts=[[.35,.263],[-.04,.32],[.27,compact ? .068 : .135],[.11,-.11],[-.025,-.36],[-.32,compact ? .065 : .16]];
 for(const [i,r] of report.rows.entries()){
  const [a,b]=callouts[i],x=(r.x-view.x)*k,y=(r.z-view.z)*k;
  const active=i===report.index;
  const cx=w*a,cy=h*b;
  g.strokeStyle=r.color;g.lineWidth=u*(active?.19:.1);
  g.beginPath();g.moveTo(cx,cy);g.lineTo(x,y);g.stroke();
  g.beginPath();g.arc(x,y,u*(active?.57:.38),0,Math.PI*2);g.fillStyle=r.color;g.fill();
  g.strokeStyle='#152226';g.lineWidth=u*.1;g.stroke();
  g.font='bold '+u*.92+'px '+font;
  const width=Math.max(g.measureText(r.label).width+u*1.6,7*u);
  hit?.(r,cx,cy,width,2.7*u);
  g.beginPath();g.roundRect(cx-width/2,cy-u*1.35,width,2.7*u,u*.28);
  g.fillStyle=active?'#28464a':'#102124';g.fill();
  g.strokeStyle=active?'#fff1d0':r.color;g.lineWidth=u*(active?.16:.06);g.stroke();
  g.fillStyle='#fff2dc';g.fillText(r.label,cx,cy-.43*u);
  g.font='bold '+u*.73+'px '+font;g.fillStyle=r.color;g.fillText(r.state.toUpperCase(),cx,cy+.54*u)
 }
 g.font='bold '+u*.77+'px '+font;
 for(const [i,[a,b,arrow]] of [[-.38,-.16,'←'],[-.28,-.45,'↖'],[.365,-.015,'→']].entries()){
  const text=arrow+'  '+cordons[i],x=w*a,y=h*b,width=g.measureText(text).width+u*1.8;
  g.fillStyle='#482223';g.fillRect(x-width/2,y-.75*u,width,u*1.5);
  g.fillStyle='#ffb49e';g.fillText(text,x,y)
 }
 g.restore()
}
