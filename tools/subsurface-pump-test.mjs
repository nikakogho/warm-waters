// Betlemi Pump House in the real survey: the branch, both stairs, the shutter, the room, saves and navigation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {pumpDetail} from '../src/city/pump-house.js';
import {TRUNK,BRANCH,UPPER,LOWER,SCREEN,TAP,PLATES,buildPump,water,CULVERT,WATER} from '../src/city/subsurface-pump.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildGeo}=await import('../src/world/geo.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {pavementWalks}=await import('../src/city/survey-life.js');
const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)))); // the real old town: its slope reaches the lower stairs
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),materials={opaque:m,cutout:m,farWall:m},save=globalThis.fetch;
let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:G.heightAt},B,C,materials,scene)}finally{globalThis.fetch=save}
const sub=u.subsurface,s=sub.pump,ph=new Physics();ph.build(C.build());
const [upper,lower]=sub.mouths.filter(m=>m.id.startsWith('pump-'));
const at=(x,z,y)=>new Vector3(x,y??u.ground(x,z),z),part='metal#door-sub-pump-shutter';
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
const foot=(m,k=14)=>at(m.pos.x,m.pos.z+k*m.dir,m.pos.y-6.6);
const line=l=>l.map(([x,z,y])=>at(x,z,y));
const lermontov=[at(-747,-328),at(-747,-344,sub.mouths[0].pos.y-6.6)];
const trunk=[...line(TRUNK).slice(1),at(-602,-266,3.4)],up=[at(-602,-266,3.4),foot(upper),at(UPPER.x,UPPER.z+2)],branch=[at(-602,-266,3.4),...line(BRANCH)];
const through=[s.at(-13.5,-1.5),s.at(-13.5,-8.9),s.at(13.5,-8.9),s.at(13.5,-1.5),s.at(16,0)];
const down=[at(-481,-213,2.2),at(-481,-184,4.15),foot(lower),at(LOWER.x,LOWER.z-1)];

