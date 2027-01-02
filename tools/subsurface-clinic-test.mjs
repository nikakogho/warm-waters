// West Clinic in the real survey: the long gallery, the Vera stairs, the rooms, the three inner doors, saves and navigation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {LINE,STREET,PLATES,buildClinic} from '../src/city/subsurface-clinic.js';
import {clinicDetail} from '../src/city/clinic.js';
import {tunnelLocks} from '../src/city/tunnel-locks.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),materials={opaque:m,cutout:m,farWall:m},save=globalThis.fetch;
let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:()=>8.52},B,C,materials,scene)}finally{globalThis.fetch=save}
const sub=u.subsurface,c=sub.clinic,ph=new Physics();ph.build(C.build());
const at=(x,z,y)=>new Vector3(x,y??u.ground(x,z),z);
function walk(points,height=1.85,speed=4){
 const motor=new Motor(ph),pos=points[0].clone(),v=new Vector3();motor.grounded=true;
 for(const goal of points.slice(1)){
  const dx=goal.x-pos.x,dz=goal.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)/speed*40);
  for(let i=0;i<n;i++){
   v.set(dx/n*40,0,dz/n*40);motor.move(pos,v,height,1/40);
   assert.ok(motor.grounded&&!motor.hitWall&&motor.headroom(pos,height),'blocked '+pos.toArray())
  }
  assert.ok(pos.distanceTo(goal)<.2,'reached '+pos.toArray()+' instead of '+goal.toArray())
 }
}
const both=(p,...q)=>{walk(p,...q);walk([...p].reverse(),...q)};
const rustaveli=[at(-909,-824),at(-909,-786,16.5),at(-921,-786,16.5),...LINE.map(([x,z,y])=>at(x,z,y))];
const vera=[c.at(-6,1.9),c.at(-6,-13),at(STREET.x,STREET.z+12,sub.mouths[4].pos.y-6.6),at(STREET.x,STREET.z-2)];
const hall=[c.at(15,0),c.at(12,1.9),c.at(-6,1.9)];
const open=()=>sub.prepNav(ph);
const shut=(extra={})=>sub.bind({physics:ph,scene,world:{materials},...extra}).filter(d=>d.id.startsWith('clinic-'));

