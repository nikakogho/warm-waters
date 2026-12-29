// One blunt head from the Vera counter. A separate receipt keeps generic
// ammunition crates, reserve pouches and the ordinary bolt pool independent.
export const smokeCost=110,smokeLevel=6;
export function installSmokeBolt(g){
 if(!g.world.uptown?.survey){
  let archived;
  return {snapshot:()=>archived,restore(s){archived=s?.stocked===true?{stocked:true,armed:false}:undefined}}
 }
 const c=g.city,w=g.weapons,p=g.player;
 let stocked=false,armed=false,resuming=false;
 const available=()=>!!c.steam?.screen&&w.owns('crossbow')&&g.story.roaming&&!c.chapters?.inside&&!c.chapters?.running;
 const say=(line,kind='info')=>g.ui?.toast?.(line,kind);
 function disarm(){
  if(!armed)return;
  armed=false;c.requestSave?.()
 }
 g.bus.on('weapon:switch',({id})=>{if(!resuming&&id!=='crossbow')disarm()});
 g.bus.on('reset',()=>{if(!resuming)armed=false});
 return {
  get stocked(){return stocked},get armed(){return armed},get available(){return available()},
  buy(){
   if(stocked||!available()||c.progression.level<smokeLevel)return false;
   stocked=true;return true
  },
  // Called in weapon input order before any new trigger pull.
  toggle(){
   if(armed){disarm();say('Standard bolt · Smoke head kept');return}
   if(!stocked)return say('Smoke head · Vera workshops','warn');
   if(!available())return say('Smoke head · Free roam only','warn');
   if(w.current.id!=='crossbow'||w.holstered||w.hidden||w.throwing||w.reloading||
      !w.current.mag||p.mode!=='walk'||p.handsBusy||!p.alive)return say('Ready a loaded crossbow first','warn');
   armed=true;c.requestSave?.();
   say('Smoke on next bolt · [9] Remove without spending')
  },
  consume(){
   if(!armed||!stocked)return false;
   stocked=false;armed=false;c.requestSave?.();return true
  },
  impact(pos){
   c.steam.screen(pos);
   g.bus.emit('noise',{pos,radius:16,kind:'metal'});
   g.audio?.playAt?.('impact_metal',pos,{pitch:.72,volume:.8})
  },
  update(){resuming=false;if(armed&&(w.holstered||!available()))disarm()},
  snapshot:()=>stocked?{stocked:true,armed}:undefined,
  // Campaign restores city systems before resetting weapons and regranting
  // purchased guns. Ignore only those synthetic switch events on the first tick.
  restore(s){stocked=s?.stocked===true;armed=resuming=stocked&&s.armed===true}
 }
}
