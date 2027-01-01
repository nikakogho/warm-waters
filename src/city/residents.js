import {slingVisit} from './sling-visit.js';
import {pedestrianImpact} from './pedestrian-impact.js';
import {residentLane,closedLanes,deskLane} from './civilian-curfew.js';
import {civilianStart} from './civilian-start.js';
import {districtAt} from './occupation.js';
import {sitDown} from './nardi-ui.js';
import * as T from 'three';
import {nardi} from './nardi-board.js';
import {resume} from './nardi.js';

// Outdoor walks terminate at a neighbour, shop or transport stop. The nav mesh
// keeps these out of walls on both the sloping lanes and the new flat streets.
const walks=[
 [-126,30,-117,20],[-128,25,-107,1],[-86,-26,-61,-31],
 [5,-52,20,-51],[13,-60,2,-40],[-41,21,-50,46],
 [-462,-88,-451,-87],[-450,-117,-459,-106],[-436,-91,-415,-91],
 [-340,-82,-323,-86],[-326,-83,-333,-64],[-255,-103,-266,-98],
 [-385,-240,-356,-240],[-350,-240,-321,-240],[-286,-240,-260,-240],
 [-318,-268,-319,-303],[-281,-300,-281,-270],[-307,-261,-307,-246],
 [-389,-375,-351,-375],[-342,-375,-319,-375],[-281,-375,-253,-375],
 [-321,-515,-341,-515],[-341,-517,-339,-527],[-363,-516,-362,-529],
 [-318,-476,-310,-495],[-362,-494,-340,-504],
 [-450,-217,-444,-231],[-466,-232,-465,-217],[-459,-239,-445,-239]
];
const neighbours=[
 [-127,29,0,'Vakhtang','The narrow lane west of here goes all the way to Betlemi. Watch the second bend.'],
 [-462,-88,1,'Ketevan','They marked the house with chalk. I washed it off before the family came home.'],
 [-327,-86,2,'Ia','If they hear you running up those stairs, go quiet. The roofs join on the far side.'],
 [-320,-301,5,'Givi','The Metro is past the square. The patrol never looks down the escalator.'],
 [-280,-315,4,'Maka','That little red light on Rustaveli reads plates. Pull its wires before you drive past.'],
 [-343.5,-517,0,'Vano','Another six and I can bear off. We started this game the day the radios went quiet.'],
 [-341.5,-517,3,'Davit','He keeps the dice in his pocket when he thinks I’m not looking.'],
 [-445,-231,2,'Eka','The market opens early. You can see the delivery vans coming up from here.']
];
const advice=[
 'I know you. You brought the water back.',
 'People have started leaving their shutters open again.',
 'The courtyard is quieter since you took the radios back.'
];
// First-hand observations only. Story requests and witnessed conduct take
// precedence, and old checkpoint advice expires with the checkpoint.
const streetNews={
 n1:'We had the whole landing to ourselves last night. I left my washing out.',
 n3:'The kiosk is selling papers again. Yesterday they wrapped my eggs in the old curfew orders.',
 n4:'No one took my plate number this morning. I circled the block twice just to be sure.',
 n5:'We used to put the board away when the boots came up the path. Now he has to finish losing.',
 n6:'He wants to move our game under the trees. I told him he can carry the table himself.',
 n7:'My sister did the late shift on the hill yesterday. First time she’s walked home in months.'
};
export function localLine(g,q){
 const id=districtAt(q.pos,!!g.world.uptown?.survey);
 if(g.city.territories?.liberated(id)&&streetNews[q.id])return streetNews[q.id];
 return q.line
}

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const turn=(r,y,dt)=>{const d=y-r.rotation.y;r.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(d),Math.cos(d)),-dt*5,dt*5)};

