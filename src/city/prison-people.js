// The doors are live solids, not links in the static city nav. Start on each
// cell's actual axis. Outside the wing the escort retraces the player's path.
import {Vector3} from 'three';
import {CELLS} from './prison-hall.js';

const near=(a,b,d)=>a.distanceToSquared(b)<d*d;
const following=q=>q.state==='following'||q.state==='held';
const SPEEDS=[3.6,3.64,3.52,3.64,3.52,3.42,3.6,3.54,3.46,3.58,3.48,3.38];
const RIOT_PLAN=[[1,.15,1],[3,.25,0],[6,.7,1],[9,.85,0],[7,1.3,1],[4,1.5,0],[2,1.95,1],[10,2.15,0],[8,2.6,1],[5,2.85,0],[11,3.55,0]];

export function createPrisonPeople(g,site){
 const {player:p}=g,{id,at}=site,variant=site.variant??0;
 const crowd=[3,1,0,4,2,5].filter(v=>v!==variant);
 const prisoners=CELLS.map(({x,z},index)=>{
  const home=at(x,z),doorLane=x<0?-.48:.48;
  const yardLane=(x<0?-1:1)*[.55,1.55,1.05][index%3];
  // Main aisle fans across the clear centre yard; covert flank exits the west wicket.
  // Never send a runner diagonally through cell bars or door jambs.
  const main=[at(x,-11.5),at(doorLane,-11.5),at(doorLane,-2),at(yardLane,12),at(yardLane,25),at(doorLane,30)];
  const covert=[at(x,-12.35),at(-22,-12.35),at(-22,24),at(-23,27),at(-23,30)];
  return {index,home,routes:[main,covert],route:main,branch:0,speed:SPEEDS[index],pos:home.clone(),
   name:index?'Detainee '+index:site.name,
   variant:index?crowd[(index-1)%crowd.length]:variant,state:'locked',held:false}
 });
 const target=prisoners[0],a=new Vector3(),b=new Vector3(),ray=new Vector3();
 let remove,live=false,trail=[],timer=0;
 const onFoot=()=>p.alive&&p.mode==='walk'&&!p.carrying&&!g.vehicles?.mine;
 function dispose(q){q.actor?.dispose();q.actor=null}
 function spawn(q){
  const r=q.actor=g.actors.spawn('civilian',{id:'prison-'+id+'-'+q.index,variant:q.variant});
  r.root.position.copy(q.pos);r.root.name=q.name;r.setWeaponVisible(false);r.play('idle');
  turn(q,q.route[0],1);r.setMove(0,0,q.held)
 }
 function turn(q,to,dt){
  const r=q.actor?.root;if(!r)return;
  const d=Math.atan2(q.pos.x-to.x,q.pos.z-to.z)-r.rotation.y;
  r.rotation.y+=Math.max(-dt*9,Math.min(dt*9,Math.atan2(Math.sin(d),Math.cos(d))))
 }
 function step(q,to,speed,dt,crouch=false){
  const d=q.pos.distanceTo(to);
  if(d>.01)turn(q,to,dt);
  q.pos.lerp(to,Math.min(1,dt*speed/(d||1)));
  if(q.actor){q.actor.root.position.copy(q.pos);q.actor.setMove(speed,0,crouch)}
  return d<=speed*dt
 }
 function toggle(held){
  if(!following(target)||target.held===held||!held&&g.city.prisons?.canResume?.(id)===false)return false;
  target.held=held;target.state=held?'held':'following';trail=[];timer=0;
  target.actor?.setMove(0,0,held);
  prompt();g.city.requestSave?.();return true
 }
 function prompt(){
  remove?.();remove=null;
  if(!following(target))return;
  const enabled=()=>live&&following(target)&&onFoot()&&near(target.pos,p.pos,2.25)&&(!target.held||g.city.prisons?.canResume?.(id)!==false);
  remove=p.addInteractable({id:'escort-'+id,kind:'escort',pos:target.pos,radius:2.2,once:false,hold:.25,
   text:target.held?'Come with me · '+target.name:'Wait here · '+target.name,
   enabled,onUse(){if(enabled())toggle(!target.held)}})
 }
 function follow(index=0){
  if(index!==0||target.state!=='locked')return false;
  target.state='following';timer=0;trail=[];prompt();return true
 }
 // Same-lane runners share their path after turning into the hall. Reserve
 // space at the merge and exit from live positions, including a partially saved run.
 function arrival(q,k){
  if(q.leg>k)return null;
  let d=q.pos.distanceTo(q.route[q.leg]);
  for(let i=q.leg+1;i<=k;i++)d+=q.route[i-1].distanceTo(q.route[i]);
  return d/q.speed+Math.max(0,q.wait)
 }
 function start(q,delay,branch=0){
  if(!q?.index||q.state!=='locked')return false;
  q.branch=branch;q.route=q.routes[branch];q.wait=delay;q.leg=0;
  const sign=Math.sign(CELLS[q.index].x),last=q.route.length-1;
  const same=prisoners.filter(r=>r.state==='running'&&r.branch===branch&&
   (branch===1||Math.sign(CELLS[r.index].x)===sign));
  for(let pass=0;pass<24;pass++){
   let bump=0;
   for(const r of same){
    for(let k=1;k<=last;k++){
     const tr=arrival(r,k);
     if(tr===null)continue;
     const tq=arrival(q,k);
     if(Math.abs(tq-tr)<.52)bump=Math.max(bump,tr+.52-tq)
    }
    const t1r=arrival(r,1),tEr=arrival(r,last);
    if(t1r!==null&&tEr!==null){
     const t1q=arrival(q,1),tEq=arrival(q,last);
     if(t1q>t1r&&tEq<tEr+.52)bump=Math.max(bump,tEr+.52-tEq);
     else if(t1q<t1r&&tEq>tEr-.52)bump=Math.max(bump,t1r+.52-t1q)
    }
   }
   if(branch===1&&CELLS[q.index].z>-12){
    const cross=at(CELLS[q.index].x,-11.5);
    const tq=q.pos.distanceTo(cross)/q.speed+Math.max(0,q.wait);
    for(const r of prisoners){
     if(r.state!=='running'||r.branch!==0||r.leg>1||CELLS[r.index].x>=CELLS[q.index].x)continue;
     let d=null;
     if(r.leg===0)d=r.pos.distanceTo(r.route[0])+r.route[0].distanceTo(cross);
     else if(r.pos.distanceTo(r.route[1])>cross.distanceTo(r.route[1]))d=r.pos.distanceTo(cross);
     if(d===null)continue;
     const tr=d/r.speed+Math.max(0,r.wait);
     if(Math.abs(tq-tr)<.65)bump=Math.max(bump,tr+.65-tq)
    }
   }
   if(!bump)break;
   q.wait+=bump
  }
  q.state='running';return true
 }
 function release(){
  let n=0;
  for(const [index,delay,branch] of RIOT_PLAN)if(start(prisoners[index],delay,branch))n++;
  return n
 }
 const releaseOne=i=>Number.isInteger(i)&&start(prisoners[i],.15,0);
 function escape(q,gate=site.exit){
  q.state='escaped';q.held=false;q.time=0;q.gate=gate;
  if(!q.index)prompt();
  g.bus.emit('city:prisonEscape',{site:id,index:q.index,name:q.name,escort:!q.index})
 }
 // Check for jambs at shoulder width before shortening the trail.
 function clear(from,to){
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
  if(Math.abs(to.y-from.y)>1.15)return false;
  if(d<.05)return true;
  ray.set(dx/d,0,dz/d);
  for(const side of [-.23,.23,0]){
   a.set(from.x+side*ray.z,from.y+.68,from.z-side*ray.x);
   b.copy(to);b.y=to.y+.68;b.x+=side*ray.z;b.z-=side*ray.x;
   if(!g.physics.lineOfSight(a,b))return false
  }
  return true
 }
 function guide(dt){
  const q=target,v=q.pos,foot=onFoot(),crouch=q.held||p.crouched;
  if(q.held||!foot||!near(v,p.pos,32)){q.actor?.setMove(0,0,crouch);return}
  if(near(v,site.exit,2.7)&&near(p.pos,site.exit,4)&&clear(v,site.exit))return escape(q);
  if(near(v,site.covert,2.7)&&near(p.pos,site.covert,4)&&clear(v,site.covert))return escape(q,site.covert);
  if((timer-=dt)<=0){
   timer=.16;
   if(!trail.length||!near(trail.at(-1),p.pos,.48))trail.push(p.pos.clone());
   if(trail.length>60)trail.shift();
   if(clear(v,p.pos))trail=[p.pos.clone()];
   else if(!clear(v,trail[0])){
    // Reload, a missed turn, or a player climbing over a wall. Never warp or copy a vault.
    const path=g.nav.path(v,p.pos,{maxNodes:480});
    if(!path?.length||path.some(n=>n.link)||!near(path[0],v,1.2)||!near(path.at(-1),p.pos,1.5)||!clear(v,path[0]))trail=[];
    else trail=path
   }
  }
  while(trail.length&&near(v,trail[0],.13))trail.shift();
  if(!trail.length||trail.length===1&&near(v,p.pos,1.25)){
   q.actor?.setMove(0,0,crouch);if(!near(v,p.pos,.1))turn(q,p.pos,dt);return
  }
  const speed=crouch?2.05:near(v,p.pos,3)?2.4:4.8;
  if(step(q,trail[0],speed,dt,crouch))trail.shift()
 }
 // The high apron has a single ramp. Stay inside the rails all the way to
 // the street, even on a sparse nav bake. Keep the two files separate.
 function home(q,dt){
  if(!q.actor)return;
  if(!q.time){
   const covert=q.gate===site.covert,x=covert?-23:0;
   // Leave each a distinct strip even if the player follows them all the way to the road.
   const lane=(CELLS[q.index].x<0?-1:1)*(.36+(q.index%3+(q.index>=6?3:0))*.72);
   q.away=q.index?(covert?[at(-23,34),at(-23,36)]:[]):[q.gate,at(x,34)];
   q.away.push(at(lane,36),at(lane,40));
   const end=site.approach?site.approach.distanceTo(at(0,0).setY(site.approach.y)):40;
   // In Sololaki the alley narrows to a single file at house 903. The
   // twelve dispersal lanes fit the ramp but not the corner beyond it.
   const limit=site.id==='stairs'?Math.min(end,86):end;
   for(let d=43;d<limit;d+=3){
    const v=at(lane,d);
    v.y=g.world.groundAt(v.x,v.z);
    if(!Number.isFinite(v.y)||Math.abs(v.y-q.away.at(-1).y)>3.5)break;
    q.away.push(v)
   }
  }
  q.time+=dt;
  if(q.away?.length){if(step(q,q.away[0],q.index?q.speed:3.2,dt))q.away.shift()}
  else q.actor.setMove(0);
  if(q.time>3&&g.city.armyDay?.unseen(q.pos,2,110)||q.time>12&&!near(q.pos,p.pos,40))dispose(q)
 }
 function update(dt,active=true){
  const show=active&&(near(p.pos,target.home,live?125:95)||following(target)&&near(target.pos,p.pos,90));
  if(!show&&live)prisoners.forEach(dispose);
  live=show;
  if(!active||!live&&!prisoners.some(q=>q.state==='running'))return;
  for(const q of prisoners){
   if(live&&!q.actor&&q.state!=='escaped')spawn(q);
   if(q.state==='running'){
    if((q.wait-=dt)>0)continue;
    if(step(q,q.route[q.leg],q.speed,dt)&&++q.leg===q.route.length)escape(q,q.branch===1?site.covert:site.exit)
   }else if(q.state==='escaped')home(q,dt);
   else if(following(q))guide(dt)
  }
 }
 function snapshot(){
  return {rows:prisoners.map(q=>q.state==='locked'?null:q.state==='escaped'?{state:q.state}:
   {state:q.state,at:q.pos.toArray(),...(q.index?{leg:q.leg,wait:Math.max(0,q.wait),...(q.branch?{branch:q.branch}:{})}:{})})}
 }
 function restore(s){
  timer=0;trail=[];
  for(const q of prisoners){
   dispose(q);q.away=null;q.state='locked';q.held=false;q.branch=0;q.route=q.routes[0];q.pos.copy(q.home);
   const r=s?.rows?.[q.index];
   if(!r)continue;
   if(r.state==='escaped'){q.state='escaped';continue}
   if(!Array.isArray(r.at)||r.at.length!==3||!r.at.every(Number.isFinite))continue;
   if(q.index){
    const branch=r.branch===1?1:0,route=q.routes[branch];
    if(r.state!=='running'||!Number.isInteger(r.leg)||!route[r.leg])continue;
    q.branch=branch;q.route=route;q.leg=r.leg;q.wait=Number.isFinite(r.wait)?Math.min(12,Math.max(0,r.wait)):0
   }else if(!following(r))continue;
   const pos=a.fromArray(r.at);if(q.index&&!near(pos,q.home,130))continue;
   q.state=r.state;q.held=q.state==='held';q.pos.copy(pos)
  }
  prompt()
 }
 g.bus.on('reset',()=>{prisoners.forEach(dispose);live=false;prompt()});
 return {prisoners,update,release,releaseOne,follow,hold:()=>toggle(true),resume:()=>toggle(false),
  get escort(){return following(target)?target:null},snapshot,restore}
}