test('the Vera opening is an ordinary verge cell, clear of posts, compounds, the metro and churches',()=>{
 const {pos,dir,district}=sub.mouths[4],far=(x,z)=>Math.hypot(x-pos.x,z-pos.z);
 assert.equal(district,'vera');assert.equal(dir,1);assert.ok(pos.z<-1710);assert.ok(u.distance(pos.x,pos.z+3)>15);
 for(const q of [...u.war,...u.forts,...u.prisons,...u.bases])assert.ok(far(q.x,q.z)>45,q.id+' '+far(q.x,q.z));
 for(const [id,q] of Object.entries(u.chapters))assert.ok(far(...(Array.isArray(q)?q:[q.x,q.z]))>45,id);
 assert.ok(far(-1713.61,-1730.38)>45,'metro portal');
 assert.ok(far(u.avenueChurch.x,u.avenueChurch.z)>100,'church');
 // straight across from the middle of the avenue, and along the pavement from both sides
 const road=u.roads[0].reduce((a,b)=>Math.hypot(b[0]-pos.x,b[1]-pos.z+3)<Math.hypot(a[0]-pos.x,a[1]-pos.z+3)?b:a);
 both([at(...road),at(pos.x,pos.z-3),at(pos.x,pos.z+1.5,u.ground(pos.x,pos.z)-.82)]);
 for(const s of [-1,1])both([at(pos.x+s*5,pos.z-3),at(pos.x,pos.z-3),at(pos.x,pos.z+1.5,u.ground(pos.x,pos.z)-.82)]);
});
test('pavement to pavement on foot, Rustaveli to Vera and back, standing, with no door in the way',()=>{
 shut();                                                                        // all inner doors closed
 both([...rustaveli,...hall.slice(1),...vera.slice(1)]);
 both([...rustaveli,...hall.slice(1),...vera.slice(1)],1.2,7.3)
});
test('four metres of earth over every ceiling, no cracks at the bends, no sight of the street',()=>{
 let least=99,steps=0;
 for(const l of sub.legs.filter(l=>!l.breach&&(l.x<=-921||l.x===STREET.x))){
  if(l.stairs)continue;
  const last=l.end===c.y&&Math.abs(l.x+l.dx*l.n-c.x-c.halfX)<.01?2:0;          // there the side wall gives way to the hall
  for(let k=.5;k<l.n-last;k+=1.5){
   const x=l.x+l.dx*k,z=l.z+l.dz*k,y=l.y+(l.end-l.y)*k/l.n,g=u.ground(x,z);steps++;
   assert.ok(g!==undefined,'no street mesh over '+x+','+z);
   // the ramp under the Vera stairs rises to meet them
   if(l.x!==STREET.x)least=Math.min(least,g-y-2.95);
   assert.ok(!ph.lineOfSight(at(x,z,y+1.6),at(x,z,g+1.6)));
   for(const s of [-1,1])for(const h of [.05,1.5,2.9])assert.ok(!ph.lineOfSight(at(x,z,y+h),at(x-l.dz*s*2.6,z+l.dx*s*2.6,y+h)),'open wall at '+x+','+z)
  }
 }
 console.log('least earth over a ceiling: '+least.toFixed(2)+' m');assert.ok(steps>800);assert.ok(least>3.8,'only '+least);
 for(let i=1;i<LINE.length;i++){                                               // fans of rays around each joint
  const [x,z,y]=LINE[i-1];
  for(let a=0;a<360;a+=3){
   const r=a/57.2958,hit=ph.raycast(at(x,z,y+1.4),new Vector3(Math.cos(r)*.8,.6,Math.sin(r)*.8),60);
   assert.ok(hit&&hit.distance<8,'hole at bend '+i+' towards '+a)
  }
 }
 const door=c.at(c.halfX+1.2,.7,1.4);
 for(let a=0;a<360;a+=2){const r=a/57.2958,hit=ph.raycast(door,new Vector3(Math.cos(r)*.9,.43,Math.sin(r)*.9),80);assert.ok(hit&&hit.distance<8,'hole at the hall door towards '+a)}
 for(let x=-17;x<=17;x+=2)for(let z=-12;z<=12;z+=2){const p=c.at(x,z,2.6);assert.ok(!ph.lineOfSight(p,at(p.x,p.z,37.5)))}
});
test('shots and sight from the street and the metro forecourt end in the ground',()=>{
 for(const [x,z] of [[-1703,-1704],[-1713.6,-1741],[-1689,-1780],[-1683,-1741]]){
  const eye=at(x,z,(u.ground(x,z)??36)+1.6);
  for(const t of [c.at(-6,-8,1.2),c.at(5,0,1.2),c.at(4.5,-8,1.2),c.at(12,8,1.2)])assert.ok(!ph.lineOfSight(eye,t)&&!ph.lineOfSight(t,eye))
 }
});
test('the pass, the charge and the bolt each open one way into the records room, and the bolt is the short way out',()=>{
 const [card,blast,bolt]=shut();
 assert.deepEqual([card,blast,bolt].map(d=>[d.id,d.method,d.district,d.tier]),[['clinic-card','card','vera',1],['clinic-blast','blast','vera',1],['clinic-oneway','oneway','vera',1]]);
 assert.equal(bolt.normal.x,1);assert.ok(c.sealed(bolt.pos.x+1,bolt.pos.z)&&!c.sealed(bolt.pos.x-1,bolt.pos.z),'the bolt is on the records side');
 const desk=c.at(4.5,-10.9),ways=[[card,[c.at(4.5,1.9),desk]],[blast,[c.at(13.5,1.9),c.at(13.5,-8.5),c.at(4.5,-8.5),desk]],[bolt,[c.at(-6,-8.5),c.at(4.5,-8.5),desk]]];
 for(const [d,way] of ways){
  const [a,b]=[1,-1].map(s=>d.pos.clone().addScaledVector(d.normal,s*1.5).setY(c.y+1.4));
  for(const [other,w] of ways)if(other!==d)assert.throws(()=>walk(w),/blocked/);
  assert.throws(()=>walk(way),/blocked/);assert.ok(!ph.lineOfSight(a,b));
  d.setOpen(true);both(way);assert.ok(ph.lineOfSight(a,b));d.setOpen(false)
 }
 assert.ok(ph.lineOfSight(desk.clone().setY(c.y+1.6),c.ledger));assert.ok(ph.lineOfSight(c.at(-16.6,0,1.6),c.phone));assert.ok(ph.lineOfSight(c.at(15.8,-6.2,1.6),c.trolley))
});
test('a man with neither pass nor charge is never shut in: every open floor cell reaches both streets with the doors closed',async()=>{
 const {Nav}=await import('../src/core/nav.js');
 open();
 const nav=new Nav(ph);
 await nav.build({min:new Vector3(-1712,0,-1784),max:new Vector3(-1586,60,-1656)},{where:u.navWhere});
 const doors=shut({nav}),street=vera.at(-1),far=at(-1592,-1663.2,26),desk=c.at(4.5,-9.5);
 assert.ok(nav.path(far,street),'gallery to Vera');
 let cells=0;
 for(let x=-17;x<=17;x+=1)for(let z=-12;z<=12;z+=1){
  const p=c.at(x,z),n=nav.nearest(p,.6);
  if(!n||c.sealed(p.x,p.z)||Math.abs(n.y-c.y)>.3||c.sealed(n.x,n.z))continue;
  cells++;assert.ok(nav.path(new Vector3(n.x,n.y,n.z),street),'shut in at '+x+','+z)
 }
 assert.ok(cells>250,cells);
 assert.equal(nav.path(desk,street),null);
 for(const d of doors){d.setOpen(true);assert.ok(nav.path(desk,street),d.id);d.setOpen(false)}
 // and whoever is inside when a save is loaded can always draw the bolt
 walk([desk,c.at(4.5,-8.5),c.at(.9,-8.5)]);
 for(const e of clinicDetail(c)){assert.ok(nav.path(...e.patrol),e.id+' with the doors shut');walk(e.patrol);walk([...e.patrol].reverse())}
 for(const d of doors)d.setOpen(true);
 for(const e of clinicDetail(c))assert.ok(nav.path(...e.patrol),e.id+' with the doors open')
});
test('only the player’s own charge opens the operating room, from either side, and the state survives a save',()=>{
 const events=new Map(),player={pos:c.at(13.5,-2),alive:true,mode:'walk',addInteractable:()=>()=>{}};
 const g={physics:ph,scene,world:{materials},player,city:{},mission:{id:'stairs'},story:{roaming:true},bus:{on:(id,fn)=>events.set(id,fn)}};
 const locks=tunnelLocks(g,sub.bind(g)),boom=events.get('explosion'),is=()=>locks.isOpen('clinic-blast');
 for(const old of [undefined,{},{v:1,open:['relay-blast']}]){locks.restore(old);locks.update();assert.ok(!is()&&!locks.isOpen('clinic-card'))}
 boom({by:'enemy',pos:c.at(13.5,-3,.1),radius:6});locks.update();assert.ok(!is());
 boom({by:'player',pos:at(-1669.5,-1743,u.ground(-1669.5,-1743)),radius:10});locks.update();assert.ok(!is(),'from the street');
 boom({by:'player',pos:c.at(4.5,-3,.1),radius:6});locks.update();assert.ok(!is(),'at the pass door');
 for(const z of [-2.6,-5.4]){
  locks.restore({v:1,open:[]});locks.update();boom({by:'player',pos:c.at(13.5,z,.1),radius:6});locks.update();assert.ok(is(),'charge at '+z)
 }
 const saved=locks.snapshot();locks.restore({v:1,open:[]});locks.update();assert.ok(!is());locks.restore(saved);locks.update();assert.ok(is())
});
test('older saves: pavement over the new stairs steps aside, everything below keeps its place',()=>{
 const {x,y,z}=sub.mouths[4].pos;
 for(const p of [[x,u.ground(x,z+3),z+3],[x+2.1,y,z+3],[x,y,z+6]]){
  const [a,b,d]=u.resumePosition(p,13);assert.ok(d<z&&Math.abs(b-ph.groundAt(a,d,b+.5).point.y)<.03)
 }
 for(const p of [[x,y-3.2,z+6],c.at(5,-8).toArray(),c.at(-14,8.5).toArray(),[-1180,22.2,-1301],...sub.doors.map(d=>d.pos.toArray())])assert.deepEqual(u.resumePosition(p,13),p)
});
test('triangles stay modest and most of them stream',()=>{
 const count=(b,only)=>[...b.b].filter(([k])=>only==null||k.split('|')[1]===only).reduce((n,[,v])=>n+v.v/2-v.q,0);
 const nogate=()=>({}),none=()=>0,b=new Batch(),k=new Colliders();
 buildClinic(b,k,u,{run(){},apron:none,gate:nogate,legs:[]});
 const total=count(b),resident=count(b,'0'),solid=Object.values(k.s).reduce((n,a)=>n+a.length/9,0);
 console.log('clinic and long gallery: '+[total,resident,solid].join(' / ')+' triangles, resident, colliders');
 assert.ok(resident<1100&&total<11000&&solid<1300)
});
test('signs are Georgian first, in Mkhedruli only',()=>{for(const [ka,en] of PLATES){assert.match(ka,/^[\u10d0-\u10f0 ]+$/);assert.ok(en)}});
test('neither shots nor shouts pass through the ground, but they carry along the stairs and the galleries',()=>{
 const street=(x,z)=>at(x,z),{x,z}=STREET,hall=c.at(4,0,1.5),relay=sub.relay;
 assert.ok(sub.earth(hall,street(-1703,-1704))&&sub.earth(street(-1703,-1704),hall),'the post above the hospital');
 assert.ok(sub.earth(new Vector3(relay.x,relay.y+1,relay.z),street(relay.x,relay.z)),'the street above the relay');
 assert.ok(!sub.earth(hall,c.at(-15,8.5))&&!sub.earth(hall,at(-1590,-1662,26)),'along the passage');
 assert.ok(!sub.earth(street(x,z-3),street(x+20,z-8)),'on the street');
 const y=sub.mouths[4].pos.y;
 assert.ok(!sub.earth(at(x,z+6,y-3.2),street(x,z-2)),'half-way down the stairs');
 assert.ok(!sub.earth(at(x,z+11,y-6.3),at(x,z+4,y-2)),'from the foot of the stairs to a man on them')
});

