import {districtAt} from '../city/occupation.js';
import {escapeRoutes} from '../city/escape-routes.js';
import {operations,localOperation} from './operations-map.js';
import {districtPanel} from './district-map.js';
import {landmarks,atlasPoint} from './atlas.js';
import {h} from './dom.js';

// One list for the paper map, compass and developer tools. Do not freeze a
// chapter marker at boot because new trips appear as the player returns.
export function destinations(g,field=true){
 const city=g.city,out=[];
 if(!city)return out;
 const survey=g.world?.uptown?.survey;
 if(survey)out.push(...(city.surveyStops||[]).map(({x,z,label},i)=>({
  x,z,label:label==='Rustaveli Metro'?'Rustaveli Square':label,kind:'Route',mark:String(i+1),color:'#9ae9d7'
 })));
 const add=(kind,mark,color,points)=>{
  for(const p of points||[])if(Number.isFinite(p.x)&&Number.isFinite(p.z))
   out.push({...p,kind,mark,color})
 };
 add('Story','★','#ffcb68',city.chapters?.locations);
 add('Search order','D','#ffe199',city.deadLetter?.locations);
 add('Extraction','C','#92e1cc',city.extraction?.locations);
 add('Family','O','#ffce87',city.fatherRide?.locations);
 add('Courier','▣','#ffda55',city.smuggling?.locations);
 add('Infiltration','★','#a0e6dc',city.guestbook?.locations);
 add('Infiltration','★','#ffcf63',city.readingRoom?.locations);
 add('Free press','P',city.press?.liberated?'#7ee5bf':'#ffad80',city.press?.locations);
 if(survey)for(const q of city.bases?.locations||[])
  add('Research base','▲',q.status==='Captured'?'#96dfb9':'#ff9070',[{...q,base:q.id}]);
 if(survey)for(const q of city.prisons?.locations||[])
  add('Prison','▥',q.status==='Rescued'?'#96dfb9':'#ffd185',[{...q,prison:q.id}]);
 const paths=escapeRoutes(g);
 if(survey&&!g.replayId&&g.story.roaming&&g.mission?.id==='stairs'){
  const open=['collector-card','collector-oneway'].some(id=>city.tunnels?.isOpen(id));
  for(const {id,district,pos} of g.world.uptown.subsurface?.mouths||[]){
   if(id==='clinic-vera'){
    const brief=city.clinic?.locations?.[0];
    add('Foot escape','↘','#9ae9d7',[{x:pos.x,z:pos.z-1,label:'Vera · West Clinic',status:brief?.status||'Underground',
     summary:'Stairs into the basement of the disused hospital. Its hall leads on to the long gallery to Rustaveli.'}]);
    continue
   }
   if(id?.startsWith('pump-')){
    const low=id==='pump-lower',brief=city.pumpHouse?.locations?.[0],shut=low&&!city.chapters?.finished?.('cups');
    add('Foot escape','↘','#9ae9d7',[{x:pos.x,z:pos.z+(low?-1:1),label:(low?'Betlemi road':'Sololaki, below the yard')+' · Pump House',
     status:shut?'Shut':brief?.status||'Underground',
     summary:shut?'These stairs are chained shut below until Two Cups is over.':
      'Stairs into the old Betlemi water works. The tunnel goes on to '+(low?'the bend below the detention yard':'the Betlemi road')+' and to the Lermontov stairs.'}]);
    continue
   }
   if(id?.startsWith('relay-')){
    const west=district==='rustaveli',brief=city.relay?.locations?.[0];
    add('Foot escape','↘','#9ae9d7',[{x:pos.x,z:pos.z+(west?-1:1),
     label:(west?'Rustaveli':'Freedom Square')+' · Relay No. 6',
     status:brief?.status||'Underground',
     summary:west?'The west tunnel enters the exchange directly. Look for the clinic records.':
      'Use the Recovery Works pass at the east reader or blast the south door on the red branch.'}]);
    continue
   }
   const north=district==='liberty';
   add('Foot escape','↘','#9ae9d7',[{x:pos.x,z:pos.z+(north?-1:1),
    label:(north?'Freedom Square':'Sololaki')+' · Service stairs',
    status:open?'Tunnel open':'Underground',
    summary:open?'Cross on foot to '+(north?'Sololaki':'Freedom Square')+'.':
     north?'Unbolt the north passage from this side, or use a Recovery Works pass to the south.':
     'South passage needs a Recovery Works pass. The north bolt opens from Freedom Square.'}])
  }
 }
 add('Foot escape','↗','#ffd271',paths.filter(q=>!q.passage));
 add('Scouted','◇','#a0e6dc',city.hotelRecon?.locations);
 if(g.story.roaming&&g.mission.id==='baths'&&city.meetup)
  add('Story','★','#ffcb68',[city.meetup]);
 const task=city.activities?.target?.();
 if(task)add('Current request','!','#6bd7e6',[task]);
 add('Bonus route','↗','#ffd271',paths.filter(q=>q.passage));
 const waiting=city.lastCall?.locations;
 if(waiting?.length)add('Captive','+','#ffe4a6',waiting);
 else{
  const lead=city.activities?.lead?.();
  if(lead)add('Neighbour tip','?','#e4cfa3',[lead])
 }
 if(g.story.roaming&&g.mission.id==='stairs'){
  const side=city.jobs.target()||city.home.target();
  if(side)add('Resistance','R','#ffcb68',[side])
 }
 add('Service','₾','#9adab1',city.shops?.locations);
 add('Service','₾','#9adab1',city.guestbook?.lodging);
 add('Courtyard','◇','#f3c38a',city.spareKey?.locations);
 add('Courtyard','◇','#f3c38a',city.pictureShow?.locations);
 add('Sparring','G','#efa364',city.boxing?.locations);
 add('Notice board','!','#6bd7e6',city.activities?.locations);
 if(city.residents?.table)add('Vera Park','N','#f6ce87',[city.residents.table]);
 add('Street power','ϟ','#ffcb68',city.grid?.locations);
 if(survey){
  const caches=city.caches;
  for(const stop of laneStops(g.world.uptown)){
   const stash=caches?.spots?.find(s=>s.label===stop.label);
   if(stash&&caches.known(stash)&&!city.progression.claimed(stash.key))
    add('Cache','◆','#f2c267',[{x:stash.x,z:stash.z,label:(g.world.uptown.streetName?.(stash.x,stash.z)||stop.label)+' · Cache'}]);
   else add('Side street','↳','#aad8f3',[stop])
  }
 }
 if(survey&&field)for(const k of g.vehicles?.cars||[]){
  const name=k.id==='seized-boulevard-apc'?'Captured carrier':k.id==='seized-boulevard-truck'?'Captured army truck':'';
  if(!name||k===g.vehicles.mine||k.wreck||k.burning||k.body.speed>.55)continue;
  const {x,z}=k.body.pos;
  add('Parked','P','#83dcde',[{x,z,label:name,parked:k.id}])
 }
 add('Funicular','F','#f7c7ae',city.funicular?.locations);
 add('Metro','M','#f38b7c',g.metro?.stops?.map(s=>({x:s.pos.x,z:s.pos.z,label:s.en})));
 if(survey&&field)out.push(...operations(city,g.mission?.id==='stairs'&&!!g.story?.roaming,g.player?.pos?districtAt(g.player.pos,true):''));
 const truck=city.dispatchIntel?.marker;
 if(truck){
  add('Convoy','T','#ff9563',[truck]);
  if(city.dispatchIntel.drop)add('Drop','↓','#ffbc75',[city.dispatchIntel.drop])
 }
 const parcel=city.seizures?.marker;
 if(parcel)add('Seizure','▣','#ffda55',[parcel]);
 return out
}

