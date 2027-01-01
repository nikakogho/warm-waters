// Attachments lying in the level: a small open tin a step from an existing marker, [E] fits the thing to its gun. Positions: FINDS only
// (to become mission data). near: marker the spot is searched around; weapon: the gun it is for (left out: W.fitFor picks one).
import {ATTACH} from './defs.js';import {suppressor,redDot} from './models/attachments.js';import {Part,box} from './geo.js';
export const FINDS=[{id:'suppressor',att:'suppressor',weapon:'ak',near:m=>m.ammoCrates?.[1]||m.ammoCrates?.[0]},{id:'reddot',att:'reddot',weapon:'ak',near:m=>m.medkits?.[2]||m.medkits?.[0]}];
export function createFinds(ctx,W,ball){const{THREE,bus,physics}=ctx,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=ball.mats,DOWN=V(0,-1,0),UP=V(0,1,0),turn=new THREE.Quaternion(),a=V(),b=V(),c=V(),left={},spots={},undo=[];
 const tin=()=>{const p=new Part();p.add(box(.30,.012,.17,.002),'steel',0x59623f,{p:[0,.006,0]});for(const s of[-1,1]){p.add(box(.30,.075,.008,.002),'steel',0x59623f,{p:[0,.0375,s*.081]});p.add(box(.008,.075,.17,.002),'steel',0x59623f,{p:[s*.146,.0375,0]})}p.add(box(.30,.008,.17,.002),'steel',0x59623f,{p:[0,.150,.105],r:[1.35,0,0]});return p.build(M)};
 // The pale insert lifts out with the attachment. Its blue and cream straps
 // fold across both faces of the lid and the front rim. One cloth batch.
 const insert=()=>{
  const p=new Part(),tilt=1.35-Math.PI/2;
  p.add(box(.276,.034,.146,.006),'cloth',0xe1cfa0,{p:[0,.028,0],wear:0});
  for(const [x,w,col] of [[-.084,.056,0x2967a8],[-.043,.026,0xffe8b3]]){
   const tape=(h,pos,r)=>p.add(new THREE.PlaneGeometry(w,h),'cloth',col,{p:pos,r:[r,0,0],wear:0});
   for(const side of [-1,1]){
    const t=side*.005;
    tape(.165,[x,.15-Math.sin(tilt)*t,.105+Math.cos(tilt)*t],tilt+(side<0?Math.PI:0))
   }
   tape(.066,[x,.038,-.086],Math.PI)
  }
  return p.build(M,'tool wrap')
 };
 const model={suppressor(){const g=suppressor(M);g.rotation.set(0,Math.PI/2,0);g.position.set(.085,.064,0);return g},reddot(){const g=redDot(M,[0,0,0],.030,-.4,false);g.rotation.y=.7;g.position.set(0,.045,0);return g}};
 // open, walkable ground in sight of the marker, clear of the other things to pick up. Level if there is any; on a street that slopes
 // everywhere (the city's Sololaki lanes) up to about 26 degrees, where the tin lies along the ground
 function find(m){const k=ctx.world.markers,all=[...k.ammoCrates||[],...k.medkits||[],...[...k.intel||[],...k.alarms||[],...k.cages||[]].map(i=>i.pos),...Object.values(ctx.player._?.traps?.spots||{}).map(s=>s.pos),...Object.values(spots).filter(s=>s.g.visible).map(s=>s.pos)];
  for(const level of[.96,.9])for(const r of[1.8,2.3,3,3.8,5])for(let i=0;i<16;i++){const t=i*Math.PI/8+.2,n=ctx.nav.nearest(a.set(m.x+Math.cos(t)*r,m.y,m.z+Math.sin(t)*r),.8);if(!n||Math.abs(n.y-m.y)>.7)continue;const g=physics.raycast(b.set(n.x,n.y+.6,n.z),DOWN,1.4);if(!g||g.normal.y<level)continue;const p=g.point.clone();if(all.some(x=>x.distanceTo(p)<1.4))continue;
   b.copy(p);b.y+=.15;if([0,1,2,3,4,5,6,7].some(j=>physics.raycast(b,c.set(Math.cos(j*.785),0,Math.sin(j*.785)),.35)))continue;if(!physics.lineOfSight(c.copy(m).setY(m.y+1.2),b.setY(p.y+.8)))continue;return{p,up:level<.96?g.normal.clone():UP}}return null}
 const show=id=>{const s=spots[id];if(s)s.thing.visible=left[id]>0},gun=F=>F.weapon?W.has(F.weapon,F.att)?null:F.weapon:W.fitFor(F.att);
 function place(){for(const f of undo)f();undo.length=0;for(const id in spots)spots[id].g.visible=false;if(!ctx.player.addInteractable)return;
  for(const F of FINDS){const m=F.near(ctx.world.markers),at=m&&find(m);left[F.id]=at?1:0;if(!at)continue;const p=at.p;let s=spots[F.id];if(!s){const g=ball.mk(tin),thing=ball.mk(()=>new THREE.Group().add(insert(),model[F.att]()));g.add(thing);g.scale.setScalar(1.5);s=spots[F.id]={g,thing,pos:V()}}s.pos.copy(p);s.g.position.copy(p);s.g.quaternion.setFromUnitVectors(UP,at.up).multiply(turn.setFromAxisAngle(UP,Math.atan2(m.x-p.x,m.z-p.z)+.4));s.g.visible=true;show(F.id);
   undo.push(ctx.player.addInteractable({kind:'supply',id:'find_'+F.id,pos:s.pos,radius:2.1,once:false,text:'Take the '+ATTACH[F.att].name.toLowerCase(),enabled:()=>left[F.id]>0&&!!gun(F),onUse(){const id=W.fit(F.att,gun(F));if(!id)return;left[F.id]=0;show(F.id);ctx.ui?.toast?.(ATTACH[F.att].name+' fitted · '+W.def(id).name,'info');bus.emit('pickup',{kind:'supply',id:F.id,pos:s.pos.clone()})}}))}}
 bus.on('reset',place); // after every system has reset: interact.reset() has dropped the old prompts by then
 return{spots,left,snapshot:()=>({...left}),restore(s){for(const id in left)if(Number.isFinite(s?.[id])&&spots[id]){left[id]=s[id];show(id)}}}}
