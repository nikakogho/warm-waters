// The one thing of its own at each of the fourteen street posts, on the real survey (city/post-features.js)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';import {Batch,Colliders} from '../src/world/batch.js';
import {installPostFeatures,clothBoards,lure,errand,mealtime,FEATURES,SPOTS} from '../src/city/post-features.js';import {leafCover} from '../src/city/leaf-cover.js';
globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),materials={opaque:m,cutout:m,farWall:m},save=globalThis.fetch;let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:()=>8.52},B,C,materials,scene)}finally{globalThis.fetch=save}
const ph=new Physics();ph.build(C.build());
const site=id=>u.outposts.find(s=>s.id===id);
function game(){
 const on=new Map(),uses=[],crew=new Map(),taken=new Set(),muted=new Set(),said=[],weather={hour:1.5,daylight:0};
 const g={physics:ph,state:'playing',world:{uptown:u},mission:{id:'stairs'},story:{roaming:true},ai:{alert:'calm'},ui:{toast:t=>said.push(t)},
  player:{pos:new Vector3(),mode:'walk',grounded:true,addInteractable:o=>uses.push(o)},bus:{on:(k,f)=>on.set(k,f)},
  city:{warOutposts:{posts:u.outposts.map(site=>({site})),garrison:id=>(crew.get(id)||[]).map(e=>e.m??={e,a:e.a||{},now:id,own:id}),state:id=>({taken:taken.has(id),muted:muted.has(id)})},weather}};
 const f=installPostFeatures(g);on.get('reset')();
 const man=(id,k,n,o={})=>{const e={id:id+k+n,alive:true,state:'post',type:'rifleman',pos:site(id).P(k,n),stim:new Vector3(),goal:new Vector3(),yaw:0,awareness:0,route:[],...o};e.home=e.pos.clone();crew.set(id,[...(crew.get(id)||[]),e]);return e};
 // what ai/calm.js would do with a man on an errand, or with one who heard something; walks go straight
 const A={paths:{cancel(){},request:(e,a,b,ok)=>ok([b.clone()])}};
 const live=dt=>{for(const e of [...crew.values()].flat()){
  if(!e.alive)continue;if(e.state==='post')e.duty?.(A,e,dt);
  if(e.curious){e.curious=false;e.state='investigate';e.phase='walk';e.path=[e.stim.clone()];e.speedWant=1.9;e.look=e.lookFor||4;e.lookFor=0}
  if(e.path){const w=e.path[0],d=Math.hypot(w.x-e.pos.x,w.z-e.pos.z),k=d<.05?1:Math.min(1,e.speedWant*dt/d);e.pos.lerp(w,k);if(k===1){e.path=null;e.arrived=true;if(e.state==='investigate')e.phase='look'}}
  else if(e.state==='investigate'&&(e.look-=dt)<0){e.state='post';e.phase=''}
 }};
 const get=id=>f.list.find(q=>q.id===id),use=(id,put='')=>uses.findLast(o=>o.id==='post-'+put+id);
 return {g,f,on,uses,man,taken,muted,said,weather,get,use,run(t){for(let i=0;i<t*10;i++)f.update(.1)},
  // with the men walking; until: stops as soon as it is true, and tells after how long
  play(t,until,each){for(let i=0;i<t*10;i++){live(.1);f.update(.1);each?.();if(until?.())return i/10}return until?null:t},busy:id=>(crew.get(id)||[]).filter(e=>e.duty&&e.duty!==e.job||e.state!=='post'),go(id,k,n){g.player.pos.copy(site(id).P(k,n))}}
}
test('blankets hide a crouching man on the side path, not his head when he stands, and stop no bullet',()=>{
 const s=site('stairs-outpost-1'),c=leafCover([],clothBoards(u.outposts)),eye=s.P(1.75,2.2,1.62);let low=0,high=0,all=0;
 assert.equal(clothBoards(u.outposts).length,5,'three blankets, and two screens that are off');
 for(const n of [2.4,2,1.7,1.3,.9]){const b=s.P(6.3,n);all++;low+=c.blocks(eye,b.clone().setY(b.y+.95));high+=c.blocks(eye,b.clone().setY(b.y+1.72));assert.ok(ph.lineOfSight(s.P(5.25,n,1),b.clone().setY(b.y+1)),'nothing solid at '+n)}
 assert.ok(low>=all-1,'crouched '+low+' of '+all);assert.equal(high,0);
 assert.ok(!c.blocks(s.P(0,5,1.6),s.P(0,12,1)),'the street in front stays open')
});
test('the fuse is on the stairwell wall within reach; one man resets it and the others stay',()=>{
 const t=game(),id='vera-outpost-3',q=t.f.list.find(q=>q.id===id);assert.ok(q);
 assert.ok(!ph.lineOfSight(q.at.clone().addScaledVector(q.face,.3),q.at.clone().addScaledVector(q.face,-.3)),'on a wall');
 assert.ok(Math.abs(ph.groundAt(q.foot.x,q.foot.z,q.foot.y+.5).point.y-q.foot.y)<.25,'floor before it');
 const a=t.man(id,2.2,2.3),b=t.man(id,-3.75,.75);t.go(id,3,-9);
 const use=t.uses.find(o=>o.id==='post-'+id);assert.ok(use.enabled());use.onUse();
 assert.ok(a.curious!==b.curious&&!use.enabled());const e=a.curious?a:b;assert.ok(e.stim.distanceTo(q.foot)<.01);
 e.state='investigate';e.pos.copy(q.foot);t.run(1);assert.equal(q.state,'off');t.run(1.2);assert.equal(q.state,'set');assert.ok(use.enabled());
 // he falls: after a while another one comes, three at most
 e.state='post';e.curious=false;use.onUse();q.man.alive=false;t.run(46);assert.ok(q.man&&q.man.alive&&q.calls===2);
 t.taken.add(id);t.run(.2);assert.equal(q.state,'set');assert.ok(!use.enabled())
});
test('cans rattle when crossed, hit or shot, once in a while, and never after the string is cut',()=>{
 const t=game(),id='stairs-outpost-2',q=t.f.list.find(q=>q.id===id),e=t.man(id,-.25,-1.75),far=t.man(id,0,4.7),up=t.man(id,-3.45,-1.75,{type:'sniper'});
 const cross=()=>{t.go(id,2.3,-4.4);t.run(.2);t.go(id,2.3,-2.6);t.run(.2)};
 assert.ok(!ph.lineOfSight(q.at.clone(),q.at.clone().setY(q.at.y-.8)),'above the low wall');
 cross();assert.ok(e.curious&&!far.curious&&!up.curious);
 e.curious=false;e.awareness=0;t.go(id,2.3,-4.4);t.run(.1);assert.ok(!e.curious,'not twice at once');t.run(7);
 t.on.get('impact')({point:q.at.clone().setY(q.at.y-.3),by:'rock'});assert.ok(e.curious,'a stone');
 e.curious=false;e.awareness=0;t.run(7);t.uses.find(o=>o.id==='post-'+id).onUse();cross();assert.ok(!e.curious,'cut')
});
test('nobody who sleeps, fights or lies tied is called',()=>{
 const p=new Vector3(),mk=o=>({e:{alive:true,state:'post',type:'rifleman',pos:new Vector3(2,0,0),stim:new Vector3(),awareness:0,...o}});
 for(const o of [{asleep:true},{state:'combat'},{tied:true},{type:'sniper'},{alive:false}])assert.equal(lure([mk(o)],p),null);assert.ok(lure([mk({})],p))
});