const laneCache=new WeakMap();
function laneStops(u){
 if(!u.lanes)return [];
 if(!laneCache.has(u.lanes))laneCache.set(u.lanes,u.lanes.map(({label,points,names})=>{
  // Use the longest named stretch so a side street pin never lands
  // around the corner on a different road.
  const stem=label.replace(/ South$/,'');
  let [x,z]=points[Math.floor(points.length/2)],span=0;
  for(let i=0;i<names?.length;i++)if(names[i].includes(stem)){
   const [a,b]=points[i],[u,v]=points[i+1],d=Math.hypot(a-u,b-v);
   if(d>span){span=d;x=(a+u)/2;z=(b+v)/2}
  }
  return {x,z,label}
 }));
 return laneCache.get(u.lanes)
}
export function directory(g,board){
 const report=districtPanel(g,board);
 const survey=g.world?.uptown?.survey;
 // The map and street call boxes use the same route at the time of request.
 function pin({x,z,label,transport,dropFor,incident,escape,parcel,request,crewTip,detained,passage,cargo,fatherRide,deadLetter,readingRoom,extraction,detour,parked,prison,base}){
  if(parcel!=null){
   // The carrier may have moved or been intercepted since the last map draw.
   const live=g.city.seizures?.marker;
   if(live?.parcel!==parcel)return;
   g.city.pin={x:live.x,z:live.z,label:live.label,parcel};
   g.city.footpath=null;
   g.ui.toast('Tracking · '+live.label,'good');return
  }
  if(transport!=null){
   const live=g.city.dispatchIntel?.marker;
   if(live?.transport!==transport)return;
   g.city.pin={...live};g.city.footpath=null;
   g.ui.toast('Tracking · '+live.label,'good');return
  }
  if(dropFor!=null&&g.city.dispatchIntel?.drop?.dropFor!==dropFor)return;
  g.city.pin={x,z,label};
  if(dropFor!=null)g.city.pin.dropFor=dropFor;
  if(prison)g.city.pin.prison=prison;
  if(base)g.city.pin.base=base;
  if(parked)g.city.pin.parked=parked;
  if(request)g.city.pin.request=request;
  if(cargo)g.city.pin.cargo=true;
  if(deadLetter)g.city.pin.deadLetter=true;
  if(readingRoom)g.city.pin.readingRoom=true;
  if(extraction)g.city.pin.extraction=true;
  if(detour)g.city.pin.detour=true;
  if(fatherRide)g.city.pin.fatherRide=true;
  if(passage)g.city.pin.passage=true;
  if(crewTip)g.city.pin.crewTip=crewTip;
  if(detained)g.city.pin.detained=detained;
  if(incident!=null)g.city.pin.incident=incident;
  if(survey)g.city.footpath=routeToStop(g,g.city.pin);
  else{
   const dest=new g.THREE.Vector3(x,g.world.groundAt(x,z),z);
   g.city.footpath=g.nav.path(g.player.pos,dest,{maxNodes:180000,weight:1.4})
  }
  if(escape){
   g.city.pin.escape=escape;
   if(!survey||!onSummit(g))g.city.footpath=[...(g.city.footpath||[]),...escape];
   g.ui.toast('On foot · Entrance first, then the far exit','good');return
  }
  g.ui.toast('Pinned · '+label,'good')
 }
 g.bus.on('city:directions',pin);
 const clearParking=({id})=>{
  if(id&&g.city?.pin?.parked===id){g.city.pin=null;g.city.footpath=null}
 };
 g.bus.on('vehicle:enter',clearParking);
 g.bus.on('vehicle:destroyed',clearParking);
 if(survey){
  const resume=()=>{
   const goal=g.city.pin;
   if(!goal||goal.transport!=null||goal.parcel!=null)return;
   g.city.footpath=routeToStop(g,goal);
   if(goal.escape&&!onSummit(g))g.city.footpath.push(...goal.escape)
  };
  g.bus.on('funicular:arrive',resume);
  g.bus.on('summit:land',resume)
 }
 let returning=null,local=-1,hasStory=false;
 const lookup=kind=>points.findIndex(q=>q.kind===kind);
 let index=0,points=[],last='',focus=0,atlas=false,field=false,street=0;
 const title=h('strong',{},'Street index'),list=h('div'),tip=h('small',{},'↑ ↓  Browse   ·   Enter  Pin');
 const status=h('b'),brief=h('p',{class:'field-brief'},status,h('span'));
 brief.hidden=true;
 const pane=h('aside',{class:'street-index'},title,list,brief,tip);
 const legend=h('small',{class:'map-key'},'₾  Shops    !  Jobs    F  Funicular\n⛔  Military closure');
 const help=h('small',{class:'map-tools'},'K   Zoom   ·   J   Geography');
 const note=h('aside',{class:'street-index map-note'},h('strong',{},'Tbilisi'),h('p',{},'Real street locations and distances. The campaign shortens the route between districts.'),h('small',{},'J   Return to street map'));
 if(survey){
  legend.textContent='Teal   Main roads\nBlue   Side streets\nGold   Pinned route\n₾  Shops    !  Jobs    ϟ  Power';
  note.querySelector('p').textContent='Inspect the wider city. Return to the street map for the open roads and your current position.'
 }
 let region=-1;
 const regionTitle=h('strong'),distanceLabel=h('p');
 note.insertBefore(regionTitle,note.lastChild);note.insertBefore(distanceLabel,note.lastChild);
 note.lastChild.textContent='↑ ↓  Inspect landmarks\nK   Overview\nJ   Street map';
 note.hidden=true;
 pane.append(help,legend);board.append(pane,note);
 g.streetIndex=()=>destinations(g);
 const draw=()=>{
  report.refresh(atlas);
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
  const all=destinations(g),ops=all.filter(q=>q.site||q.incident);
  if(!ops.length)field=false;
  hasStory=all.some(q=>q.kind==='Story');
  local=report.active&&g.mission.id==='stairs'&&g.story.roaming?
   localOperation(ops,report.rows[report.index]?.id,g.player.pos,g.city.war):-1;
  if(report.active)report.shortcuts(local>=0,hasStory);
  points=field?ops:all;pane.hidden=!points.length||report.active;
  const tools='K   '+['Zoom to stop','Zoom to player','Overview'][focus]+'   ·   J   Geography'+(ops.length?'\nO   '+(field?'Street index':'Operations')+(field?'':ops.some(q=>q.incident)?'  ·  LIVE':''):'');
  if(help.textContent!==tools)help.textContent=tools;
  index=Math.max(0,Math.min(index,points.length-1));
  const active=points[index]?.request;
  const job=active&&g.city.activities?.summary?.();
  if(returning!==active)returning=null;
  const rescue=lookup('Captive')>=0,lead=lookup('Neighbour tip')>=0,shortcutsKnown=lookup('Foot escape')>=0;
  const count=job||points[index]?.cargo||points[index]?.prison||points[index]?.base?5:field?7:rescue||lead||shortcutsKnown||lookup('Current request')>=0?7:9;
  const first=Math.max(0,Math.min(index-Math.floor(count/2),points.length-count));
  const rows=points.slice(first,first+count),p=g.player.pos,selected=points[index];
  if(!selected)return;
  const distance=q=>Math.round(Math.hypot(q.x-p.x,q.z-p.z));
  const sig=JSON.stringify([field,index,returning,job,points.length,rows.map(q=>[q.label,distance(q),q.status]),selected.summary,g.city.pin?.label]);
  if(sig===last)return;last=sig;
  brief.hidden=!selected.status&&!job;
  legend.hidden=field||!brief.hidden;
  if(job){
   status.textContent=returning?'Return request?':'Optional · Step '+job.step+' / '+job.total;
   status.style.color=returning?'#ffc778':selected.color;
   brief.lastChild.textContent=returning?'Progress will reset. Take it again at a board.':
    selected.passage?'Pass under the blue rug. Stay on foot and hold fire for ₾125 and 220 XP.':'₾'+job.cash+' · '+job.xp+' XP'
  }else if(selected.status){
   status.textContent=selected.status;status.style.color=selected.color;
   brief.lastChild.textContent=selected.summary
  }
  title.textContent=(field?'Operations   ':'Street index   ')+(index+1)+' / '+points.length;
  list.replaceChildren(...rows.map(q=>{
   const tag=h('b',{},q.mark);tag.style.color=q.color;
   return h('div',{class:q===selected?'chosen':''},tag,h('span',{},q.label),h('small',{},distance(q)+' m'))
  }));
  const shortcuts=[];
  if(hasStory)shortcuts.push('S  Pin story');
  if(rescue)shortcuts.push('C  Rescue');
  else if(lead)shortcuts.push('C  Pin porter’s tip');
  if(shortcutsKnown)shortcuts.push('F  Shortcuts');
  if(lookup('Research base')>=0)shortcuts.push('B  Bases');
  if(lookup('Prison')>=0)shortcuts.push('I  Prisons');
  tip.textContent=returning?'Enter  Return    ·    Delete  Keep':
   ['↑ ↓  Browse   ·   Enter  Pin',job?'Delete  Return request':lookup('Current request')>=0&&'R  Current request',shortcuts.join('  ·  '),
    g.city.pin&&'Backspace  Clear pin'].filter(Boolean).join('\n')
 };
 addEventListener('keydown',e=>{
  if(board.classList.contains('below')||!board.classList.contains('on')||g.state!=='playing'||!points.length)return;
  if(returning&&!['Enter','Delete'].includes(e.code)){returning=null;last=''}
  if(!atlas&&e.code==='KeyS'&&hasStory){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat){
    const all=field?destinations(g):points,next=all.findIndex(q=>q.kind==='Story');
    if(next<0)return;
    report.reset();field=false;index=next;pin(all[index]);draw()
   }
   return
  }
  if(!atlas&&!field&&!report.active){
   const cycle=e.code==='KeyB'?'Research base':e.code==='KeyI'?'Prison':e.code==='KeyF'?'Foot escape':null;
   if(cycle&&lookup(cycle)>=0){
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat){
     const next=points.findIndex((q,n)=>n>index&&q.kind===cycle);
     index=next<0?lookup(cycle):next;draw()
    }
    return
   }
   const next=e.code==='KeyC'?lookup(lookup('Captive')>=0?'Captive':'Neighbour tip'):e.code==='KeyR'?lookup('Current request'):-1;
   if(next>=0){
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat){index=next;if(e.code!=='KeyR')pin(points[index]);draw()}
    return
   }
   const request=points[index]?.request;
   if(request&&(e.code==='Delete'||returning&&e.code==='Enter')){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(e.code==='Delete')returning=returning?null:request;
    else{
     if(request===returning)g.city.activities.returnJob(request);
     returning=null;focus=0
    }
    draw();return
   }
  }
  if(!atlas&&survey&&e.code==='KeyO'&&points.some(p=>p.site||p.incident)){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat){
    if(report.active&&survey&&g.city.war?.active){
     if(local<0)return;
     if(!field)street=index;
     report.reset();focus=0;field=true;index=local;draw();return
    }
    report.reset();focus=0;field=!field;
    if(field){
     street=index;
     const ops=points.filter(p=>p.site||p.incident);
     index=ops.includes(points[index])?ops.indexOf(points[index]):Math.max(0,ops.findIndex(p=>p.incident))
    }else index=street;
    draw()
   }
   return
  }
  if(!atlas&&['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();e.stopImmediatePropagation();
   report.step(e.code==='ArrowLeft'?-1:1);draw();return
  }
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
    report.reset();
    if(e.code==='KeyJ')atlas=!atlas;else focus=(focus+1)%3;
    board.classList.toggle('atlas',atlas);draw()
   }
   return
  }
  if(atlas||!['ArrowUp','ArrowDown','Enter','Backspace'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(report.active&&e.code==='Enter'){if(!e.repeat)report.book();draw();return}
  if(report.active){report.reset();if(field){field=false;index=street}draw();return}
  if(e.code==='ArrowUp'||e.code==='ArrowDown')index=(index+points.length+(e.code==='ArrowUp'?-1:1))%points.length;
  else if(!e.repeat){
   if(e.code==='Backspace'){g.city.pin=null;g.city.footpath=null}
   else pin(points[index])
  }
  draw()
 },true);
 return {draw,report,get region(){return region},get field(){return field},get points(){return points},get atlas(){return atlas},get focus(){return focus},
  focusPlayer(){focus=2},
  reset(){returning=null;report.reset();if(field)index=street;field=false;region=-1;focus=0;atlas=false;board.classList.remove('atlas');note.hidden=true;last=''},
  get selected(){return points[index]}}
}