function route(g,x,z,u,v){
 const at=(x,z)=>V(x,g.world.groundAt(x,z),z);
 const a=at(x,z),b=at(u,v),path=g.nav.path(a,b,{maxNodes:1100});
 if(!path||path.length<2||Math.abs(path[0].y-a.y)>1.5||Math.abs(path.at(-1).y-b.y)>1.5)return;
 const lengths=[0];
 for(let i=1;i<path.length;i++)lengths.push(lengths.at(-1)+path[i].distanceTo(path[i-1]));
 const length=lengths.at(-1);
 if(length>a.distanceTo(b)*2.4||length<3)return;
 return {length,point(d,out){
  let k=1;
  while(k<path.length-1&&lengths[k]<d)k++;
  return out.lerpVectors(path[k-1],path[k],(d-lengths[k-1])/(lengths[k]-lengths[k-1]))
 }}
}
function streetLife(u){
 if(!u?.survey)return {homes:neighbours,paths:walks,table:[-342.5,-517]};
 // Anchor the neighbours to the surveyed pavements. Leave the original
 // twelve Old Town walks intact. Boulevard passers-by have their own routes.
 const [avenue,hill]=u.roads,table=u.along(avenue,2878,-13);
 const homes=neighbours.map(row=>row.slice());
 const move=(i,[x,z],line)=>{
  homes[i][0]=x;homes[i][1]=z;
  if(line)homes[i][4]=line
 };
 move(3,u.along(avenue,815,-12.8),'At the checkpoint they called me by my old job. The hotel closed two winters ago.');
 move(4,u.along(avenue,1550,12.8),'They wrote down my plate. I sold that car last autumn and they still stop me.');
 move(5,[table[0]-1,table[1]]);
 move(6,[table[0]+1,table[1]]);
 move(7,u.along(hill,1122,-12.8),'The men who check the permits ride up for free. My sister buys a ticket both ways.');
 return {homes,paths:walks.slice(0,12),table}
}

