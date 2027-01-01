// Serialized into the isolated renderer. Keep dependencies inside the function.
export async function inGame(g,cmd,args) {
 const [arg,value]=args,P=g.player,M=g.world.markers,E=g.ai.enemies||[];
 const enemies=()=>E.map(e=>({id:e.id,type:e.type,hp:e.health,alive:e.alive,state:e.state,awareness:e.awareness,pos:e.pos.toArray(),distance:P.pos.distanceTo(e.pos)})).sort((a,b)=>a.distance-b.distance);
 const summary=()=>({mission:g.mission.id,difficulty:g.difficultyId,state:g.state,phase:g.story.phase,time:g.time,
  player:{pos:P.pos.toArray(),mode:P.mode,health:P.health,visibility:P.visibility,hidden:P.hidden,god:!!P.godMode},
  alert:g.ai.alert,enemies:E.filter(e=>e.alive).length,errors:g.errors});
 const markers=new Map();
 for(const [key,list] of Object.entries(M)){
  if(key==='enemySpawns'||key==='cover')continue;
  for(const [i,m] of (Array.isArray(list)?list:[list]).entries()){
   const pt=m?.pos||m;
   if(!pt?.isVector3)continue;
   const name=Array.isArray(list)?key+'['+i+']':key;
   markers.set(name,m);if(m.id)markers.set(m.id,m)
  }
 }
 markers.set('spawn',M.playerSpawn);
 if(g.city){
  for(const [id,[x,z]] of Object.entries(g.world.uptown?.locations||{}))
   markers.set('city.'+id,new g.THREE.Vector3(x,g.world.groundAt(x,z),z));
  for(const c of g.vehicles?.cars||[])markers.set('car.'+c.id,c.body.pos);
  const t=g.city.target?.();
  if(t)markers.set('city.goal',new g.THREE.Vector3(t.x,g.world.groundAt(t.x,t.z),t.z))
 }
 const target=id=>{
  const item=E.find(e=>e.id===id)||markers.get(id);
  if(item)return item.pos||item;
  const a=id?.split(',').map(Number);
  if(a?.length===3&&a.every(Number.isFinite))return new g.THREE.Vector3(...a);
  throw Error('Use x,y,z or a name from inspect markers or inspect enemies')
 };
 if(cmd==='inspect'){
  if(!arg)return summary();
  if(arg==='city'){
   if(!g.city)throw Error('Load city or city-stairs first');
   const {progression:r,occupation:o,activities:a,weather:w,chapters:c,pin}=g.city;
   return {...summary(),pin,places:g.streetIndex().map(({kind,label,x,z})=>({kind,label,x,z})),
    wallet:{xp:r.xp,cash:r.cash,rep:r.rep,level:r.level,points:r.points,skills:r.snapshot().skills,influence:r.influence},
    occupation:{heat:o.heat,wanted:o.wanted,...o.snapshot()},activities:a.snapshot(),weather:w.snapshot(),chapters:c.snapshot?.(),
    roaming:g.story.roaming,target:g.city.target(),radio:g.city.jobs.snapshot(),
    home:g.city.home.snapshot(),convoy:g.city.life.alerted,stream:g.world.stream?.stats,
    cars:g.vehicles.cars.map(c=>({id:c.id,pos:c.body.pos.toArray(),speed:c.body.speed,hp:c.health})),
    canSave:g.canTravel()}
  }
  if(arg==='markers')return Object.fromEntries([...markers].filter(([k,m])=>m&&(!m.id||k===m.id)).map(([k,m])=>[k,(m.pos||m).toArray()]));
  if(arg==='enemies')return enemies();
  if(arg==='vehicles')return (g.vehicles?.cars||[]).map(c=>({id:c.id,paint:c.m?.paint,label:c.m?.label,hp:c.health,wreck:!!c.wreck,speed:c.body.speed,pos:c.body.pos.toArray(),distance:P.pos.distanceTo(c.body.pos)})).sort((a,b)=>a.distance-b.distance);
  if(arg==='interactables'){
   const list=[...(P._?.interact?.extra||[])].filter(a=>{try{return !a.enabled||a.enabled()}catch{return false}});
   return {prompt:P.promptText,count:list.length,near:list.filter(a=>a.pos&&P.pos.distanceTo(a.pos)<12).map(a=>({id:a.id,kind:a.kind,text:a.text,deny:a.deny,d:P.pos.distanceTo(a.pos)}))}
  }
  if(arg==='log')return g.journal?.recent()?.at(-1)?.events?.slice(-12)||[];
  const enemy=enemies().find(e=>e.id===arg);
  if(enemy)return {...enemy,sighting:E.find(e=>e.id===arg).lastSighting};
  if(arg==='player')return {...summary().player,yaw:P.yaw,pitch:P.pitch,noise:P.noise,lit:P.lit,prompt:P.promptText};
  return target(arg).toArray()
 }
 if(cmd==='explain'){
  const e=E.filter(e=>!arg||arg==='last_detection'||e.id===arg).map(e=>e.lastSighting).filter(Boolean).sort((a,b)=>b.at-a.at)[0];
  if(e)return e;
  const log=g.journal?.recent()?.at(-1)?.events||[];
  return log.findLast(q=>JSON.stringify(q).includes('ai:sighting')&&(!arg||arg==='last_detection'||JSON.stringify(q).includes(arg)))||'No recorded sighting in this run.'
 }
 if(cmd==='fresh')return summary();
 if(cmd==='roam'){
  if(!g.city)throw Error('Load city or survey first');
  P.godMode=false;
  const draw=g.render;
  try{
   if(draw)g.render=()=>{};
   g.step(.5,1/60);
   if(!g.story.roaming&&g.mission?.id==='stairs')for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
   g.step(.3,1/60);
   if(g.weapons&&!g.weapons.holstered)g.input.tap?.('holster');
   g.step(.6,1/60);g.story.hush?.();
   if(arg!==undefined&&g.city.weather?.hour!=null){
    const h=Number(arg);
    if(!Number.isFinite(h)||h<0||h>=24)throw Error('Hour must be 0..23.99');
    const d=(h-g.city.weather.hour+24)%24;
    if(d>.02)g.city.weather.advance(d);
    g.step(.1,1/60)
   }
  }finally{if(draw){g.render=draw;g.render(0)}}
  return {...summary(),roaming:g.story.roaming,holstered:!!g.weapons?.holstered,hour:g.city.weather?.hour}
 }
 if(cmd==='time'){
  const w=g.city?.weather,h=Number(arg);
  if(!w||w.hour==null)throw Error('City weather unavailable');
  if(!Number.isFinite(h)||h<0||h>=24)throw Error('Hour must be 0..23.99');
  const d=(h-w.hour+24)%24;
  if(d>.02)w.advance(d);
  g.step(.05,1/60);
  return {hour:w.hour,daylight:w.daylight}
 }
 if(cmd==='hold'){
  const keys=(arg||'').split(',').filter(Boolean),n=Number(value??.6);
  if(!keys.length||!Number.isFinite(n)||n<=0||n>30)throw Error('hold keys seconds (0 < seconds <= 30)');
  const draw=g.render;
  try{
   if(draw)g.render=()=>{};
   for(const k of keys)g.input.set(k,true);
   for(let i=0;i<Math.round(n*60);i++)g.step(1/60,1/60)
  }finally{for(const k of keys)g.input.set(k,false);if(draw)g.render=draw}
  g.step(.05,1/60);
  return {...summary(),prompt:P.promptText}
 }
 if(cmd==='view'){
  const from=arg?.split(',').map(Number),to=value?.split(',').map(Number);
  if(from?.length!==3||to?.length!==3||!from.every(Number.isFinite)||!to.every(Number.isFinite))throw Error('view x,y,z lx,ly,lz');
  P.teleport(new g.THREE.Vector3(...from));
  const d=new g.THREE.Vector3(...to).sub(P.eye());
  P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
  g.step(.04,1/60);g.render?.(0);
  return summary()
 }
 if(cmd==='step'){
  const n=Number(arg);
  if(!Number.isFinite(n)||n<=0||n>120)throw Error('step takes 0 < seconds <= 120');
  const keys=value?.split(',')||[];
  try{for(const k of keys)g.input.set(k,true);for(let i=0;i<Math.round(n*60);i++)g.step(1/120,1/60)}
  finally{for(const k of keys)g.input.set(k,false)}
  return summary()
 }
 if(cmd==='goto'||cmd==='face'){
  if(g.state!=='playing')throw Error('Use fresh first');
  const t=target(arg);
  if(cmd==='goto'){
   const nav=g.nav.nearest(t,5);
   if(!nav)throw Error('No nearby navigation point');
   P.teleport(new g.THREE.Vector3(nav.x,nav.y+.06,nav.z),markers.get(arg)?.yaw);
   P.pitch=-.08;g.step(.1);
  }
  const face=cmd==='face'?arg:value;
  if(face){
   const d=target(face).clone().sub(P.eye());d.y+=1.1;
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));g.step(.04,1/60)
  }
  return summary()
 }
 if(cmd==='set'){
  const [kind,key,sub,...extra]=arg?.split('.')||[];
  let obj=kind==='difficulty'?g.difficulty:kind==='sun'?g.world.sun:kind==='player'?P:null;
  if(kind==='type')obj=(await import('/src/ai/types.js')).TYPES[key];
  const field=kind==='type'?sub:key;
  if(extra.length||kind!=='type'&&sub||!obj||!Object.hasOwn(obj,field)||typeof obj[field]!=='number'||(kind==='sun'&&key!=='intensity')||(kind==='player'&&!['yaw','pitch'].includes(key)))throw Error('Expected an existing numeric difficulty.KEY, type.ID.KEY, player.yaw, player.pitch or sun.intensity');
  const next=Number(value),previous=obj[field];
  if(!Number.isFinite(next)||Math.abs(next)>10000)throw Error('Invalid number');
  obj[field]=next;g.step(.016,1/60);return {path:arg,previous,next}
 }
 if(cmd==='reload'){
  if(arg==='css'){
   const link=document.querySelector('link[href*="ui.css"]'),fresh=link.cloneNode();
   fresh.href='/src/ui/ui.css?ww='+Date.now();
   await new Promise((ok,no)=>{fresh.onload=ok;fresh.onerror=()=>{fresh.remove();no(Error('Stylesheet failed'))};link.after(fresh)});
   link.remove();return 'UI stylesheet replaced'
  }
  if(!['difficulty','types'].includes(arg))throw Error('reload css | difficulty | types, or load for full reload');
  const [file,key]=arg==='types'?['/src/ai/types.js','TYPES']:['/src/core/difficulty.js','DIFFICULTY'];
  const dest=(await import(file))[key],src=(await import(file+'?ww='+Date.now()))[key],changes=[];
  for(const [k,group] of Object.entries(dest))for(const [field,v] of Object.entries(group)){
   if(typeof v!=='number')continue;
   const next=src[k]?.[field];
   if(!Number.isFinite(next))throw Error('Changed shape, use load');
   if(v!==next)changes.push([k,field,next]);
  }
  for(const [k,field,v] of changes)dest[k][field]=v;
  return {numericFieldsUpdated:changes,restart:'fresh to refresh cached stats'}
 }
 if(cmd==='test'){
  if(!/^[\w-]+$/.test(arg||''))throw Error('Expected test module name');
  const before=g.errors.length,prev=P.godMode,draw=g.render;
  try{
   const suite=await import('/src/player/tests/'+arg+'.js?ww='+Date.now());
   const list=await suite.run(g,value);
   if(!Array.isArray(list))throw Error('Suite must return an array of check lines, use run for custom scripts');
   const failures=list.filter(s=>/^FAIL|^STUCK|^NOPATH/.test(s)),ok=list.filter(s=>/^ok\b/.test(s)).length;
   return {suite:arg,ok,failed:failures,errors:g.errors.slice(before),...(!ok&&{unverified:list.slice(-3)})}
  }finally{P.godMode=prev;g.render=draw;g.input.clear()}
 }
 if(cmd==='shot'){g.render(0);return summary()}
 throw Error('Unknown command '+cmd)
}
