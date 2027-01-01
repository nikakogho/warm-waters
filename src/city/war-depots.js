import {onLineFloor} from './war.js';
import {rejectedShipment} from './rejected-shipment.js';
// Supply dumps, signal towers, lockups and reserve posts: what the player can do there, quietly or loudly, and what is left of
// them afterwards. That a place is dealt with is the war's receipt (war.take); here is only how it ended and what is half done.
import * as T from 'three';
import {depotSites,mow} from './depot-geometry.js';
import {depotGuards} from './depot-guards.js';
import {depotPeople} from './depot-people.js';
import {BESIKI,besikiOrder} from './besiki-order.js';
import {printGeometry,printPaint} from './depot-prints.js';
import {drumRange} from './fuel-drums.js';
import {LOT,NAME,HINT} from './depot-plan.js';

const SHOW=230,FUSE=20,BURN=1.55,CHAIN=.7,COLUMN=170;   // metres; seconds: the charge, a hit drum, a drum beside it, smoke over ashes
const fresh=()=>({charge:'hut',rejected:false,fuse:0,ammo:false,key:false,order:false,trucks:[0,0],cable:false,radio:false,gen:false,open:false,burnt:false,smoke:0});

export function buildDepots(G,B,C,u){u.depots=depotSites(G,C,u)}

