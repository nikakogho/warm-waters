import {createLineTrain} from './line-train.js';
import {lineWatch} from './line-watch.js';
import {lineJobs} from './line-jobs.js';
import {lineFittings} from './line-fittings.js';

export function installUnderLine(g){
 const {city:c,player:p,bus}=g,u=g.world.uptown,line=u?.subsurface?.line;
 if(!u?.survey||!line||g.replayId){
  let archive;
  return {active:false,portals:[],locations:[],target:()=>null,available:()=>false,enter:()=>false,
   snapshot:()=>archive,restore(data){archive=data}}
 }
 const train=createLineTrain(g,line),watch=lineWatch(g,line,train);
 const jobs=lineJobs(g,line,watch,train),decor=lineFittings(g,line);
 const portals=['stairs','rustaveli'].map((id,i)=>{
  const side=i?-1:1;
  return {id,side,pos:line.at(side*71.7,-5)}
 });
 const roaming=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside;
 const active=()=>roaming()&&!g.metro?.active;
 const free=()=>roaming()&&!p.carrying&&!c.occupation?.wanted&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&
  !c.deadLetter?.active&&!c.secondKey?.active&&!c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&
  !c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 const available=id=>!g.metro?.active&&free()&&portals.some(q=>q.id===id);
 // Metro owns the service transition until it receives a successful handoff.
 function enter(id){
  const end=portals.find(q=>q.id===id);
  if(!end||!g.metro?.active||g.metro.phase!=='service'||!free()||!p.alive)return false;
  p.teleport(line.at(end.side*70.7,-5),end.side*Math.PI/2);
  p.pitch=-.035;
  return true
 }
 const foot=()=>active()&&p.alive&&p.grounded&&p.mode==='walk'&&!p.handsBusy&&!p.carrying&&!p.binoculars;
 const denied=()=>c.occupation?.wanted||!g.canTravel()?'Wait until the patrols are calm':
  !free()?'Finish the current job before returning to the platform':null;
 bus.on('player:died',train.reset);
 bus.on('reset',()=>{
  train.reset();decor.dispose();
  for(const {id,pos} of portals)p.addInteractable({
   id:'line-exit-'+id,kind:'metro',pos,once:false,hold:.45,radius:2,girth:.2,
   text:'Return to '+(id==='stairs'?'Liberty Square':'Rustaveli')+' platform',
   enabled(){
    if(!foot())return false;
    this.deny=denied();
    return true
   },
   onUse(){
    if(foot()&&p.pos.distanceToSquared(pos)<=2.15**2&&!denied())g.metro.returnFromLine(id)
   }
  })
 });
 function locations(){
  if(!active())return [];
  return jobs.locations.map((o,i)=>{
   const stop=g.metro?.stops?.[1-i];
   if(!stop)return o;
   const {x,y,z}=stop.pos;
   const route=i?'Liberty Square Metro · Track access to the east crossing':'Rustaveli Metro · Track access to the west crossing';
   return {...o,x,y,z,summary:route+'. '+o.summary}
  })
 }
 function target(){
  const {x,y,z}=p.pos;
  return active()&&Math.abs(y-line.y)<=3&&line.inside(x,z)?jobs.target():null
 }
 function update(dt){
  if(active())train.update(dt);
  else if(train.state.active)train.reset();
  watch.update(dt);jobs.update(dt);decor.update(dt)
 }
 return {line,portals,train,watch,jobs,available,enter,update,get active(){return active()},
  target,get locations(){return locations()},
  snapshot:()=>({jobs:jobs.snapshot(),watch:watch.snapshot()}),
  restore(data){train.reset();watch.restore(data?.watch);jobs.restore(data?.jobs)}
 }
}
