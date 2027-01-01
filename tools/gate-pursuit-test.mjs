import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Scene,Vector3} from 'three';
globalThis.location={search:'?city=1'};
const {Bus}=await import('../src/core/bus.js'),{makeSurvey,roadHeight}=await import('../src/city/ribbon.js'),{layout}=await import('../src/city/survey.js'),{fortSites}=await import('../src/city/fort-sites.js');
const {armySites}=await import('../src/city/army-sites.js'),{BUSY}=await import('../src/city/parked-cars.js'),{installLife}=await import('../src/city/life.js'),{boulevardCircuit}=await import('../src/city/survey-life.js');
const {installOccupation}=await import('../src/city/occupation.js');
const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight,survey:true});u.forts=fortSites(u);u.army=armySites(u,BUSY);
function run(q,side=1){
 const world={uptown:u,groundAt:roadHeight},pos=new Vector3(q.x,q.y,q.z),shots=[],reports=[];
 const e={alive:true,id:q.guards[0].id,pos:new Vector3().copy(q.guards[0])};
 const p={alive:true,pos,mode:'drive',yaw:0,addInteractable(){},eye(){return pos.clone().setY(pos.y+1.6)}};
 const car={id:'scout',body:{pos,vel:new Vector3(),B:new Vector3(1,0,0),speed:0,wake(){}}};
 const g={world,scene:new Scene(),bus:new Bus(),state:'playing',mission:{id:'stairs'},story:{roaming:true},vehicles:{mine:car,cars:[car],raycast:()=>null},player:p,
  physics:{lineOfSight:(a,b)=>a.distanceToSquared(b)<90**2},weapons:{fx:{},enemyFire:(a,b,v)=>shots.push(v.enemy.id)},
  ui:{},ai:{enemies:[]},city:{territories:{liberated:()=>false}}};
 g.bus.onError=e=>{throw Error(e)};
 g.bus.on('city:checkpointReport',o=>reports.push(o));
 const desk=g.city.occupation=installOccupation(g);
 const life=g.city.life=installLife(g,{road:boulevardCircuit(world),walkers:[],crossing:[],crowd(){},offsets:[0,-18,-600,-1200,-1800]});
 const rush=(reason='rushed')=>desk.ranBarrier(e,pos,{gate:q.id,car,side,reason,raised:true});
 const advance=n=>{for(let i=0;i<n*20;i++)life.update(.05)};
 return {g,desk,car,e,pos,shots,reports,rush,advance,active:()=>life.traffic.filter(a=>a.chasing)}
}
for(const q of u.army.gates)for(const side of [1,-1])test(q.id+' '+side+' crew joins from cover and approaches a reported gate',()=>{
 const {desk,car,rush,reports,advance,active,pos}=run(q,side);
 assert.ok(rush());assert.equal(desk.heat,3);assert.equal(desk.trackedPlate,car.id);
 assert.equal(reports[0].side,side);assert.ok(reports[0].raised);
 advance(.05);
 assert.equal(active().length,1);
 const a=active()[0],start=a.mesh.position.distanceTo(pos);
 assert.ok(start>89);assert.deepEqual(a.crew.hp,[2,2]);assert.ok(!a.away);
 const before=a.s;
 advance(2);assert.ok((a.s-before+a.road.length)%a.road.length>8);
 // Compare progress along the actual lane. A hillside switchback can
 // briefly carry the vehicle away from the guard in a straight line.
 let nearest=Infinity;
 for(let i=0;i<18;i++){
  advance(.5);nearest=Math.min(nearest,a.mesh.position.distanceTo(pos));
 }
 assert.ok(nearest<start-12,q.id+' '+side+': '+start+' -> '+nearest)
});
const theatre=u.army.gates.find(q=>q.id==='theatre');
test('wrong answer triggers actual fire, losing the gunner stops it and changing plates ends pursuit',()=>{
 const {g,desk,e,rush,shots,reports,advance,active}=run(theatre);
 e.held=true;assert.equal(rush(),false);e.held=false;
 assert.equal(desk.heat,0);
 rush('wrong');advance(5);
 const [a]=active();
 assert.equal(reports[0].reason,'wrong');
 assert.ok(shots.includes(a.id));
 a.crew.hit(1,40,'player');const before=shots.length;advance(2);
 assert.equal(shots.length,before);
 g.vehicles.mine=null;advance(.1);assert.equal(active().length,0);
 const save=desk.snapshot();desk.restore(save);assert.equal(desk.trackedPlate,'scout')
});
test('jammed network, broken contact and a second report cannot multiply responders',()=>{
 const {g,rush,advance,active}=run(theatre);
 g.city.resistance={jammed:()=>true};rush();advance(.5);assert.equal(active().length,0);
 g.city.resistance=null; rush();advance(.5);const [a]=active();rush();advance(.5);
 assert.deepEqual(active(),[a]);
 g.physics.lineOfSight=()=>false;advance(22);assert.equal(active().length,0)
})
test('unbroken sight lines never materialise a visible armoured car',()=>{
 const {g,rush,advance,active,pos}=run(theatre);
 g.physics.lineOfSight=()=>true;
 rush();advance(.05);
 const [a]=active();
 assert.ok(a&&a.mesh.position.distanceTo(pos)>280&&!a.mesh.visible)
});
test('failed radio delays the carrier, no false report from concealment or another driver',()=>{
 const {g,rush,advance,active,car,desk}=run(theatre);
 g.city.steam={blocks:()=>true};assert.equal(rush(),false);g.city.steam=null;
 g.vehicles.mine={...car};assert.equal(rush(),false);g.vehicles.mine=car;
 assert.equal(desk.heat,0);
 car.id='patrol-ride-apc';g.city.forts={offline:key=>key==='radio'};
 assert.ok(rush());assert.equal(desk.trackedPlate,car.id);
 assert.equal(desk.snapshot().tracked,'');
 advance(9);assert.equal(active().length,0);
 advance(1.2);assert.equal(active().length,1)
});
test('a second offence reuses the approaching crew with its existing injuries',()=>{
 const {g,car,rush,advance,active}=run(theatre);
 rush();advance(2);
 const [a]=active();a.crew.hit(1,8,'player');
 assert.deepEqual(a.crew.hp,[2,1]);
 g.vehicles.mine=null;advance(.1);assert.equal(active().length,0);
 g.vehicles.mine=car;rush();advance(.1);
 assert.deepEqual(active(),[a]);
 assert.deepEqual(a.crew.hp,[2,1]);
 a.crew.destroy('player');advance(.5);
 assert.equal(active().length,0)
})
