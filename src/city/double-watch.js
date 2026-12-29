// A destroyed relief truck already costs the army the actual passengers.
// One survivor must now walk between their own post and a missing seat.
// No new men, pressure, heat, rewards or changes to scripted garrisons.
export function doubleWatch(g,{entry,assignments,station,soldier,absent,relieved,label}){
 const {ai,city:c}=g;
 let gap,assigned,reported,delay;
 function restore(id){
  gap=typeof id==='string'&&id.length<64?id:undefined;
  reset()
 }
 function reset(){assigned=null;reported=false;delay=0}
 function lost(seats){
  const s=seats.map(q=>entry(q.id)).find(s=>s&&(!s.order||s.fort)&&absent(s)&&!relieved(s));
  if(!s)return;
  restore(s.id);
  const empty=!s.fort&&assignments().every(q=>station(q)!==station(s)||(!soldier(q)?.alive&&absent(q)));
  return label(s)+(empty?' checkpoint unmanned':' short-staffed')
 }
 function update(){
  if(!gap||g.mission.id!=='stairs'||!g.story?.roaming||c.chapters?.running||c.chapters?.inside||
    c.occupation?.wanted||c.occupation?.inspection?.active||ai.alert!=='calm')return;
  const s=entry(gap);
  // A yard can be absent in the compact layout. Resolve by ID when it returns.
  if(!s)return;
  if(s.order&&!s.fort||!absent(s)||soldier(s)?.alive||relieved(s)){restore();return}
  if(assigned&&(!assigned.alive||assigned.yielded||!ai.enemies.includes(assigned)))assigned=null;
  if(!assigned){
   if(delay>0){delay--;return}
   const local=station(s);
   for(const other of assignments()){
    if(other.id===s.id||station(other)!==local||other.type==='sniper'||other.type==='officer')continue;
    const e=soldier(other);
    // Never commandeer a repairman, a guard following a phone order, an
    // investigator or an actor who has not yet stepped off the lorry.
    if(!e?.alive||!e.streetPost||e.held||e.yielded||e.disarmed||e.duty||e.aid||e.chat||
      e.script||e.egress||e.checkingVan||e.freeing||e.sees>0||e.awareness>.1||
      !['post','patrol'].includes(e.state)||e.home.distanceToSquared(other.pos)>2**2)continue;
    const d=e.home.distanceToSquared(s.pos);
    if(d<3**2||d>46**2)continue;
    if(g.nav?.path){
     const route=g.nav.path(e.home,s.pos,{maxNodes:1000});
     if(!route?.length||route.at(-1).distanceToSquared(s.pos)>2**2||route.some(q=>q.link)){
      delay=20;continue
     }
    }
    if(!ai.rotatePost(e,[s.pos,e.home]))continue;
    assigned=e;
    g.bus.emit('city:doubleWatch',{id:e.id,vacancy:s.id,district:s.district});
    break
   }
  }
  if(assigned&&!reported&&g.player.pos.distanceToSquared(s.pos)<78**2){
   reported=true;g.ui?.toast?.(label(s)+' · One sentry is covering two posts','warn')
  }
 }
 return {reset,restore,lost,update,snapshot:()=>gap,owns:e=>assigned===e}
}