export function installResidents(g){
 const {world:w,player:p,bus}=g,{homes,paths,table}=streetLife(w.uptown);
 const board=nardi(g,table),forward=V(),ray=V(),down=V(0,-1,0);
 board.matches={};
 const people=[],helped=new Set();
 let saveIn=0,chat=0,visitor=0;
 for(const [i,[x,z,u,v]] of paths.entries()){
  const leg=route(g,x,z,u,v);if(!leg)continue;
  // This lane starts at Ketevan's own nav point. Leave working room
  // between them on the pavement, clear of the disconnected stoop.
  const track=i===6?{length:leg.length-.64,point:(d,out)=>leg.point(d+.64,out)}:leg;
  const d=track.length*((i*13)%29)/29;
  people.push({id:'w'+i,variant:(i*5)%6,pos:track.point(d,V()),track,d,dir:i%2?1:-1,speed:1+i%4*.13,
   open:[5,7,10,15][i%4],close:[22,18,20,24][i%4],wait:0,fear:0})
 }
 for(const [i,[x,z,variant,name,line]] of homes.entries()){
  const wanted=V(x,w.groundAt(x,z),z),spot=g.nav.nearest(wanted,3);
  if(!spot||Math.abs(spot.y-wanted.y)>1.5)continue;
  const pos=i===5||i===6?wanted:V().copy(spot);
  people.push({id:'n'+i,variant,name,line,pos,open:i<3?5:6,close:22,wait:0,fear:0})
 }
 for(const q of people)q.lane=q.id==='n4'&&w.uptown?.survey?deskLane:residentLane[q.id]||0;
 const sling=slingVisit(people,helped);
 function scare(at,r){
  if(!at)return;
  for(const q of people)if(!q.indoors&&q.pos.distanceToSquared(at)<r*r){
   q.fear=7+(+q.id.slice(1)%5);q.wait=0;
   if(q.track){
    q.track.point(Math.min(q.track.length,q.d+.2),forward);
    q.dir=forward.sub(q.pos).dot(ray.subVectors(q.pos,at))>=0?1:-1
   }
  }
 }
 bus.on('shot',e=>scare(e.pos,e.suppressed?7:38));
 bus.on('explosion',e=>scare(e.pos,65));
 function talk(q){
  chat=3.4;q.actor.play('talk');
  const request=(q.id==='n1'||q.id==='n5')&&!helped.has(q.id);
  let text=localLine(g,q);
  if(q.id==='n1'&&!helped.has(q.id)){
   if(p.medkits<1)text='Our neighbour fell on the steps. Can you spare a bandage?';
   else{
    p.medkits--;text='Bless you. I’ll bind his arm before the soldiers come back.';
    helped.add(q.id);sling.start();g.city.progression?.award('resident.bandage',{xp:75,cash:0,rep:3,district:'stairs'});saveIn=4
   }
  }else if(q.id==='n5'&&!helped.has(q.id)){
   text='My friend here hasn’t heard a voice on his set since they took the radios. Can you help?';
   if(g.city.jobs?.snapshot().bits===15){
    text='We heard the names. My sister’s was third. You brought her back to us.';
    helped.add(q.id);g.city.progression?.award('resident.rollcall',{xp:50,cash:15,rep:2,district:'vera'});saveIn=4
   }
  }else if(q.id==='n0'&&(g.mission.id==='stairs'||g.story.roaming))text=advice[visitor++%2];
  else if(q.id==='n2'&&g.mission.id==='stairs'&&g.story.roaming)text=advice[2];
  // Keep the active requests and their costs legible. News is delivered
  // on a separate conversation after a neighbour has received their help.
  if(!request){
   const news=g.city.consequences?.recall(q.pos);
   if(news){text=news;chat=5}
  }
  g.ui.subtitle(q.name,text,chat);
  bus.emit('dialogue',{speaker:q.name,text,channel:'talk',seconds:chat})
 }
 function offers(){
  p.addInteractable(civilianStart(g,{kind:'nardi',id:'vera-table',once:false,text:'Play Nardi with Vano',pos:board.position,radius:2.5,
   enabled:()=>p.mode==='walk'&&p.grounded&&chat<=0&&g.ai.alert==='calm'&&people.some(q=>q.id==='n5'&&q.actor&&!q.fear),
   onUse:()=>sitDown(g,board)}));
  for(const q of people)if(q.name){
   const available=()=>!!q.actor&&!(q.lane&closedLanes(g));
   const add=(give,text)=>p.addInteractable({id:'neighbour-'+q.id,once:false,text,pos:q.pos,
    enabled:()=>available()&&!(q.id==='n1'&&sling.treating)&&!q.fear&&chat<=0&&p.mode==='walk'&&g.ai.alert==='calm'&&
     (q.id==='n1'&&p.medkits>0&&!helped.has(q.id))===give,
    onUse:()=>{if(available())talk(q)}});
   add(false,'Talk to '+q.name);
   if(q.id==='n1')add(true,'Give Ketevan a bandage (1)')
  }
 }
 bus.on('reset',offers);
 function update(dt){
  if(dt<=0||g.state!=='playing')return;
  chat-=dt;
  if(saveIn>0&&(saveIn-=dt)<=0&&!g.city.save())saveIn=5;
  const hour=g.city.weather?.hour??7;
  board.visible=p.pos.distanceToSquared(board.position)<38*38;
  if(g.renderer&&board.visible)board.populate();
  const closed=closedLanes(g);
  for(const q of people){
   const d2=p.pos.distanceToSquared(q.pos),awake=hour>=q.open&&hour<q.close;
   if(q.lane&closed){
    if(q.actor){q.actor.dispose();q.actor=null}
    q.indoors=d2<58**2;q.fear=0;continue
   }
   // Reopen on the next visit, not in front of the player on the very
   // frame a sentry falls. Preserve saved track positions until then.
   if(q.indoors&&d2<58**2)continue;
   q.indoors=false;
   if(q.fear>0)q.fear=Math.max(0,q.fear-dt);
   // Do not pop in or despawn as a shift changes within touching distance.
   const show=d2<=(q.actor?68:58)**2&&(awake||q.actor&&d2<16**2);
   if(!show&&q.actor){q.actor.dispose();q.actor=null}
   if(!awake&&!show)continue;
   if(show&&!q.actor){
    // The first walker passes Vakhtang at the Baths spawn. Give him a
    // different face and scarf, keeping q.variant for his original pauses.
    const variant=q.id==='w0'?3:q.variant;
    q.actor=g.actors.spawn('civilian',{variant,id:'resident-'+q.id});
    q.actor.setWeaponVisible(false);q.actor.root.position.copy(q.pos);
    q.actor.root.rotation.y=q.id==='n5'?-Math.PI/2:q.id==='n6'?Math.PI/2:0;
    q.panic=false;q.actor.play('idle')
   }
   const a=q.actor;
   if(q.track){
    if(g.vehicles?.mine&&d2<8**2&&g.vehicles.mine.body.speed>3&&q.fear<1)scare(p.pos,8);
    const speed=q.wait>0?0:q.fear?3.9:d2<1.15?0:q.speed;
    if(q.wait>0)q.wait-=dt;
    q.d=T.MathUtils.clamp(q.d+q.dir*speed*dt,0,q.track.length);
    if(speed&&(q.d<=0||q.d>=q.track.length)){
     q.dir=-q.dir;q.wait=2+q.variant;
     if(q.fear)q.wait=q.fear
    }
    q.track.point(q.d,q.pos);
    if(a){
     ray.copy(q.pos);ray.y+=.7;
     const ground=g.physics.raycast(ray,down,1.5);
     if(ground&&Math.abs(ground.point.y-q.pos.y)<.55)q.pos.y=ground.point.y;
     q.track.point(T.MathUtils.clamp(q.d+q.dir*.5,0,q.track.length),forward);
     if(q.id!=='w6'||!sling.treating)turn(a.root,face(q.pos,d2<1.15&&!q.fear?p.pos:forward),dt);
     a.setMove(speed)
    }
   }else if(a){
    const to=d2<3.5**2?p.pos:q.id==='n5'||q.id==='n6'?board.position:null;
    if(to&&(q.id!=='n1'||!sling.treating))turn(a.root,face(q.pos,to),dt);
    if(!!q.fear!==!!q.panic){q.panic=!!q.fear;a.play(q.fear?'panic':'idle')}
    if(!q.fear&&d2>=3.5**2&&q.wait<=0){
     a.play(q.id==='n5'||q.id==='n6'?'talk':'idle');q.wait=7+q.variant
    }
    q.wait-=dt
   }
   if(a){a.root.position.copy(q.pos);pedestrianImpact(g,a)}
  }
  sling.update(dt,hour,g.ai?.alert==='calm')
 }
 return {update,people,table:{x:table[0],z:table[1],label:'Nardi with Vano'},snapshot:()=>({nardi:board.matches,helped:[...helped],...(sling.pending?{bandagePending:true}:{}),paths:people.filter(q=>q.track).map(q=>[q.id,q.d,q.dir,q.wait])}),
  restore(s){
   board.matches={full:s?.nardi?.full===true,0:resume(s?.nardi?.[0]),1:resume(s?.nardi?.[1])};
   helped.clear();for(const id of ['n1','n5'])if(s?.helped?.includes?.(id))helped.add(id);
   sling.restore(s?.bandagePending);
   for(const q of people){
    const v=Array.isArray(s?.paths)&&s.paths.find(a=>a?.[0]===q.id);
    if(!q.track||!v||!Number.isFinite(v[1]))continue;
    q.d=T.MathUtils.clamp(v[1],0,q.track.length);q.dir=v[2]===-1?-1:1;q.wait=Number.isFinite(v[3])?T.MathUtils.clamp(v[3],0,12):0;
    q.track.point(q.d,q.pos)
   }
  }}
}
