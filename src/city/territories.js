import {DISTRICTS as WAR} from './war-plan.js';
import {missionOf} from '../missions/index.js';
// Control is a projection of existing campaign receipts. There is deliberately
// no parallel flag to drift when restoring a save or changing the city layout.
const areas={
 baths:['Abanotubani','baths','Warm Water'],
 stairs:['Sololaki','stairs','The Stairs'],
 liberty:['Freedom Square','winter','The Second Winter',0,'Collect the relay kit'],
 rustaveli:['Rustaveli','rustaveli','Last Dispatch',1,'Patch the avenue relay'],
 vera:['Vera Park','vera','Lamp Nine',2,'Patch the park relay'],
 mast:['Mtatsminda','mast','One More Turn',3,'Transmit the roll call']
};
const postAreas={square:'liberty',camera:'rustaveli',parliament:'rustaveli',park:'vera',hill:'mast'};
export function postDistrict(post){
 return postAreas[post.replace(/^post-/,'').replace(/-foot$/,'')]
}
export function installTerritories(g){
 const yards={stairs:'prison',liberty:'depot',rustaveli:'radio',vera:'barracks',mast:'fuel'};
 const captured=id=>!!yards[id]&&claimed('fort:'+yards[id]);
 const claimed=key=>!!g.city.progression?.claimed?.(key);
 // The full-scale city: base, outposts and the main mission (war.js). The compact one keeps the short rule below
 const war=()=>g.city.war?.active?g.city.war:null;
 function liberated(id){
  if(!Object.hasOwn(areas,id))return false;
  // Baths has no district war sites. Its opening mission controls the
  // quarter even though the roaming army never deploys here.
  if(war()&&WAR[id])return war().free(id);
  const [,chapter,,station]=areas[id];
  return (claimed('mission:'+chapter)||captured(id))&&(station===undefined||claimed('relay:'+station))
 }
 function status(id){
  if(!Object.hasOwn(areas,id))return {id,state:'restricted',objective:'Military cordon'};
  const [,chapter,title,station,task]=areas[id];
  const mission=claimed('mission:'+chapter),relay=station!==undefined&&claimed('relay:'+station);
  if(liberated(id))return {id,state:'liberated',objective:'No new local patrols'};
  if(war()&&WAR[id]){
   const w=war().progress(id),k=w.kinds,todo=[k.outpost.done<k.outpost.all&&'Outposts '+k.outpost.done+' of '+k.outpost.all,!k.base.done&&'The base',!w.main&&'Main mission · '+missionOf(WAR[id].main).title].filter(Boolean);
   return {id,state:w.left<1||w.main?'contested':'occupied',objective:todo.join(' + '),war:w}
  }
  const underway=captured(id)||mission||relay||id==='stairs'&&claimed('generator')||
   id==='baths'&&['c0','c1','c2'].some(key=>claimed('baths:rescue:'+key));
  const objective=[!mission&&!captured(id)&&title,station!==undefined&&!relay&&task].filter(Boolean).join(' + ');
  return {id,state:underway?'contested':'occupied',objective}
 }
 const flags=new Map();
 for(const site of g.world?.uptown?.standards||[])flags.set(site.district,g.world.districtFlag(site));
 function refresh(){for(const [id,set] of flags)set(liberated(id))}
 refresh();
 if(flags.size)g.bus.on('city:control',({id})=>flags.get(id)?.(liberated(id)));
 let notice,delay=0;
 g.bus.on('city:fortCaptured',({district})=>{
  const entry=status(district);
  g.bus.emit('city:control',entry);
  if(entry.state==='liberated'&&areas[district]){
   notice=areas[district][0]+' liberated · Checkpoints standing down';delay=4
  }
 });
 g.bus.on('progress:change',({id:key})=>{
  if(key==='mission:baths'||key?.startsWith('baths:rescue:')&&!liberated('baths')){
   g.bus.emit('city:control',status('baths'));return
  }
  if(war()&&/^(war|mission):/.test(key||'')){
   const id=key.startsWith('war:')?war().get(key.slice(4))?.district:Object.keys(WAR).find(d=>WAR[d].main===key.slice(8));
   if(!id)return;const entry=status(id);g.bus.emit('city:control',entry);
   if(entry.state==='liberated'){notice=areas[id][0]+' liberated · The army is leaving';delay=4}
   return
  }
  if(!key?.startsWith('mission:')&&!key?.startsWith('relay:')||war())return;
  for(const id in areas){
   const [name,chapter,,station]=areas[id];
   if(key!=='mission:'+chapter&&key!=='relay:'+station)continue;
   const entry=status(id);
   g.bus.emit('city:control',entry);
   // First two missions have their own liberation announcements.
   if(station!==undefined&&entry.state==='liberated'){
    notice=name+' liberated · Checkpoints standing down';delay=4
   }
  }
 });
 return {status,liberated,restore(){notice=null;refresh()},update(dt){
  if(notice&&(delay-=dt)<=0){
   g.ui?.toast?.(notice,'good');notice=null
  }
 }}
}