import {nightBellSite} from '../src/city/night-bell-site.js';
test('Night Bell · Vera stair to all three wards, both controls and full pull clearance, locked clinic',()=>{
 shut();
 assert.equal(nightBellSite({world:{}}),null);
 const {board,cups,pulls,cut}=nightBellSite({world:{uptown:u}});
 const see=(from,to)=>assert.ok(ph.lineOfSight(from,to),'blocked view '+from.toArray()+' to '+to.toArray());
 const step=board.clone();step.x+=1.42;
 see(step.clone().add(new Vector3(0,1.6,0)),board.clone().add(new Vector3(0,1.55,0)));
 const desk=c.at(-1,-2.3);
 both([vera[3],step,vera[2],vera[1],c.at(-6,-2.3),desk]);
 // Step into cover after comparing the spoons. The far ends of the hall still see around this cabinet.
 for(let x=-12;x<=10;x+=.5)assert.ok(!ph.lineOfSight(c.at(x,1.5,1.6),c.at(-1,-1.18,1)),'cover gap '+x);
 for(const cup of cups)see(c.at(-1,-2.3,1.15),cup.clone().add(new Vector3(0,1.15,0)));
 for(const [i,door] of [-12,0,12].entries()){
  const via=i===2?1.55:-3.5;
  for(const handle of [pulls[i],cut[i]]){
   const x=handle.x-c.x,aim=handle.clone().add(new Vector3(0,1.15,0));
   const path=[desk,c.at(-1,-1.18),c.at(via,-1.28),c.at(via,1.75),c.at(door,1.75),c.at(door,5.45),c.at(x,6.2),c.at(x,11.06),c.at(x,11.86)];
   both(path,1.85);both(path,1.2,2);
   for(const z of [11.06,11.86])see(c.at(x,z,1.05),aim);
   assert.ok(Math.hypot(pulls[i].x-cut[i].x,.72)>.94);
  }
 }
});
