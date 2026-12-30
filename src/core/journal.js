import {replayPrefix} from './replay-storage.js';
// Local rolling diagnostic history. Input is restricted to game actions while playing.
const key='warm-water-journal-1', cityKey='warm-water-city-1';
// Keep replay telemetry in memory. A rolling 900 KB log per chapter can
// exhaust the shared origin quota and the desktop mirror is a single file.
const read=(name,initial)=>{if(replayPrefix)return initial;try{return JSON.parse(localStorage.getItem(name))??initial}catch{return initial}};
const save=(name,data)=>{if(replayPrefix)return;try{localStorage.setItem(name,data)}catch{}};
const round=n=>Math.round(n*100)/100;
const xyz=v=>v?.toArray?.().map(round);
export function installJournal(g){
 const history=read(key,[]),runs=Array.isArray(history)?history.slice(-9):[];
 let run=null,sample=0,flush=0,stall=-5,dirty=false;
 const stored=read(cityKey,{}),city=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
 function persist(){
  if(!dirty||replayPrefix)return;
  let data=JSON.stringify(runs);
  while(data.length>900000&&runs.length>1){runs.shift();data=JSON.stringify(runs)}
  save(key,data);window.desktop?.journal?.(data);dirty=false;
 }
 function event(type,d={}){
  if(!run)return;
  run.events.push({t:round(run.time),phase:run.phase,pos:xyz(g.player.pos),type,...d});
  if(run.events.length>180)run.events.shift();dirty=true;
 }
 function end(result){
  if(!run)return;
  run.result=result;event(result);
  if(result==='complete'){
   const s=g.stats;
   city[run.mission]={freed:g.story.rescued,spared:g.ai.enemies.filter(e=>e.tied||e.yielded).map(e=>e.id),seen:!!s.detected,
    alarms:s.alarms,completed:Date.now()};
   save(cityKey,JSON.stringify(city));
  }
  persist();run=null;
 }
 function begin(){
  run={mission:g.mission.id,difficulty:g.difficultyId,started:new Date().toISOString(),result:'in progress',time:0,phase:null,sections:{},events:[],samples:[],controls:[],frames:{count:0,over33:0,maxMs:0}};
  runs.push(run);if(runs.length>10)runs.shift();sample=flush=0;stall=-5;event('start');
 }
 const on=(t,f)=>g.bus.on(t,f);
 on('reset',()=>end('restart'));
 on('city:complete',()=>end('complete'));
 for(const name of ['city:home','city:relay','city:transmission','city:cameraOff','metro:arrive']){
  on(name,d=>event(name,{phaseId:d?.phase,complete:d?.complete,to:d?.to}))
 }
 on('state',({state})=>{
  if(state==='playing'&&!run)begin();
  if(['dead','complete','menu'].includes(state))end(state);
  if(state==='paused')persist();
 });
 on('ai:sighting',d=>event('ai:sighting',d));
 on('alert',({level})=>event('alert',{level}));
 for(const type of ['player:damaged','player:died','mission:failed','enemy:tied','enemy:killed','alarm:triggered','alarm:disabled','captive:freed','checkpoint']){
  on(type,d=>event(type,{id:d.id??d.enemy?.id??d.by?.id,why:d.reason??d.why,damage:d.amount,health:d.health,weapon:typeof d.weapon==='string'?d.weapon:d.weapon?.id}));
 }
 function tick(dt,raw){
  if(g.state!=='playing')return;
  if(!run)begin();
  const r=run,p=g.player,i=g.input;
  if(r.phase!==g.story.phase){r.phase=g.story.phase;event('phase')}
  r.time+=dt;r.sections[r.phase]=(r.sections[r.phase]||0)+dt;
  if(i.edge.size||i.up.size||i.wheel){
   r.controls.push([round(r.time),[...i.edge],[...i.up],i.wheel]);if(r.controls.length>400)r.controls.shift()
  }
  if(!g.hold){
   raw=g.frameSeconds??raw;const f=r.frames;f.count++;f.maxMs=Math.max(f.maxMs,round(raw*1000));if(raw>1/30)f.over33++;
   if(raw>.05&&r.time-stall>3){event('stall',{ms:round(raw*1000)});stall=r.time}
  }
  if((sample-=dt)<=0){sample=.25;r.samples.push([round(r.time),...xyz(p.pos),round(p.yaw),round(p.pitch),round(p.health),p.mode,[...i.held].join(','),...xyz(p.eye())]);if(r.samples.length>360)r.samples.shift();dirty=true}
  if((flush-=dt)<=0){flush=15;persist()}
 }
 addEventListener('pagehide',()=>{if(run)end('left');else persist()});
 function arrive(){
  const logged=read(key,[]);
  if(Array.isArray(logged))runs.splice(0,runs.length,...logged.slice(-9));
  Object.assign(city,read(cityKey,{}));
 }
 g.journal={depart(){end('left');persist()},arrive,tick,recent:()=>runs,city,persist,mark:event,clear(){runs.length=0;run=null;dirty=true;persist()}};
}