// Follow the actual street centre lines, including the branch at Freedom
// Square. No graph search through kilometres of individual nav cells.
export function surveyRoute(roads,from,to){
 if(roads.length>2)return networkRoute(roads,from,to);
 const closest=(p,lines)=>{
  let hit=null;
  for(const line of lines)for(let i=1;i<line.length;i++){
   const [ax,az]=line[i-1],dx=line[i][0]-ax,dz=line[i][1]-az;
   const t=Math.max(0,Math.min(1,((p.x-ax)*dx+(p.z-az)*dz)/(dx*dx+dz*dz||1)));
   const x=ax+t*dx,z=az+t*dz,d=(x-p.x)**2+(z-p.z)**2;
   if(!hit||d<hit.d)hit={line,n:i-1+t,x,z,d}
  }
  return hit
 };
 const onLine=(a,b)=>{
  if(a.n>b.n)return onLine(b,a).reverse();
  const out=[{x:a.x,z:a.z}];
  for(let i=Math.floor(a.n)+1;i<b.n;i++){
   const [x,z]=a.line[i];out.push({x,z})
  }
  out.push({x:b.x,z:b.z});return out
 };
 const a=closest(from,roads),b=closest(to,roads);
 if(!a||!b)return [];
 if(a.line===b.line)return onLine(a,b);
 // The spur initially retraces three edges of the square. Join at the
 // actual fork so arrivals from Betlemi never double back around the island.
 let junction;
 for(const [x,z] of roads[1]){
  const q={x,z};
  if(junction&&closest(q,[roads[0]]).d>.01)break;
  junction=q
 }
 const left=onLine(a,closest(junction,[a.line]));
 return left.concat(onLine(closest(junction,[b.line]),b).slice(1))
}

