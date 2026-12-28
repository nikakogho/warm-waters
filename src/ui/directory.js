import {h} from './dom.js';

// One list for the paper map, compass and developer tools. Do not freeze a
// chapter marker at boot because new trips appear as the player returns.
export function destinations(g){
 const city=g.city,out=[];
 if(!city)return out;
 const add=(kind,mark,color,points)=>{
  for(const p of points||[])if(Number.isFinite(p.x)&&Number.isFinite(p.z))
   out.push({...p,kind,mark,color})
 };
 add('Story','★','#ffcb68',city.chapters?.locations);
 if(g.story.roaming&&g.mission.id==='baths'&&city.meetup)
  add('Story','★','#ffcb68',[city.meetup]);
 const task=city.activities?.target?.();
 if(task)add('Current request','!','#6bd7e6',[task]);
 if(g.story.roaming&&g.mission.id==='stairs'){
  const side=city.jobs.target()||city.home.target();
  if(side)add('Resistance','R','#ffcb68',[side])
 }
 add('Service','₾','#9adab1',city.shops?.locations);
 add('Notice board','!','#6bd7e6',city.activities?.locations);
 add('Funicular','F','#f7c7ae',city.funicular?.locations);
 add('Metro','M','#f38b7c',g.metro?.stops?.map(s=>({x:s.pos.x,z:s.pos.z,label:s.en})));
 return out
}

export function directory(g,board){
 let index=0,points=[],last='';
 const title=h('strong',{},'Street index'),list=h('div'),tip=h('small',{},'↑ ↓  Browse   ·   Enter  Pin');
 const pane=h('aside',{class:'street-index'},title,list,tip);
 board.append(pane);
 g.streetIndex=()=>destinations(g);
 const draw=()=>{
  points=destinations(g);pane.hidden=!points.length;
  index=Math.max(0,Math.min(index,points.length-1));
  const first=Math.max(0,Math.min(index-4,points.length-9));
  const rows=points.slice(first,first+9),p=g.player.pos,selected=points[index];
  if(!selected)return;
  const distance=q=>Math.round(Math.hypot(q.x-p.x,q.z-p.z));
  const sig=JSON.stringify([index,points.length,rows.map(q=>[q.label,distance(q)]),g.city.pin?.label]);
  if(sig===last)return;last=sig;
  title.textContent='Street index   '+(index+1)+' / '+points.length;
  list.replaceChildren(...rows.map(q=>{
   const tag=h('b',{},q.mark);tag.style.color=q.color;
   return h('div',{class:q===selected?'chosen':''},tag,h('span',{},q.label),h('small',{},distance(q)+' m'))
  }));
  tip.textContent='↑ ↓  Browse   ·   Enter  Pin'+(g.city.pin?'\nBackspace  Clear pin':'')
 };
 addEventListener('keydown',e=>{
  if(!board.classList.contains('on')||g.state!=='playing'||!points.length)return;
  if(!['ArrowUp','ArrowDown','Enter','Backspace'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='ArrowUp'||e.code==='ArrowDown')index=(index+points.length+(e.code==='ArrowUp'?-1:1))%points.length;
  else if(!e.repeat){
   if(e.code==='Backspace')g.city.pin=null;
   else{
    const {x,z,label}=points[index];g.city.pin={x,z,label};
    g.ui.toast('Pinned · '+label,'good')
   }
  }
  draw()
 },true);
 return {draw,get selected(){return points[index]}}
}
