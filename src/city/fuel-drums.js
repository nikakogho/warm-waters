import {drumArt} from './fuel-drum-art.js';

// Front and rear pairs across forts, prisons & military bases. Keep well off
// flags, alarm cabinets, centre-line patrols and consoles. Pairs cannot cook off across sites.
const pairs={
 depot:[[10,.5],[14,2.35]],
 fuel:[[13.8,-4.75],[17.85,-1.3]],
 radio:[[10.8,-5.2],[14.2,-1.8]],
 barracks:[[-11.8,-4.6],[-15.2,-1.4]],
 prison:[[12.6,-4.2],[15.8,-.8]]
};
const prisonPairs=[[14.5,16.5],[17.8,19.2]];
const basePairs=[[12.5,42.5],[15.8,45.2],[-15.5,29.0],[-18.8,26.2]];
const fuse=1.55,chain=.82,radius=5.55;
const raised=(pos,h)=>pos.clone().setY(pos.y+h);

// Cap hits matter from the roof, and near misses must respect intervening cover.
export function drumRange(pos,o,d,max){
 const x=o.x-pos.x,y=o.y-pos.y,z=o.z-pos.z;
 const a=d.x*d.x+d.z*d.z,b=x*d.x+z*d.z,c=x*x+z*z-.4**2;
 let lo=0,hi=max;
 if(a>1e-10){
  const disc=b*b-a*c;
  if(disc<0)return Infinity;
  const h=Math.sqrt(disc);
  lo=Math.max(lo,(-b-h)/a);hi=Math.min(hi,(h-b)/a)
 }else if(c>0)return Infinity;
 if(Math.abs(d.y)>1e-6){
  const t=-y/d.y,u=(1.1-y)/d.y;
  lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))
 }else if(y<0||y>1.1)return Infinity;
 return lo<=hi?lo:Infinity
}
export function installFuelDrums(g,art=drumArt){
 const {world:w,player:p}=g,u=w.uptown;
 if(!u?.survey||!u.forts?.length){
  let archive;return {snapshot:()=>archive,restore(s){archive=s},scan:()=>null}
 }
 const drums=[],solids=[];
 g.physics.walkCylinders=()=>active()?solids:null;
 const ball=()=>g.weapons.ball;
 const save=()=>g.city.requestSave?.();
 const active=()=>g.mission.id==='stairs'&&g.story.roaming;
 function draw(d){
  const n=solids.indexOf(d);
  if(d.state==='spent'){if(n>=0)solids.splice(n,1)}
  else if(n<0)solids.push(d);
  d.paint(d.state,active()?p.pos.distanceToSquared(d.pos):Infinity)
 }
 function addDrum(id,pos){
  const d={id,pos,height:1.1,radius:.4,mid:raised(pos,.64),top:raised(pos,1.02),paint:art(g,pos),state:'ready',smoke:0,
   intersect:(o,dir,max)=>active()&&d.state!=='spent'&&p.pos.distanceToSquared(pos)<=110**2?drumRange(pos,o,dir,max):Infinity,
   arm(by,source){
    if(!active()||d.state==='spent')return;
    // Double-tapping an already-burning drum with a player shot detonates it immediately.
    if(d.state==='lit'){if(by==='player'&&!source&&d.left>.08)d.left=.05;return}
    if(source&&source.distanceToSquared(d.mid)>1&&!g.physics.lineOfSight(raised(source,.14),d.mid))return;
    d.state='lit';d.by=by==='enemy'?'enemy':'player';d.chained=!!source;d.left=source?chain:fuse;d.puff=0;
    g.weapons?.slicks?.spill?.(d.pos,null,{id:'drum:'+d.id,length:6.5});
    g.audio?.playAt?.('impact_metal',d.mid,{volume:.8,pitch:.68});
    g.bus.emit('noise',{pos:d.mid.clone(),radius:12,kind:'fire'});
    draw(d);save()
   }};
  drums.push(d);draw(d)
 }
 for(const fort of u.forts){
  if(!Object.hasOwn(pairs,fort.id))continue;
  for(const [i,coords] of pairs[fort.id].entries())addDrum('drum-'+fort.id+'-'+i,fort.at(...coords))
 }
 for(const site of u.prisons||[]){
  for(const [i,coords] of prisonPairs.entries())addDrum('drum-prison-'+site.id+'-'+i,site.at(...coords))
 }
 for(const site of u.bases||[]){
  for(const [i,coords] of basePairs.entries())addDrum('drum-base-'+site.id+'-'+i,site.at(...coords))
 }
 function sync(){
  for(const d of drums){
   if(d.state==='spent')ball().gone.add(d.id);else ball().gone.delete(d.id);
   draw(d)
  }
 }
 g.bus.on('reset',()=>{
  if(g.mission.id==='stairs'){
   const list=w.markers.explosives;
   for(const d of drums)if(!list.some(m=>m.id===d.id))list.push(d);
   sync()
  }else for(const d of drums)draw(d)
 });
 function explode(d){
  d.state='spent';d.smoke=5;d.puff=0;
  if(p.pos.distanceToSquared(d.pos)<115**2)g.city.steam?.burn?.(d.pos);
  ball().gone.add(d.id);draw(d);
  // A delayed chain still belongs to the shooter. AI uses this flag for
  // damage credit only during the synchronous explosion call.
  const ai=g.ai.debug,prior=ai.ownBlast;
  try{
   ai.ownBlast=d.by==='enemy';
   ball().explode(d.mid,radius,136,d.by)
  }finally{ai.ownBlast=prior}
  save()
 }
 let next=0;
 function update(dt){
  if(dt<=0||!active())return;
  next-=dt;
  for(const d of drums){
   if(next<=0)draw(d);
   if(d.state==='lit'){
    if((d.left-=dt)<=0){explode(d);continue}
    if((d.puff-=dt)<=0){
     d.puff=.054;
     const fx=g.weapons.fx;
     fx.flame(d.top,1.45,1.3);fx.smoke(d.top,.64,.2);
     fx.light(d.top,d.left<.45?8:3,.065)
    }
   }else if(d.smoke>0){
    d.smoke-=dt;
    if((d.puff-=dt)<=0){
     d.puff=.135;g.weapons.fx.smoke(d.mid,1.18,.16)
    }
   }
  }
  if(next<=0)next=.28
 }
 function hit(eye,dir,max){
  if(!active())return null;
  let best=null;
  for(const x of drums){
   const distance=x.intersect(eye,dir,max);
   if(distance<Infinity){best={distance,x};max=distance}
  }
  return best
 }
 function scan(eye,dir,depth){
  const match=hit(eye,dir,Math.min(depth,110));
  if(!match||g.city.steam?.blocks?.(eye,match.x.mid))return null;
  return {distance:match.distance,label:match.x.state==='lit'?'Fuel burning · Get clear':'Fuel drum · Delayed blast · Chains'}
 }
 function snapshot(){
  return drums.filter(d=>d.state!=='ready').map(d=>d.state==='spent'?{id:d.id}:{id:d.id,left:d.left,by:d.by,...(d.chained?{chained:true}:{})})
 }
 function restore(s){
  for(const d of drums){
   const row=Array.isArray(s)&&s.find(x=>x?.id===d.id);
   d.state=!row?'ready':Number.isFinite(row.left)&&row.left>0?'lit':'spent';
   d.smoke=d.puff=0;
   if(d.state==='lit'){
    d.chained=row.chained===true;d.left=Math.min(d.chained?chain:fuse,row.left);d.by=row.by==='enemy'?'enemy':'player'
   }
  }
  sync()
 }
 // Only a burning drum is a cue. Leave a reaction beat, even on a chain.
 function dangerAt(pos){
  if(!active())return null;
  for(const d of solids)if(d.state==='lit'&&d.left<= (d.chained?chain:fuse)-.25&&
    d.mid.distanceToSquared(pos)<radius*radius)return d.mid;
  return null
 }
 return {scan,hit,snapshot,restore,update,dangerAt}
}