// The original districts south of the seam still use the layered walking
// graph. A northern pin can combine a short walk with a long road trip.
function onSummit(g){return g.world.uptown.cityMast&&g.player.pos.y>=290}
export function routeToStop(g,goal){
 goal=g.city.funicular?.nextStop?.(goal)??goal;
 const u=g.world.uptown,roads=[...u.roads,...(u.lanes||[]).map(l=>l.points)];
 const [x,z]=roads[0][0],start=g.player.pos;
 const point=q=>new g.THREE.Vector3(q.x,u.baseAccess?.ground(q.x,q.z)??u.prisonAccess?.ground(q.x,q.z)??g.world.groundAt(q.x,q.z),q.z);
 const path=(a,b)=>g.nav?.path(a,b,{maxNodes:180000,weight:1.4})||[];
 if(onSummit(g))return path(start,point(goal));
 // Route across the actual ramps. Projecting a prison directly onto
 // the road network would stop the trail at the kerb outside its walls.
 const site=p=>[...(u.bases||[]),...(u.prisons||[])].find(s=>{
  if(s.inside(p.x,p.z))return true;
  const [m,n]=s.local(p.x,p.z);
  if(s.half===56)return n>56&&(n<=66?m>=-42&&m<=10:Math.abs(m)<=6&&n<s.local(s.approach.x,s.approach.z)[1]);
  return n>32&&(n<=40?m>=-28&&m<=8:Math.abs(m)<=4.5&&n<s.local(s.approach.x,s.approach.z)[1])
 });
 const a=site(start),b=site(goal);
 if(a&&a===b)return path(start,point(goal));
 const main=between(a?.approach||start,b?.approach||goal);
 return !a&&!b?main:[...(a?path(start,a.approach):[]),...main,...(b?path(b.approach,point(goal)):[])];
 function between(start,goal){
 if(start.z>=z&&goal.z>=z)return path(start,point(goal));
 if(start.z<z&&goal.z<z)return surveyRoute(roads,start,goal);
 const seam=point({x,z});
 return start.z>=z?[...path(start,seam),...surveyRoute(roads,seam,goal)]
                  :[...surveyRoute(roads,start,seam),...path(seam,point(goal))]
 }
}