test('both openings are ordinary verge cells, clear of posts, compounds and churches, and open from the road and both sides',()=>{
 assert.equal(sub.mouths.length,7);assert.deepEqual([upper,lower].map(m=>[m.id,m.district,m.dir]),[['pump-upper','stairs',-1],['pump-lower','stairs',1]]);
 for(const {pos,dir} of [upper,lower]){
  const {x,z}=pos;assert.equal(pos.y,u.ground(x,z));assert.ok(u.distance(x,z+dir*3)>10);
  for(const q of [...u.war,...u.forts,...u.prisons,...u.bases])assert.ok(Math.hypot(q.x-x,q.z-z)>40,q.id);
  for(const s of [-1,1])walk([at(x+s*6,z-dir),at(x+s*1.2,z-dir),at(x,z+dir*1.5,pos.y-.82)]);
  assert.ok(Math.abs(ph.groundAt(x,z+dir*2,pos.y+4).point.y-pos.y-3.12)<.005);
  for(const a of [-1,1])assert.ok(Math.abs(ph.groundAt(x+a*2.67,z+dir*3,pos.y+2).point.y-u.ground(x+a*2.67,z+dir*3))<.03,'paving beside the stair house')
 }
 both([at(-574.1,-247.1),at(UPPER.x,UPPER.z+3),at(UPPER.x,UPPER.z-1.5,upper.pos.y-.82)])
});
test('street to street on foot in both directions, by all three stairs',()=>{
 sub.prepNav(ph);
 both([...lermontov,...trunk,...up.slice(1)]);
 both([...lermontov,...trunk,...branch.slice(1),...through,...down]);
 both([...up.slice().reverse(),...branch.slice(1),...through,...down],1.2,7.3)
});
test('the shutter closes the lower stairs alone, and is not one of the player’s tunnel doors',()=>{
 const doors=sub.bind({physics:ph,scene,world:{materials}});
 assert.ok(!doors.some(d=>d.id.startsWith('pump')));
 assert.throws(()=>walk(down),/blocked/);both([...lermontov,...trunk,...up.slice(1)]);both([s.at(16,0),...down.slice(0,2)]);
 walk([at(LOWER.x,LOWER.z-1),foot(lower)]);walk([foot(lower),at(LOWER.x,LOWER.z-1)]);
 for(const side of [-1.6,1.6]){const eye=at(-485+side,-184,s.shutter.pos.y+1.6),q=s.shutter.pos.clone();q.y+=1;assert.ok(!ph.lineOfSight(eye,q));q.x+=Math.sign(side)*.35;assert.ok(ph.lineOfSight(eye,q),'the chain can be read from both sides')}
 s.shutter.setOpen(true);both(down);s.shutter.setOpen(false);assert.throws(()=>walk(down),/blocked/)
});
test('earth over every ceiling, no footing in it, no crack at the bends',()=>{
 let least=99,steps=0;const mine=sub.legs.filter(l=>!l.stairs&&l.tint===water);
 for(const l of mine)for(let k=.5;k<l.n-(Math.abs(l.end-s.y)<.01?2:0);k++){
  const x=l.x+l.dx*k,z=l.z+l.dz*k,y=l.y+(l.end-l.y)*k/l.n,g=Math.min(...[-2,0,2].map(w=>u.ground(x-l.dz*w,z+l.dx*w)));steps++;
  least=Math.min(least,g-y-2.95);assert.ok(sub.covers(x,y,z));
  for(const w of [-1.9,0,1.9]){const h=ph.raycast(at(x-l.dz*w,z+l.dx*w,y+3.2),new Vector3(0,1,0),30);assert.ok(h&&h.point.y>y+2.95+2.5,'something in the ground at '+x+','+z)}
  if(k>2.5&&k<l.n-2.5)for(const a of [-1,1])for(const h of [.05,1.5,2.9])assert.ok(!ph.lineOfSight(at(x,z,y+h),at(x-l.dz*a*2.6,z+l.dx*a*2.6,y+h)),'open wall at '+x+','+z)
 }
 for(let x=-15;x<=15;x+=3)for(let z=-10;z<=10;z+=2.5){const p=s.at(x,z,3.3);least=Math.min(least,u.ground(p.x,p.z)-s.y-3.16);const h=ph.raycast(p,new Vector3(0,1,0),30);assert.ok(h&&h.distance>2.5)}
 console.log('least earth over a ceiling: '+least.toFixed(2)+' m, '+steps+' m of gallery');assert.ok(steps>350&&least>3.8);
 for(const [x,z,y] of [...TRUNK.map((p,i)=>i?p:[-745,-344,6.63]),...BRANCH,[-747,-344,6.63],[-602,-266,3.4],[-481,-213,2.2],[-481,-184,4.15],[-489,-184,4.31],[-561,-266,4.26]])
  for(let a=0;a<360;a+=3){const r=a/57.2958,h=ph.raycast(at(x,z,y+1.4),new Vector3(Math.cos(r)*.8,.6,Math.sin(r)*.8),60);assert.ok(h&&h.distance<9,'hole at '+[x,z]+' towards '+a)}
});
test('the hoarding hides the lower door from the roof post and the picket and leaves the walkers their pavement',()=>{
 const eyes=[...u.roofPosts.filter(r=>r.id==='yard').map(r=>r.pos.clone().setY(r.pos.y+1.6)),...u.outposts.filter(o=>o.label==='Betlemi picket').flatMap(o=>o.men.flatMap(m=>[m.pos,...m.walk])).map(p=>at(p.x,p.z,u.ground(p.x,p.z)+1.64))];
 assert.ok(eyes.length>4);
 for(const e of eyes)for(const dx of [-1.2,0,1.2])for(const h of [.3,1,1.6])assert.ok(!ph.lineOfSight(e,at(LOWER.x+dx,LOWER.z-.9,lower.pos.y+h)),'seen from '+e.toArray());
 // the crowd's line, and a man beside it, clear the hoarding and the tap
 let near=99;for(const w of pavementWalks(u))for(let k=0;k<=w.span;k+=.5){const x=w.x+w.dx*k,z=w.z+w.dz*k;
  near=Math.min(near,Math.hypot(Math.max(0,Math.abs(x-SCREEN.x)-SCREEN.w/2),Math.max(0,Math.abs(z-SCREEN.z)-.06)),Math.hypot(Math.max(0,Math.abs(x-TAP.x)-.6),Math.max(0,Math.abs(z-TAP.z)-.5)))}
 console.log('crowd line to the nearest new prop: '+near.toFixed(2)+' m');assert.ok(near>.9);
 both([at(-495,-200.6),at(-493.9,-199.1),at(LOWER.x,LOWER.z-1),at(-485.6,-198.9),at(-484.6,-201.2)])
});
const quiet=[s.at(-17,0),s.at(-11,0),s.at(-11,3.75),s.at(-14.3,3.7),s.at(-9.9,3.7),s.at(-9.9,5.95),s.at(7.4,5.95),s.at(7.4,9),s.at(10.2,8.4),s.at(10.2,4),s.at(13.5,2),s.at(17,0)];
test('the culvert takes a crouching man and nobody else, and its water is a floor that can be taken away',()=>{
 sub.bind({physics:ph,scene,world:{materials}});
 const floor=()=>ph.groundAt(s.x,s.z+CULVERT.z,s.y+1.2),wet=floor();
 assert.equal(wet.surface,'water');assert.ok(wet.point.y-s.y<.03);
 both(quiet,1.2,2.2);assert.throws(()=>walk(quiet),/blocked/);
 s.level(0);assert.equal(floor().surface,'stone');both(quiet,1.2,2.2);s.level(.9);assert.equal(floor().surface,'water');s.level(1);
 for(const x of [-5,0,4])assert.ok(ph.lineOfSight(s.at(x,5.95,.7),s.at(x+1,5.95,.7)));
 // reach and sight of every handle
 for(const [k,x,z] of [['wheel',-14.3,3.4],['register',13.7,8.5],['phone',-14.8,-6]])assert.ok(ph.lineOfSight(s.at(x,z,1.6),s[k]),k)
});
test('the wheel is out of sight from the pipe walk, the desk from the hall',()=>{
 for(let x=-9;x<=9;x+=.5)for(const h of [.7,1.2,1.62]){
  assert.ok(!ph.lineOfSight(s.at(x,-9.4,1.64),s.at(-14.3,3.7,h)),'wheel from the pipe walk at '+x);
  assert.ok(!ph.lineOfSight(s.at(x*8.5/9,2.6,1.64),s.at(13.7,8.6,h)),'desk from the hall at '+x)
 }
});
test('the machinery stays within the size of the clinic',()=>{
 const b=new Batch(),k=new Colliders(),none=()=>0,q=()=>({ports:[],y:0,x:0,z:0});
 buildPump(b,k,u,{run(){},apron:none,gate:()=>({door:{pos:new Vector3()}}),legs:[],room:q,passage(){}},6.63);
 const n=only=>[...b.b].filter(([i])=>only==null||i.split('|')[1]===only).reduce((a,[,v])=>a+v.v/2-v.q,0),solid=Object.values(k.s).reduce((a,v)=>a+v.length/9,0);
 console.log('pump house, galleries and street props: '+[n(),n('0'),solid].join(' / ')+' triangles, resident, colliders');assert.ok(n()<11000&&solid<1300)
});
test('older saves: pavement over the new stairs steps aside, the galleries keep their place',()=>{
 for(const {pos:{x,y,z},dir:d} of [upper,lower]){
  for(const p of [[x,u.ground(x,z+3*d),z+3*d],[x+2.1,y,z+3*d],[x,y,z+6*d]]){const [a,b,c]=u.resumePosition(p,13);assert.ok((c-z)*d<0&&Math.abs(b-ph.groundAt(a,c,b+.5).point.y)<.03)}
  assert.deepEqual(u.resumePosition([x,y-3.2,z+6*d],13),[x,y-3.2,z+6*d])
 }
 for(const p of [s.at(3,-8).toArray(),[-747,6.7,-344],[-747,7,-352],[-602,3.4,-266],s.shutter.pos.toArray()])assert.deepEqual(u.resumePosition(p,13),p)
});
test('soldiers can follow from street to street, and the shutter stops them',async()=>{
 const {Nav}=await import('../src/core/nav.js');sub.prepNav(ph);
 const nav=new Nav(ph);await nav.build({min:new Vector3(-756,0,-352),max:new Vector3(-470,60,-176)},{where:u.navWhere,skip:['water','ceiling']});
 sub.bind({physics:ph,scene,world:{materials},nav});
 const a=at(UPPER.x,UPPER.z+1.5),b=at(LOWER.x,LOWER.z-1),mid=s.at(-13.5,-1.5),old=at(-747,-346,6.8);
 assert.ok(nav.path(a,mid)&&nav.path(mid,a),'upper stairs to the room');assert.ok(nav.path(old,mid),'old gallery to the room');
 // shut, the way to the lower stairs leads round by the street
 const len=()=>{const p=nav.path(mid,foot(lower,11));return p?p.reduce((n,q,i)=>n+(i?Math.hypot(q.x-p[i-1].x,q.z-p[i-1].z):0),0):null},shut=len();
 // every man's round, the gauge, the telephone and both ends of the culvert are within his reach, the culvert is not
 for(const e of pumpDetail(s)){walk(e.patrol);walk([...e.patrol].reverse());for(const q of [...s.ends,s.at(13.7,-3),s.at(-14.6,-6),...e.patrol]){const w=nav.path(e.pos,q);assert.ok(w&&w.at(-1).distanceTo(q)<1.2,e.id+' to '+q.toArray());assert.ok(!w.some(n=>n.x-s.x>-8&&n.x-s.x<5.6&&n.z-s.z>5.1&&n.z-s.z<6.8),e.id+' through the culvert')}}
 // nobody is shut in: every floor cell of the room reaches the upper street with the shutter down
 let cells=0;for(let x=-15;x<=15;x++)for(let z=-10;z<=10;z++){const q=s.at(x,z),n=nav.nearest(q,.6);if(!n||Math.abs(n.y-s.y)>.3)continue;cells++;assert.ok(nav.path(new Vector3(n.x,n.y,n.z),a),'shut in at '+x+','+z)}
 assert.ok(cells>280,cells);
 s.shutter.setOpen(true);const open=len();s.shutter.setOpen(false);console.log('room to the lower stairs: '+Math.round(open)+' m, shut '+shut);
 assert.ok(open<100&&(shut===null||shut>200));assert.ok(nav.path(b,a))
});
test('signs are Georgian first, in Mkhedruli only',()=>{for(const [ka,en] of PLATES){assert.match(ka,/^[\u10d0-\u10f0 ]+$/);assert.ok(en)}});