export function installDepots(g){
 const u=g.world.uptown,sites=u?.depots;let archive;
 if(!u?.survey||!sites?.length||!g.city.war?.active||!g.ai?.placePost||typeof document==='undefined')return {sites:[],restricted:()=>false,snapshot:()=>archive,restore(s){archive=s},update(){}};
 const {player:p,physics,bus}=g,war=g.city.war,state=new Map(sites.map(s=>[s.id,fresh()])),of=s=>state.get(s.id);
 const active=()=>g.mission.id==='stairs'&&!!g.story.roaming,over=s=>war.done(s.id)||war.free(s.district);
 const save=()=>g.city.requestSave?.(),say=(t,k)=>g.ui?.toast?.(t,k),fx=()=>g.weapons.fx;
 const noise=(pos,radius,kind)=>bus.emit('noise',{pos:pos.clone(),radius,kind});
 const sound=(n,pos,volume=1,pitch=1)=>g.audio?.playAt?.(n,pos,{volume,pitch});
 for(const s of sites){const [w,d]=LOT[s.kind];s.inside=(x,z)=>{const [m,n]=s.local(x,z);return Math.abs(m)<w-.1&&Math.abs(n)<d-.1}}
 mow(g.scene,sites);
 const guards=depotGuards(g,sites,over),people=depotPeople(g);

 // ---- meshes and solids: one group per place, a list per thing that changes
 const glowMap=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),a=q.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#fff');a.addColorStop(.12,'#a04030');a.addColorStop(.4,'#2a0a06');a.addColorStop(1,'#000');q.fillStyle=a;q.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 const bulb=new T.SphereGeometry(.1,8,6),red=new T.MeshBasicMaterial({color:new T.Color(5,.35,.2)}),glow=new T.SpriteMaterial({map:glowMap,color:0xff3a22,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
 for(const s of sites){
  s.group=new T.Group();s.group.name='depot:'+s.id;s.group.visible=false;s.meshes={};g.scene.add(s.group);
  for(const [k,b] of Object.entries(s.batches)){s.meshes[k]=b.build(null,g.world.materials);s.group.add(...s.meshes[k])}
  for(const [k,list] of Object.entries(s.prints)){const m=new T.Mesh(printGeometry(list),printPaint());m.receiveShadow=true;m.name='depot-print';m.matrixAutoUpdate=false;(s.meshes[k]??=[]).push(m);s.group.add(m)}
  if(s.lamp){const a=new T.Mesh(bulb,red),b=new T.Sprite(glow);b.scale.setScalar(2.2);for(const o of [a,b]){o.position.copy(s.lamp);s.group.add(o)}s.bulb=[a,b]}
  s.near=false
 }
 const rejection=rejectedShipment(g,sites,of,over,finish);
 function shown(s){
  const q=of(s),off=over(s),free=war.free(s.district);
  return {base:true,stack:!q.burnt,ash:q.burnt,charge:q.charge==='hut',set:q.charge==='set'&&!q.burnt,ammo:!q.ammo,
   radio:!q.radio,noradio:q.radio,gen:!q.gen,genash:q.gen,cable:!q.cable,cut:q.cable,shut:!q.open&&!off,open:q.open||off,
   board:!(s.kind==='lockup'?off:free),home:s.kind==='lockup'&&off,list:!g.city.progression.claimed('list:'+s.id)||q.order&&!order?.collected,ru:!off,ge:free}
 }
 function dress(s){
  rejection.sync(s);const on=shown(s);if(s.light)s.light.off=over(s);           // a dead tower gives no light, to the eye or to the guards
  for(const [k,list] of Object.entries(s.meshes))for(const m of list)m.visible=!!on[k];
  // a solid is there exactly as long as its model is drawn
  for(const [k,ids] of Object.entries(s.parts))for(const id of ids)physics.setPart(id,s.near&&(on[k]??true));
  s.trucks.forEach((t,i)=>{const k=s.kind==='reserve'?of(s).trucks[i]:of(s).burnt?2:0;if(!t.whole)return;t.whole.visible=k<2;t.wreck.visible=k===2;t.whole.lift(k===1?-.13:0)})
 }
 function finish(s){if(active())war.take(s.id);dress(s);save()}

 // ---- what burns. Drums, the generator, tanks and the stack itself are entries of the world's explosives, so that bullets,
 // grenades, bottles and other explosions find them the way they find every fuel drum
 const fuel=[];
 for(const s of sites){
  const add=(i,pos,r,h,use,blast)=>{
   const f={id:'depot-'+s.id+'-'+i,s,left:0,by:'player',base:pos,pos:pos.clone().setY(pos.y+h/2),blast,use,
    intersect(o,d,max){
     if(!r||!active()||use.spent()||p.pos.distanceToSquared(pos)>110**2)return Infinity;
     // the same cylinder test as the street's drums, in a space where this one has their size
     const a=.4/r,b=1.1/h;return drumRange({x:0,y:0,z:0},{x:(o.x-pos.x)*a,y:(o.y-pos.y)*b,z:(o.z-pos.z)*a},{x:d.x*a,y:d.y*b,z:d.z*a},max)
    },
    arm(by,source){if(!active()||f.left>0||use.spent())return;f.left=source?CHAIN+i*.12:BURN;f.by=by==='enemy'?'enemy':'player';f.puff=0;sound('impact_metal',f.pos,.8,.7);noise(f.pos,12,'fire')}};
   fuel.push(f);return f
  };
  s.fuel.forEach((f,i)=>add(i,f.pos,f.r,f.h,
   s.kind==='supply'?{spent:()=>of(s).burnt||!!of(s)['d'+i],go(){of(s)['d'+i]=true}}:
   s.kind==='tower'?{spent:()=>of(s).gen,go(){of(s).gen=true;of(s).smoke=40;finish(s)}}:
   {spent:()=>of(s).trucks[i]===2,go(){of(s).trucks[i]=2;of(s).smoke=60;s.fire=s.trucks[i].pos;yard(s)}},s.kind==='supply'?5.2:4.8));
  if(s.stack)add(7,s.stack.clone().setY(s.stack.y-.4),0,.8,{spent:()=>of(s).burnt,go(){burn(s)}},7)
 }
 function burn(s){const q=of(s);if(q.burnt)return;q.burnt=true;q.charge='gone';q.fuse=0;q.smoke=COLUMN;s.pops=9;finish(s)}
 function yard(s){const q=of(s);dress(s);if(q.trucks.every(Boolean))finish(s);else{say('One truck left','good');save()}}
 function blow(f){
  f.left=0;if(f.use.spent())return;f.use.go();
  if(p.pos.distanceToSquared(f.pos)<115**2)g.city.steam?.burn?.(f.pos);
  // a delayed blast still belongs to whoever caused it (see fuel-drums.js)
  const A=g.ai.debug,was=A?.ownBlast;try{if(A)A.ownBlast=f.by==='enemy';g.weapons.ball.explode(f.pos,f.blast,130,f.by)}finally{if(A)A.ownBlast=was}
  gone()
 }
 const gone=()=>{const set=g.weapons.ball?.gone;if(set)for(const f of fuel)f.use.spent()?set.add(f.id):set.delete(f.id)};

 // ---- the lock
 function unlock(s,loud,transfer=false){
  const q=of(s);if(q.open||over(s))return;q.open=true;q.order=false;
  sound(loud?'impact_metal':'lock_snap',s.lock);sound('cage_open',s.lock);
  // The detail expects their own guard to open the door on orders.
  if(!transfer)noise(s.lock,loud?16:5,'metal');
  people.release(s);g.ui?.subtitle?.('Prisoner',transfer?'Walk until the corner. Then run.':loud?'The door is open. Run!':'You have the keys? Quietly, everybody. Home.',4);finish(s)
 }
 const held=s=>s.kind==='lockup'&&!over(s)&&!of(s).open;
 const besiki=sites.find(s=>s.id===BESIKI),order=besiki&&besikiOrder(g,besiki,of,guards,held,unlock);
 bus.on('impact',e=>{if(!e.point||e.by==='rock'||!active())return;for(const s of sites)if(s.near&&held(s)&&s.lock.distanceToSquared(e.point)<.36**2)return unlock(s,true)});
 bus.on('explosion',({pos,radius=5})=>{if(!active()||!pos)return;for(const s of sites)if(s.near&&held(s)&&s.lock.distanceTo(pos)<radius*.75)return unlock(s,true)});

 // ---- [E]
 // Mission power/alarm/intel kinds also change story state and grant unrelated
 // rewards. Keep local objectives separate. Only ammo uses the shared pickup.
 const reachable=(belt,height)=>physics.lineOfSight(p.eye(),tmp.copy(belt).addScaledVector(up,height));
 const behind=e=>{const x=p.pos.x-e.pos.x,z=p.pos.z-e.pos.z,l=Math.hypot(x,z)||1;return (-x*Math.sin(e.yaw)-z*Math.cos(e.yaw))/l<-.25};
 function offers(){
  for(const s of sites){
   const q=()=>of(s),on=()=>active()&&s.near,add=(id,o)=>p.addInteractable({id:'depot-'+s.id+'-'+id,once:false,radius:2,...o,enabled:()=>on()&&o.enabled()});
   if(s.kind==='supply'){
    const usingStamp=rejection.offers(s,add);
    add('ammo',{kind:'ammo',pos:s.ammo,text:'Take ammunition',enabled:()=>!q().ammo,onUse(){q().ammo=true;dress(s);save()}});
    add('charge',{kind:'depot',pos:s.charge,text:'Take the charge',enabled:()=>q().charge==='hut'&&!q().burnt&&!usingStamp(),onUse(){q().charge='held';sound('pickup',s.charge);say('Charge taken · Set it at the marked stack');dress(s);save()}});
    add('set',{kind:'depot',pos:s.fuse,hold:1.6,radius:2.3,text:'Set the charge',enabled:()=>q().charge==='held'&&!q().burnt,onUse(){q().charge='set';q().fuse=FUSE;sound('ui_confirm',s.fuse,.6);say('Charge set · '+FUSE+' seconds · Get clear','warn');dress(s);save()}})
   }
   if(s.kind==='tower'){
    const front=s.at(s.plan.box[0],s.plan.box[1]+.34),box=new T.Vector3(front.x,s.box.y,front.z);
    add('cable',{kind:'depotCable',pos:box,hold:1.4,text:'Cut the cable',enabled:()=>!q().cable&&!over(s),onUse(){q().cable=true;sound('wire_cut',s.box);noise(s.box,15,'metal');finish(s)}});
    add('radio',{kind:'depot',pos:s.radio,hold:2,radius:1.9,text:'Take the transmitter',enabled:()=>!q().radio&&!over(s),onUse(){q().radio=true;sound('radio_off',s.radio);finish(s)}})
   }
   if(s.kind==='lockup'){
    const id=s.men.find(m=>m.keys).id,belt=new T.Vector3();s.belt=belt;s.keyman=id;
    // off his belt from behind, off the man on the ground, or, when he is long gone, from the desk
    add('keys',{kind:'loot',pos:belt,hold:1.3,radius:1.5,blind:true,text:'Take the keys off his belt',enabled(){if(q().key||!held(s))return false;const m=guards.man(id),e=m.enemy;return m.alive&&/post|patrol|return/.test(e.state)&&e.awareness<.3&&behind(e)&&reachable(belt,.9)},onUse:()=>keys(s)});
    add('body',{kind:'loot',pos:belt,radius:2,blind:true,text:'Take the keys',enabled(){if(q().key||!held(s))return false;const m=guards.man(id);return !m.alive&&!!m.enemy&&reachable(belt,m.enemy.alive?.9:.4)},onUse:()=>keys(s)});
    add('spare',{kind:'depotPaper',pos:s.desk,text:'Take the keys',enabled(){if(q().key||!held(s))return false;const m=guards.man(id);return !m.enemy&&m.fallen},onUse:()=>keys(s)});
    add('list',{kind:'depotPaper',pos:s.desk,text:'Take the list of names',enabled:()=>!g.city.progression.claimed('list:'+s.id),onUse(){g.city.progression.award('list:'+s.id,{xp:40,rep:1,district:s.district});say('List of names · Their families will know','good');sound('ui_page',s.desk);dress(s);save()}});
    add('open',{kind:'depot',pos:s.door,hold:.8,text:'Unlock the door',enabled:()=>held(s)&&q().key,onUse:()=>unlock(s,false)});
    if(s===besiki)add('order',{kind:'depotPaper',pos:s.desk,hold:1.5,text:'Plant Lile release order',enabled:order.enabled,onUse:order.plant});
    add('locked',{kind:'depot',pos:s.door,deny:'Locked · A guard has the keys',text:'Locked',enabled:()=>held(s)&&!q().key})
   }
   if(s.kind==='reserve')s.tyres.forEach((pos,i)=>add('tyre'+i,{kind:'loot',pos,hold:2.2,radius:1.9,text:'Slash the tyres',enabled:()=>!q().trucks[i]&&!over(s),onUse(){q().trucks[i]=1;sound('steam',pos,.6,1.5);noise(pos,7,'metal');yard(s)}}))
  }
 }
 function keys(s){of(s).key=true;sound('pickup',s.belt);say('Keys taken','good');save()}

 // ---- time
 let slow=0,first=true,clock=0;const told=new Set();
 function smoke(s,q,dt){
  q.smoke-=dt;if((s.puff=(s.puff||0)-dt)>0)return;const k=Math.min(1,q.smoke/40),at=s.fire||s.stack||s.fuel[0].pos,h=Math.random();s.puff=.08;
  // particles live three seconds: the column is fed at every height, wider and paler towards the top
  fx().smoke(tmp.set(at.x+h*h*3.4,at.y+.2+h*13*(.35+.65*k),at.z+h*1.6),1+h*3.6*k,.05+h*.11);
  if(q.smoke>(s.kind==='supply'?70:20)){fx().flame(tmp.set(at.x+(Math.random()-.5)*2.2,at.y-.45,at.z+(Math.random()-.5)*1.2),1.6,1.2);if(Math.random()<.3)fx().light(tmp.setY(at.y+.8),5,.12)}
  if(s.pops>0&&Math.random()<.035){s.pops--;sound('impact_metal',at,.8,.6+Math.random()*.7);fx().impact?.(tmp.set(at.x,at.y+.2,at.z),up,'metal')}
 }
 const tmp=new T.Vector3(),up=new T.Vector3(0,1,0);
 // loops: the generator's hum while the tower works, the fire
 function loops(s,d){
  const want=!s.near||!active()?null:s.kind==='tower'&&!over(s)&&d<38?'cam_motor':of(s).smoke>70&&d<60?'fire':null;
  if(want===(s.loop?.name||null))return;s.loop?.h?.stop?.(.4);s.loop=want?{name:want,h:sound(want,want==='fire'?s.stack||s.fuel[0].pos:s.fuel[0].pos,want==='fire'?1:1.6,want==='fire'?1:.45)}:null
 }
 function update(dt){
  if(!(dt>0)||g.state!=='playing')return;clock+=dt;
  const live=active();
  if(live)for(const f of fuel)if(f.left>0){
   if((f.left-=dt)<=0){blow(f);continue}
   if((f.puff-=dt)<=0){f.puff=.055;tmp.copy(f.pos).setY(f.pos.y+.4);fx().flame(tmp,1.5,1.3);fx().smoke(tmp,.65,.2);fx().light(tmp,f.left<.45?8:3,.07)}
  }
  for(const s of sites){
   const q=of(s);
   // Driving away must not put a live charge on hold. Only presentation
   // follows the streaming radius.
   if(q.charge==='set'&&q.fuse>0&&live){const a=Math.ceil(q.fuse);q.fuse-=dt;if(q.fuse<=0){const f=fuel.find(f=>f.s===s&&!f.use.spent()&&f.blast===7);if(f){f.by='player';blow(f)}}else if(s.near&&Math.ceil(q.fuse)<a&&(a<8||a%2))sound('ui_click',s.fuse,.9,1.5)}
   if(!s.near){if(q.smoke>0)q.smoke=Math.max(0,q.smoke-dt);continue}
   if(q.smoke>0)smoke(s,q,dt);
   if(s.bulb){const on=!over(s)&&clock%1.7<1;for(const b of s.bulb)b.visible=on}
   if(s.keyman&&!q.key){const e=guards.man(s.keyman).enemy;if(e){const b=!e.alive&&g.ai.debug?.bodies?.find(b=>b.enemy===e)?.pos;s.belt.copy(b||e.pos)}}
  }
  rejection.update(live);guards.tick();people.update(dt);
  if(live)order?.update(dt);
  if((slow-=dt)>0)return;slow=.4;
  for(const s of sites){
   const d=Math.hypot(s.x-p.pos.x,s.z-p.pos.z),near=d<SHOW;
   if(near!==s.near){s.near=s.group.visible=near;dress(s)}
   const o=over(s),fr=war.free(s.district);if(s.off!==o||s.fr!==fr){s.off=o;s.fr=fr;dress(s)}      // dealt with, or the whole district free
   loops(s,d);
   if(live&&d<26&&!o&&g.ai.alert==='calm'&&!onLineFloor(u,p.pos)){
    const alt=s===besiki&&order.possible()&&!of(s).order,tip=alt?'lile-order':s.id;
    if(!told.has(tip)&&!(s===besiki&&of(s).order)){
     told.add(tip);told.add(s.id);
     say(alt?'Besiki · Take the desk list, then plant the Lile order with your gun away':NAME[s.kind]+' · '+HINT[s.kind])
    }
   }
  }
  if(live&&!g.metro?.active){guards.stream(first);people.stream(sites,held);first=false}
 }
 function settle(){
  order?.reset();rejection.reset();
  for(const s of sites){
   const q=of(s);
   // dealt with in a save that does not say how
   if(war.done(s.id)){if(s.kind==='supply'){if(q.rejected)q.charge='gone';else q.burnt=true}if(s.kind==='lockup')q.open=true;if(s.kind==='reserve')q.trucks=q.trucks.map(k=>k||1);if(s.kind==='tower'&&!q.radio&&!q.gen)q.cable=true}
   if(q.burnt){q.charge='gone';q.fuse=0}
   s.fire=s.kind==='reserve'?s.trucks[q.trucks.indexOf(2)]?.pos:null;s.loop?.h?.stop?.(0);s.loop=null;s.pops=0;
   s.near=s.group.visible=Math.hypot(s.x-p.pos.x,s.z-p.pos.z)<SHOW;dress(s)
  }
  for(const f of fuel)if(f.use.spent())f.left=0;gone();slow=0;first=true
 }
 bus.on('reset',()=>{
  guards.clear();people.clear();
  if(g.mission.id==='stairs'){const list=g.world.markers.explosives??=[];for(const f of fuel)if(!list.includes(f))list.push(f);offers()}
  settle()
 });
 bus.on('city:control',()=>{slow=0});
 settle();
 return {
  sites,guards,people,order,update,restricted:guards.restricted,state:id=>state.get(id),
  // only what differs from an untouched place
  snapshot(){
   const at={},n=fresh();
   for(const s of sites){const q=of(s),o={};for(const k in q){const v=k==='smoke'?Math.max(0,Math.round(q[k])):k==='trucks'?[...q.trucks]:q[k];if(JSON.stringify(v)!==JSON.stringify(n[k]))o[k]=v}if(Object.keys(o).length)at[s.id]=o}
   const out={v:1,men:guards.snapshot(),at};
   // A neighbouring drum can already be gone when a save catches the chain.
   // Preserve just the armed entries and their original damage credit.
   for(const f of fuel)if(f.left>0&&!f.use.spent())(out.lit??={})[f.id]={left:f.left,by:f.by};
   return out
  },
  restore(v){
   for(const s of sites){
    const q=fresh(),o=v?.at?.[s.id];
    if(o){
     for(const k of Object.keys(q))if(typeof q[k]==='boolean'&&o[k]===true)q[k]=true;
     for(const k of ['d0','d1','d2'])if(o[k]===true)q[k]=true;
     if(Array.isArray(o.trucks))q.trucks=q.trucks.map((_,i)=>[1,2].includes(o.trucks[i])?o.trucks[i]:0);
     if(Number.isFinite(o.smoke))q.smoke=Math.max(0,Math.min(COLUMN,o.smoke));
     if(o.charge==='held'||o.charge==='set')q.charge=o.charge;
     // v1 used rounded seconds, so zero can mean less than half a second left.
     if(q.charge==='set')q.fuse=Number.isFinite(o.fuse)&&o.fuse>0?Math.min(FUSE,o.fuse):.25;
     if(q.burnt){q.charge='gone';q.fuse=0}
    }
    state.set(s.id,q)
   }
   for(const f of fuel){
    const entry=v?.lit?.[f.id];
    f.left=Number.isFinite(entry?.left)?Math.max(0,Math.min(2,entry.left)):0;
    f.by=entry?.by==='enemy'?'enemy':'player';f.puff=0
   }
   guards.restore(v?.men);settle()
  }
 }
}