// Side streets share explicit OSM junction vertices. A visual crossing
// without a shared vertex never produces a fictitious turn. Only invoked
// on a pin request, never on the minimap redraw path.
function networkRoute(roads,from,to){
 const vertices=new Map(),edges=[];
 function node(x,z){
  const key=x+','+z;
  if(!vertices.has(key))vertices.set(key,{x,z,dist:Infinity,adj:[]});
  return vertices.get(key)
 }
 const connect=(a,b)=>{
  if(a===b)return;
  const cost=Math.hypot(b.x-a.x,b.z-a.z);
  a.adj.push([b,cost]);b.adj.push([a,cost])
 };
 for(const line of roads){
  let a;
  for(const [x,z] of line){
   const b=node(x,z);
   if(a&&a!==b){edges.push([a,b]);connect(a,b)}
   a=b
  }
 }
 function project(p){
  let best=Infinity,which,hit;
  for(const edge of edges){
   const [a,b]=edge,dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
   const x=a.x+t*dx,z=a.z+t*dz,d=(p.x-x)**2+(p.z-z)**2;
   if(d<best){best=d;which=edge;hit=t===0?a:t===1?b:{x,z,dist:Infinity,adj:[]}}
  }
  if(which)for(const v of which)connect(hit,v);
  return {which,hit}
 }
 const a=project(from),b=project(to);
 if(!a.hit||!b.hit)return [];
 if(a.which===b.which)connect(a.hit,b.hit);
 a.hit.dist=0;
 const q=new Set([a.hit]);
 while(q.size){
  let u;for(const v of q)if(!u||v.dist<u.dist)u=v;
  if(u===b.hit){
   const route=[];
   for(let v=u;v;v=v.prev)route.push({x:v.x,z:v.z});
   return route.reverse()
  }
  q.delete(u);
  for(const [v,c] of u.adj)if(u.dist+c<v.dist){
   v.dist=u.dist+c;v.prev=u;q.add(v)
  }
 }
 return []
}