const ALL=Object.entries(FEATURES),near=(e,q,d=2)=>Math.hypot(e.pos.x-q.x,e.pos.z-q.z)<d;
test('all fourteen posts have a thing of their own, no two the same, and each stands clear on open ground',()=>{
 const t=game();assert.equal(ALL.length,14);assert.equal(new Set(ALL.map(([,k])=>k)).size,14);assert.equal(t.f.list.length,14);
 for(const [id,kind] of ALL){
  const c=SPOTS[kind];if(!c)continue;const s=site(id),q=t.get(id);assert.ok(q,id);
  for(const key of ['at','foot','end'])if(c[key]&&!(kind==='radio'&&key==='at')){
   const a=s.P(...c[key]),h=ph.groundAt(a.x,a.z,a.y+2.2);
   assert.ok(Math.abs(h.point.y-a.y)<.35,id+' '+key+' floor '+(h.point.y-a.y).toFixed(2));
   for(let k=0;k<8;k++){const v=a.clone();v.y+=.9;v.x+=Math.cos(k*.785)*.42;v.z+=Math.sin(k*.785)*.42;assert.ok(ph.lineOfSight(a.clone().setY(a.y+.9),v),id+' '+key+' touches something')}
  }
  // room for the player beside it, with the thing itself in reach and in view
  if(c.at){const a=q.at,h=a.y+(kind==='radio'?.2:1);let room=0;for(let k=0;k<12;k++){const v=new Vector3(a.x+Math.cos(k*.524)*1.15,h,a.z+Math.sin(k*.524)*1.15),y=ph.groundAt(v.x,v.z,a.y+2).point.y,e=v.clone().setY(y+1.6);
   if(Math.abs(y-s.P(...c.at).y)<.5&&ph.lineOfSight(e,a.clone().setY(h))&&[0,1.57,3.14,4.71].every(b=>ph.lineOfSight(e,e.clone().add(new Vector3(Math.cos(b)*.4,-.6,Math.sin(b)*.4)))))room++}
   assert.ok(room>=(kind==='radio'?3:7),id+' room '+room)}
  if(kind==='birds'){const a=s.P(c.at[0],c.at[1]-1.2,.9);for(let k=0;k<8;k++)assert.ok(ph.lineOfSight(a,a.clone().add(new Vector3(Math.cos(k*.785)*.4,0,Math.sin(k*.785)*.4))),'no room at the door of the cage')}
  // a way from the gate to where he goes, on ground soldiers may use
  if(q.foot)assert.ok(u.navWhere(q.foot.x,q.foot.z)||u.distance(q.foot.x,q.foot.z)<14,id+' foot off the grid')
 }
});
test('an errand: there, a while, back to his place and to the job he had; called off when he sees something',()=>{
 const t=game(),id='vera-outpost-3',old=()=>{},e=t.man(id,0,0,{duty:old}),to=site(id).P(6,6),j=errand(e,to,{stay:3});
 assert.ok(t.play(20,()=>j.phase==='stay')>2);assert.ok(near(e,to));assert.ok(t.play(20,()=>j.phase==='done')>5);assert.ok(near(e,e.home));assert.equal(e.duty,old);
 const k=errand(e,to,{stay:3});t.play(1);k.cancel();assert.ok(t.play(10,()=>k.phase==='done')!==null);assert.equal(e.duty,old);
 const b=t.man(id,1,0),l=errand(b,to);l.stop();assert.equal(b.duty,null)
});
// every one that a hand sets off: one man and no second, then the thing is ready again or used up
for(const [id,o] of Object.entries({
 'liberty-outpost-1':{end:'set',wait:80},'rustaveli-outpost-1':{end:'set',wait:60},'rustaveli-outpost-3':{end:'set',wait:60},'rustaveli-outpost-4':{end:'set',wait:90},
 'vera-outpost-1':{end:'spent',wait:12},'vera-outpost-2':{end:'spent',wait:60},'mast-outpost-2':{end:'set',wait:60}
}))test(FEATURES[id]+': one man goes, comes back, and nobody else moves',()=>{
 const t=game(),q=t.get(id),crew=[t.man(id,.3,1.5),t.man(id,2,2),t.man(id,-2,1),t.man(id,-3.4,-1.7,{type:'sniper'}),t.man(id,0,0,{asleep:true})];
 t.go(id,...SPOTS[q.kind].at);const use=t.use(id),went=new Set();assert.ok(use.enabled(),'prompt');assert.ok(use.pos.distanceTo(t.g.player.pos)<use.radius);use.onUse();assert.ok(!use.enabled());
 let most=0;const watch=()=>{const b=t.busy(id);most=Math.max(most,b.length);for(const e of b)went.add(e)};
 let there=false;const took=t.play(o.wait,()=>q.state===o.end&&(there||q.kind==='barrel'),()=>{watch();if(q.man&&near(q.man,q.foot,2.2))there=true});assert.ok(took!==null,'never '+o.end+' but '+q.state);
 t.play(60,null,()=>{watch();if(q.man&&near(q.man,q.foot,2.2))there=true});assert.ok(there,'nobody got there');
 assert.equal(most,1);assert.equal(went.size,1);assert.ok(!went.has(crew[3])&&!went.has(crew[4]));assert.ok(crew.every(e=>e.state==='post'&&!e.duty));assert.equal(q.man,null);
 // three men at most, whatever he does, and nothing once the post is free
 for(let i=0;i<4&&use.enabled();i++){use.onUse();t.play(150)}assert.ok(q.calls<=3);assert.ok(!use.enabled());
 t.on.get('reset')();const again=t.use(id);assert.equal(q.state,'set');assert.ok(again.enabled());again.onUse();t.play(.3);t.taken.add(id);t.run(.2);assert.equal(q.state,'set');assert.ok(!again.enabled())
});
test('radio: he comes where it was put, carries it back, and not to the gate or out of the district',()=>{
 const id='liberty-outpost-2',t=game(),q=t.get(id),s=site(id),a=t.man(id,.3,1.5),b=t.man(id,3,2),use=t.use(id),put=t.use(id,'put-');
 t.g.player.yaw=0;assert.ok(!ph.lineOfSight(q.shelf.clone().setY(q.shelf.y+.1),q.shelf.clone().setY(q.shelf.y-.2)),'on the wall');
 t.go(id,-.35,-4.4);assert.ok(use.enabled()&&!put.enabled());use.onUse();assert.ok(put.enabled()&&!use.enabled());
 t.go(id,-3,-1);t.run(.3);assert.ok(!put.enabled()&&t.use(id,'near-').enabled());put.onUse();assert.equal(q.state,'held','too near the pole');
 t.go(id,-7,-13);t.run(.3);assert.ok(!put.enabled()&&t.use(id,'far-').enabled(),'soldiers do not walk there');
 t.go(id,-14,4);t.run(.3);assert.ok(put.enabled(),q.fit.no);put.onUse();assert.equal(q.state,'down');assert.ok(q.at.distanceTo(t.g.player.pos)<1.2);
 assert.ok(t.play(40,()=>q.state==='back')!==null);assert.equal(t.busy(id).length,1);assert.ok(near(q.man,q.foot,2.2));assert.ok(t.play(60,()=>q.state==='set')!==null);assert.ok(q.at.distanceTo(q.shelf)<.01);assert.ok(a.duty==null&&b.duty==null);
 t.go(id,-.35,-4.4);use.onUse();t.g.player.pos.copy(s.P(0,75).setY(s.y));t.run(.1);assert.equal(q.state,'set','left behind')
});
test('horn: a stone on the carrier, not beside it; the man whose head it turned is the one who goes',()=>{
 const id='liberty-outpost-3',t=game(),q=t.get(id),a=t.man(id,-1,2),b=t.man(id,3,2),hit=p=>t.on.get('impact')({point:p,by:'rock'});t.go(id,-14,16);
 assert.equal(q.car.kind,'apc');const c=new Vector3(q.car.x,q.car.y+1.6,q.car.z);
 hit(site(id).P(3,8));t.run(.2);assert.equal(q.state,'set');
 b.curious=true;b.stim.copy(c);hit(c);t.run(.1);assert.equal(q.state,'off');assert.equal(q.man,b);assert.ok(!a.curious);
 assert.ok(t.play(40,()=>q.state==='set')!==null);assert.ok(near(b,q.foot,3.1));t.play(30);assert.equal(a.state,'post');assert.equal(q.man,null);
 for(let i=0;i<5;i++){hit(c);t.play(60)}assert.equal(q.calls,3)
});
test('lamp and smoke: the gap is screened only while they are on, and the glare only in the dark',()=>{
 for(const [id,on,off] of [['rustaveli-outpost-1',1,null],['vera-outpost-2',8,40]]){
  const t=game(),s=site(id),c=leafCover([],clothBoards(u.outposts)),q=t.get(id),lookout=s.top.clone().setY(s.top.y+1.64),lane=s.P(2.3,-4.7,1.6),yard=s.P(.3,-1.5,1.6),gate=s.P(0,8,1.6);t.on.get('reset')();const use=t.use(id);
  assert.ok(!c.blocks(lookout,lane)&&!c.blocks(yard,lane),'open before');t.go(id,...SPOTS[q.kind].at);use.onUse();t.run(on+.3);
  assert.ok(c.blocks(lookout,lane)&&c.blocks(yard,lane),q.kind);assert.ok(!c.blocks(yard,gate),'the street stays open');assert.ok(ph.lineOfSight(s.P(2.3,-4.3,1.4),s.P(2.3,-2.8,1.4)),'nothing solid');
  if(off){t.run(off);assert.ok(!c.blocks(lookout,lane),'gone with the smoke')}else{t.weather.daylight=1;t.run(.1);assert.ok(!c.blocks(lookout,lane),'by day')}
  t.weather.daylight=0;t.taken.add(id);t.run(.2);assert.ok(!c.blocks(yard,lane))
 }
});
test('meal: only at the hours on the board, by itself, one man each time',()=>{
 assert.deepEqual([0,1,2.9,3,8,12,14,20,22].map(mealtime),[false,true,true,false,true,false,true,true,false]);
 const id='rustaveli-outpost-2',t=game(),q=t.get(id),a=t.man(id,1,-1.1),b=t.man(id,0,1.5);t.go(id,14,-3);t.weather.hour=11;t.play(100);assert.equal(q.man,null);assert.equal(t.busy(id).length,0);
 t.weather.hour=13.1;assert.ok(t.play(30,()=>q.carry)<20);assert.equal(t.busy(id).length,1);assert.ok(t.play(30,()=>q.state==='off')!==null);assert.ok(near(q.man,q.foot,2.2));assert.ok(t.play(60,()=>!q.man)!==null);assert.equal(q.state,'set');
 assert.ok(t.play(100,()=>q.man)>60,'not at once again');assert.ok(!t.use(id))
});
test('ring: only while the wire is whole, and he hangs up when it is cut',()=>{
 const id='rustaveli-outpost-3',t=game(),q=t.get(id);t.man(id,0,1.5);t.go(id,-3,32.5);const use=t.use(id);assert.ok(use.enabled());t.muted.add(id);assert.ok(!use.enabled());t.muted.delete(id);
 use.onUse();assert.ok(t.play(20,()=>q.job?.phase==='stay')!==null);t.muted.add(id);t.play(.3);assert.equal(q.state,'set');assert.ok(t.play(20,()=>!t.busy(id).length)!==null)
});
test('clock: one man who sits lies down for a while; nobody by himself, no second one, and an alarm ends it',()=>{
 const id='mast-outpost-1',t=game(),q=t.get(id),up=t.man(id,0,1.5);t.go(id,-8,-6.5);const use=t.use(id);assert.ok(!use.enabled(),'nobody sits');
 const a=t.man(id,-.25,-1.75,{a:{seat:true},duty(){} }),b=t.man(id,-.1,-.25,{a:{seat:true},duty(){} });use.onUse();
 assert.ok(a.m.nap&&!b.m.nap);assert.ok(!use.enabled());t.run(149);assert.ok(a.m.nap);t.run(3);assert.ok(!a.m.nap);assert.equal(q.state,'spent');assert.ok(!use.enabled()&&!up.duty);
 t.on.get('reset')();t.use(id).onUse();assert.ok(a.m.nap);a.state='search';t.run(.2);assert.ok(!a.m.nap)
});
test('a man who falls on his errand is missed after a while, and only then the next one comes',()=>{
 const id='mast-outpost-2',t=game(),q=t.get(id),a=t.man(id,-4,2),b=t.man(id,3,2);t.go(id,...SPOTS.mail.at);t.use(id).onUse();assert.equal(q.man,a);a.alive=false;t.play(40);assert.equal(q.man,null);assert.ok(!b.duty);
 assert.ok(t.play(10,()=>q.man===b)!==null);b.state='combat';t.play(.2);assert.equal(q.man,null);assert.equal(b.duty,null)
});
