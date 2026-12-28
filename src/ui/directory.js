import {landmarks,atlasPoint} from './atlas.js';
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
 let index=0,points=[],last='',focus=0,atlas=false;
 const title=h('strong',{},'Street index'),list=h('div'),tip=h('small',{},'↑ ↓  Browse   ·   Enter  Pin');
 const pane=h('aside',{class:'street-index'},title,list,tip);
 const legend=h('small',{class:'map-key'},'₾  Shops    !  Jobs    F  Funicular\n⛔  Military closure');
 const help=h('small',{class:'map-tools'},'K   Zoom   ·   J   Geography');
 const note=h('aside',{class:'street-index map-note'},h('strong',{},'Tbilisi'),h('p',{},'Real street locations and distances. The campaign shortens the route between districts.'),h('small',{},'J   Return to street map'));
 let region=-1;
 const regionTitle=h('strong'),distanceLabel=h('p');
 note.insertBefore(regionTitle,note.lastChild);note.insertBefore(distanceLabel,note.lastChild);
 note.lastChild.textContent='↑ ↓  Inspect landmarks\nK   Overview\nJ   Street map';
 note.hidden=true;
 pane.append(help,legend);board.append(pane,note);
 g.streetIndex=()=>destinations(g);
 const draw=()=>{
  note.hidden=!atlas;pane.hidden=atlas;
  if(atlas){
   const spot=landmarks[region];
   const [x,y]=spot?atlasPoint(spot[1],spot[2]):[0,0];
   const head=spot?spot[0]:'Overview';
   if(regionTitle.textContent!==head){
    regionTitle.textContent=head;
    distanceLabel.textContent=spot?Math.round(Math.hypot(x-3000,y-2800))+' m from the Royal Bath in a straight line.':''
   }
   return
  }
  points=destinations(g);pane.hidden=!points.length;
  help.textContent='K   '+['Zoom to stop','Zoom to player','Overview'][focus]+'   ·   J   Geography';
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
  if(atlas&&['ArrowUp','ArrowDown','KeyK'].includes(e.code)){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.code==='KeyK')region=-1;
   else if(e.code==='ArrowUp')region=region<=0?landmarks.length-1:region-1;
   else region=(region+1)%landmarks.length;
   draw();return
  }
  if(e.code==='KeyJ'||e.code==='KeyK'){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat){
    if(e.code==='KeyJ')atlas=!atlas;else focus=(focus+1)%3;
    board.classList.toggle('atlas',atlas);draw()
   }
   return
  }
  if(atlas||!['ArrowUp','ArrowDown','Enter','Backspace'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='ArrowUp'||e.code==='ArrowDown')index=(index+points.length+(e.code==='ArrowUp'?-1:1))%points.length;
  else if(!e.repeat){
   if(e.code==='Backspace')g.city.pin=null;
   else{
    const {x,z,label}=points[index];g.city.pin={x,z,label};
    // Compute only on request. This is a walking suggestion from the
    // current location, not an auto-steering or combat path.
    const dest=new g.THREE.Vector3(x,g.world.groundAt(x,z),z);
    g.city.footpath=g.nav.path(g.player.pos,dest,{maxNodes:180000,weight:1.4});
    g.ui.toast('Pinned · '+label,'good')
   }
  }
  draw()
 },true);
 return {draw,get region(){return region},get atlas(){return atlas},get focus(){return focus},
  reset(){region=-1;focus=0;atlas=false;board.classList.remove('atlas');note.hidden=true;last=''},
  get selected(){return points[index]}}
}
