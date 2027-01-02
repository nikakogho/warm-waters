import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {dressBoulevardAndFoliage} from '../src/city/boulevard-life.js';
import {railway} from '../src/metro/railway.js';
import {installCompoundCctv} from '../src/city/compound-cctv.js';
import {RESPRAYS,applyRespray,applyBullbar,saveCustom,applyCustom} from '../src/city/garage-custom.js';
import {createTraps,TRAP} from '../src/player/traps.js';
import {resolvePlate} from '../src/ai/targets.js';
import {TYPES} from '../src/ai/types.js';
import {installReconDrones} from '../src/city/recon-drones.js';
import {installHotelBalconyRoom} from '../src/city/hotel-balcony-room.js';
import {installGrapple} from '../src/city/grapple.js';
import {installBreachLocks} from '../src/city/breach-locks.js';
import {createFuelSlicks} from '../src/weapons/fuel-slick.js';
import {createSmoke} from '../src/weapons/smoke.js';

function makeBus(){
 const h=new Map();
 return {
  on(e,f){if(!h.has(e))h.set(e,[]);h.get(e).push(f)},
  emit(e,d){for(const f of h.get(e)||[])f(d)}
 }
}

function withFakeDom(fn){
 const prevDoc=globalThis.document;
 const noop=()=>{};
 const fakeCtx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),getImageData:()=>({data:new Uint8ClampedArray(16)})},{get:(t,p)=>p in t?t[p]:noop});
 const fakeEl=()=>({width:64,height:64,style:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>fakeCtx,append:noop,appendChild:noop,remove:noop,querySelector:()=>fakeEl(),querySelectorAll:()=>[fakeEl(),fakeEl()]});
 globalThis.document={createElement:fakeEl,getElementById:()=>null,body:fakeEl()};
 try{return fn()}finally{if(prevDoc===undefined)delete globalThis.document;else globalThis.document=prevDoc}
}

test('1. Living Tbilisi Boulevard & Lush Multi-LOD Foliage Pass places sidewalk vignettes & foliage via G.scan',()=>{
 const placed=[];
 const G={scan:{put:(id,x,y,z,ry,s,o)=>placed.push({id,x,y,z,ry,s,o})}};
 const road=[[0,-200],[0,-400],[0,-600],[0,-800]];
 // Street-facing building footprints at d = 18 m from road centerline
 const poly=(x0,z0,w,d)=>[[x0,z0],[x0+w,z0],[x0+w,z0-d],[x0,z0-d]];
 const u={
  survey:true,
  roads:[road],
  ground:()=>0,
  distance:(x)=>Math.abs(x),
  footprintsSurvey:[
   [10,3,0,poly(18,-300,12,10)],
   [11,3,0,poly(18,-340,12,10)],
   [12,3,0,poly(18,-380,12,10)],
   [13,3,0,poly(18,-420,12,10)],
   [14,3,0,poly(-30,-460,12,10)]
  ],
  stops:[{label:'Vera Park',x:0,z:-500}]
 };
 const c=dressBoulevardAndFoliage(G,u);
 assert.ok(c.cafes+c.barrels+c.planters>=3,'placed trade-matched sidewalk vignettes');
 assert.ok(c.shrubs>=10,'placed lush scanned shrubs');
 assert.ok(c.ferns>=5,'placed ground-cover ferns/plants');
 assert.ok(placed.every(p=>Math.abs(p.x)>=13.0),'all props preserve clear road & pedestrian corridor');
});

test('2. Animated Moving Tbilisi Metro Escalators animate UP/DOWN treads with 0 extra textures',()=>{
 withFakeDom(()=>{
  const a={id:'liberty',ka:'თავისუფლების მოედანი',en:'Liberty Square'};
  const b={id:'rustaveli',ka:'რუსთაველი',en:'Rustaveli'};
  const rail=railway(a,b);
  const treads=rail.scene.getObjectByName('Metro escalator treads');
  assert.ok(treads&&treads.isInstancedMesh&&treads.count===32,'32 instanced moving escalator treads (16 UP + 16 DOWN)');
  const m0=new THREE.Matrix4(),m1=new THREE.Matrix4();
  treads.getMatrixAt(0,m0);
  rail.commuters.update(0.5,{origin:0,stage:'wait',open:0,speed:0});
  treads.getMatrixAt(0,m1);
  assert.notEqual(m0.elements[14],m1.elements[14],'escalator step advances along Z over time');
 });
});

test('3. Compound CCTV Cameras & Live-CRT Guardhouse Terminal: smoke concealment, EMP, destroy & hack intel',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const smoke=createSmoke({scene,bus},{smoke(){}});
 const mkSite=(id,ox,oz)=>({id,district:'vera',yaw:0,at:(lx,lz,ly=0)=>new THREE.Vector3(ox+lx,ly,oz+lz)});
 const prisons=[mkSite('p0',0,0)];
 const bases=[mkSite('b0',200,0)];
 let jammed=false;
 const guard={id:'g1',alive:true,tagged:false,pos:new THREE.Vector3(10,0,10)};
 const P={pos:new THREE.Vector3(0,0,0),alive:true,hidden:false,crouched:false,mode:'walk',grounded:true,handsBusy:false,carrying:false,tagged:[],eye:()=>new THREE.Vector3(0,1.6,0),addInteractable:()=>()=>{}};
 const traps=[];
 const g={
  bus,scene,state:'playing',time:1,
  mission:{id:'stairs'},story:{roaming:true},
  world:{uptown:{prisons,bases}},
  player:P,
  physics:{lineOfSight:()=>true},
  audio:{playAt(){}},
  ui:{toast(){}},
  ai:{enemies:[guard],noise(){}},
  weapons:{smoke,ball:{traps},fx:{impact(){}}},
  city:{
   prototypes:{jammed:()=>jammed},
   prisons:{sites:[{id:'p0',captured:false,fuseCut:false,blackout:false}]},
   bases:{sites:[{id:'b0',captured:false,powerOff:false}]},
   progression:{award(){}},
   requestSave(){}
  }
 };
 const cctv=installCompoundCctv(g);
 assert.equal(cctv.cameras.length,4,'2 cameras per prison + 2 per base');
 assert.equal(cctv.terminals.length,2,'1 live-CRT terminal per site');
 cctv.update(0.1);
 assert.equal(traps.length,4,'all cameras armed as shootable traps');

 // EMP jams cameras
 jammed=true;
 assert.equal(cctv.isPowered(cctv.cameras[0]),false,'EMP disables camera');
 jammed=false;

 // Hacking guardhouse terminal blinds site cameras and tags interior guards
 assert.equal(cctv.hack('p0'),true);
 assert.equal(cctv.isPowered(cctv.cameras[0]),false,'hacked terminal blinds all site cameras');
 assert.equal(guard.tagged,true,'hack tags nearby compound guard');

 // Shooting base camera destroys it and persists across snapshot/restore
 cctv.cameras[2].trap.hit();
 assert.equal(cctv.dead.has(cctv.cameras[2].id),true);
 const snap=cctv.snapshot();
 cctv.restore({v:1,dead:[],hacked:[]});
 assert.equal(cctv.dead.size,0);
 cctv.restore(snap);
 assert.equal(cctv.dead.has(cctv.cameras[2].id),true);
 assert.equal(cctv.hacked.has('p0'),true);
});

test('4. Giorgi Garage Respray & Welded Steel Bullbar persist cleanly across save/restore',()=>{
 const root=new THREE.Group();
 const geo=new THREE.BoxGeometry(1,1,1);
 const colArr=new Float32Array(geo.attributes.position.count*3).fill(1);
 geo.setAttribute('color',new THREE.BufferAttribute(colArr,3));
 const mat=new THREE.MeshStandardMaterial({vertexColors:true});
 mat.name='scan paint';
 root.add(new THREE.Mesh(geo,mat));
 const car={id:'liberty-saloon',m:{paint:'sedan'},body:{kit:{extents:[0.9,2.0]}},view:{root}};

 assert.equal(RESPRAYS.length,6);
 assert.equal(applyRespray(car,'burgundy'),true);
 assert.equal(car.custom.color,'burgundy');
 assert.equal(car.m.paint,'sedan','role key preserved');
 assert.equal(applyBullbar(car,true),true);
 assert.ok(root.getObjectByName('garage-bullbar')?.visible,'visible 3D bullbar bolted onto vehicle');

 const saved=saveCustom(car);
 assert.deepEqual(saved,{color:'burgundy',bullbar:true});
 const car2={id:'liberty-saloon',m:{paint:'sedan'},body:{kit:{extents:[0.9,2.0]}},view:{root:new THREE.Group()}};
 applyCustom(car2,saved);
 assert.equal(car2.custom.color,'burgundy');
 assert.equal(car2.custom.bullbar,true);
});

test('5. Player-Deployable Road Spike Strips puncture tyres and halt moving military convoys intact',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const triggered=[];
 bus.on('trap:spikesTriggered',e=>triggered.push(e));
 const P={pos:new THREE.Vector3(0,0,0),yaw:0,pitch:0,alive:true,handsBusy:false,blocked:false,addInteractable:()=>()=>{}};
 const convoy={id:'ural-1',wreck:false,captured:false,speed:9,stop:0,engineLimp:false,mesh:{position:new THREE.Vector3(0,0,-2)}};
 const ctx={
  THREE,bus,scene,time:0,
  input:{pressed:()=>false,down:()=>false,released:()=>false,wheel:0},
  physics:{raycast:()=>({point:new THREE.Vector3(0,0,-2),normal:new THREE.Vector3(0,1,0),surface:'stone'})},
  audio:{play(){},playAt(){}},
  ui:{toast(){},prompt(){}},
  world:{markers:{}},
  ai:{enemies:[]},
  vehicles:{cars:[]},
  city:{life:{traffic:[convoy]}},
  weapons:{throwables:{grenade:2},fx:{impact(){}},setHidden(){},ball:{traps:[],mats:{metal:new THREE.MeshBasicMaterial(),dark:new THREE.MeshBasicMaterial(),steel:new THREE.MeshBasicMaterial(),brass:new THREE.MeshBasicMaterial(),cloth:new THREE.MeshBasicMaterial(),wood:new THREE.MeshBasicMaterial()},mk:(fn)=>{const r=fn().root||fn();scene.add(r);return r}}}
 };
 const traps=createTraps(ctx,P,{eye:(o)=>o.set(0,1.6,0)});
 traps.reset();
 assert.equal(P.spikes,TRAP.spikes.start);
 traps.place('spikes',{p:new THREE.Vector3(0,0,-2),n:new THREE.Vector3(0,1,0),yaw:0},true);
 traps.update(0.05);
 assert.equal(triggered.length,1,'convoy rolling over spike strip triggers tyre puncture');
 assert.equal(convoy.speed,0,'convoy halted intact');
 assert.equal(convoy.wreck,false,'vehicle not destroyed');
 assert.equal(convoy.engineLimp,true);
});

test('6. Ballistic Riot-Shield Trooper blocks frontal torso fire while vulnerable to flanks, legs, headshots & blasts',()=>{
 assert.ok(TYPES.shield&&TYPES.shield.shielded);
 const e={type:'shield',yaw:0,yielded:false};
 // Frontal shot (enemy faces -Z when yaw=0 -> dir = (0,0,+1) strikes front: sin(0)*0 + cos(0)*1 = +1)
 const frontInfo={part:'torso',dir:new THREE.Vector3(0,0,1),weapon:'ak'};
 assert.equal(resolvePlate(e,frontInfo,34),0,'frontal rifle hit blocked by steel shield');
 assert.equal(frontInfo.shieldBlocked,true);

 // Rear/flank shot bypasses shield
 const flankInfo={part:'torso',dir:new THREE.Vector3(0,0,-1),weapon:'ak'};
 assert.equal(resolvePlate(e,flankInfo,34),34,'rear flank shot penetrates cleanly');

 // Leg shot & viewport headshot bypass shield
 assert.equal(resolvePlate(e,{part:'legs',dir:new THREE.Vector3(0,0,1),weapon:'ak'},25),25);
 assert.equal(resolvePlate(e,{part:'head',dir:new THREE.Vector3(0,0,1),weapon:'pistol'},40),40);

 // Explosive blast bypasses shield
 assert.equal(resolvePlate(e,{part:'torso',dir:new THREE.Vector3(0,0,1),weapon:'explosion'},120),120);
});

test('7. Occupation Recon Quadcopter Drones patrol Military Bases, hunt at Wanted 3+, obey smoke/EMP & shoot down',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const smoke=createSmoke({scene,bus},{smoke(){}});
 const base={id:'vera-base',district:'vera',at:(lx,lz,ly=0)=>new THREE.Vector3(lx,ly,lz)};
 let heat=0,jammed=false;
 const traps=[];
 const P={pos:new THREE.Vector3(0,0,0),alive:true,hidden:false,eye:()=>new THREE.Vector3(0,1.6,0)};
 const g={
  bus,scene,state:'playing',
  mission:{id:'stairs'},story:{roaming:true},
  world:{uptown:{bases:[base]},groundAt:()=>0},
  player:P,
  physics:{lineOfSight:()=>true},
  audio:{playAt(){}},
  ui:{toast(){}},
  ai:{noise(){}},
  weapons:{smoke,ball:{traps},fx:{impact(){},explosion(){}}},
  city:{
   occupation:{get heat(){return heat},tip(){}},
   prototypes:{jammed:()=>jammed},
   bases:{sites:[{id:'vera-base',captured:false}]},
   progression:{award(){}},
   requestSave(){}
  }
 };
 const rd=installReconDrones(g);
 rd.update(0.1);
 assert.equal(rd.drones[0].alive,true,'base patrol drone active');
 assert.equal(rd.hunter.alive,false,'wanted hunter drone stays dormant below heat 3');

 // Heat 3 spawns hunter drone
 heat=3;rd.update(0.1);
 assert.equal(rd.hunter.alive,true,'Wanted 3 activates pursuit recon drone');

 // 2 shots destroy base drone and persist
 rd.drones[0].trap.hit();
 assert.equal(rd.drones[0].alive,true,'1 hit damages drone');
 rd.drones[0].trap.hit();
 assert.equal(rd.drones[0].alive,false,'2 hits shoot down drone');
 assert.equal(rd.destroyed.has(rd.drones[0].id),true);
});

test('8. Anchor-Point Grappling Hook (LMB climb up / RMB rappel down) -> high 4th-floor Hotel balcony -> Suite 404 -> Hotel Hallway',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const hotel={
  x:0,y:0,z:0,yaw:0,
  at:(lx,lz,ly=0)=>new THREE.Vector3(lx,ly,lz)
 };
 const roofPost={
  id:'theatre',top:11.5,pos:new THREE.Vector3(50,11.5,-40),
  on:(m,v)=>new THREE.Vector3(50+m,11.5,-40+v)
 };
 const prison={id:'mtatsminda',label:'Mtatsminda Prison',at:(lx,lz,ly=0)=>new THREE.Vector3(120+lx,ly,lz)};
 const base={id:'vera-base',label:'Vera Base',at:(lx,lz,ly=0)=>new THREE.Vector3(-120+lx,ly,lz)};
 const P={
  pos:new THREE.Vector3(0,0,18),vel:new THREE.Vector3(),yaw:0,pitch:0.55,
  mode:'walk',alive:true,grounded:true,handsBusy:false,carrying:false,promptText:null,
  eye:()=>P.pos.clone().add(new THREE.Vector3(0,1.6,0)),
  _:{move:{teleport(v){P.pos.copy(v)}}},
  addInteractable:()=>()=>{}
 };
 let holdFire=false,holdAim=false;
 const g={
  bus,scene,state:'playing',
  mission:{id:'stairs'},story:{roaming:true},
  world:{
   uptown:{survey:true,hotel,roofPosts:[roofPost],prisons:[prison],bases:[base],ground:()=>0},
   markers:{climbs:[
    {depot:'sig-1',bottom:new THREE.Vector3(80,0,0),top:new THREE.Vector3(80,9.2,0)},
    {base:'vera-base',bottom:new THREE.Vector3(-100,0,0),top:new THREE.Vector3(-100,6.0,0)}
   ]}
  },
  player:P,
  input:{pressed:()=>false,down:(k)=>k==='fire'?holdFire:k==='aim'?holdAim:false},
  physics:{lineOfSight:()=>true},
  audio:{play(){},playAt(){}},
  ui:{prompt(){},toast(){}},
  city:{progression:{award(){}},requestSave(){}}
 };
 const suite=installHotelBalconyRoom(g);
 g.city.hotelBalconyRoom=suite;
 assert.ok(suite.balconyMesh,'physical 4th-floor projecting balcony with open bedroom doors is built');
 assert.ok(suite.balconyPos.y>=11.0,'4th-floor balcony sits high (~11 m above street)');
 const gr=installGrapple(g);
 bus.emit('reset');
 gr.update(0.05);

 // Verify every purposeful landmark category has real anchors (Hotel Suite, Sniper Nest, Signal Tower, Base HQ Hatch, Prison & Base Watchtowers)
 assert.ok(gr.anchors.some(a=>a.id==='roof-nest-theatre'),'army rooftop sniper nest grapple anchor mounted');
 assert.ok(gr.anchors.some(a=>a.id==='tower-radio-sig-1'),'signal tower radio deck grapple anchor mounted');
 assert.ok(gr.anchors.some(a=>a.id==='base-hatch-vera-base'),'military base HQ roof hatch grapple anchor mounted');
 assert.ok(gr.anchors.some(a=>a.id.startsWith('prison-tower-mtatsminda')),'prison watchtower grapple anchor mounted');
 assert.ok(gr.anchors.some(a=>a.id.startsWith('base-tower-vera-base')),'base sniper watchtower grapple anchor mounted');

 const hotelAnchor=gr.anchors.find(a=>a.id==='hotel-balcony-204');
 assert.ok(hotelAnchor&&hotelAnchor.pos.y>=12.0,'Hotel Suite 404 high 4th-floor grapple anchor mounted (~12 m)');
 assert.equal(gr.fire(hotelAnchor),true,'grapple fired onto 4th-floor hotel balcony');
 assert.equal(P.mode,'grapple');

 // Holding LMB climbs UP the rope
 holdFire=true;
 const len0=gr.active.len;
 for(let i=0;i<14;i++)gr.update(0.08);
 assert.ok(gr.active&&gr.active.len<len0-4.0,'holding LMB climbs high up the grapple rope');
 const lenAfterClimb=gr.active.len;

 // Holding RMB rappels DOWN the rope mid-air
 holdFire=false;holdAim=true;
 for(let i=0;i<4;i++)gr.update(0.08);
 assert.ok(gr.active&&gr.active.len>lenAfterClimb+1.0,'holding RMB rappels down the grapple rope');

 // Hold LMB all the way to the top to mantle cleanly onto the 4th-floor balcony!
 holdAim=false;holdFire=true;
 for(let i=0;i<50&&P.mode==='grapple';i++)gr.update(0.06);
 assert.equal(P.mode,'walk','mantled cleanly onto 4th-floor balcony at top of rope');
 assert.ok(P.pos.distanceTo(suite.balconyPos)<0.3,'player arrived on Hotel Suite 404 4th-floor balcony');

 // Enter furnished Hotel Suite 404 (bed, TV, lamp) from balcony -> open interior door to Hotel Hallway!
 assert.equal(suite.enterFromBalcony(),true,'entered furnished Suite 404 from balcony');
 assert.equal(suite.inside,true);
 assert.equal(suite.exitToHallway(),true,'opened bedroom door into Tbilisi Hotel hallway');
 assert.equal(suite.inside,false);
 assert.ok(P.pos.distanceTo(suite.hallwayPos)<0.3,'arrived cleanly inside Hotel Hallway');
});

test('9. Shootable Brass Padlocks (bullet & knife) & Explosive-Breachable Cracked Masonry Walls persist across saves',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const fort={id:'depot',district:'rustaveli',yaw:0,at:(lx,lz,ly=0)=>new THREE.Vector3(lx,ly,lz)};
 const traps=[];
 const g={
  bus,scene,
  mission:{id:'stairs'},story:{roaming:true},
  world:{uptown:{survey:true,forts:[fort],prisons:[],bases:[]}},
  player:{pos:new THREE.Vector3(0,0,0)},
  audio:{playAt(){}},
  ui:{toast(){}},
  weapons:{ball:{traps},fx:{puffs(){},impact(){}}},
  city:{progression:{award(){}},requestSave(){}}
 };
 const bl=installBreachLocks(g);
 bl.update(0.05);
 assert.equal(bl.gates.length,1);
 assert.equal(bl.walls.length,1);

 // Shooting padlock snaps lock -> transitions to visible broken padlock & opens gate
 assert.equal(bl.gates[0].vis.lock.visible,true,'intact padlock visible before shot');
 assert.equal(bl.gates[0].vis.brokenLock.visible,false,'broken padlock hidden before shot');
 bl.gates[0].trap.hit();
 assert.equal(bl.opened.has(bl.gates[0].id),true);
 bl.update(0.5);
 assert.equal(bl.gates[0].vis.lock.visible,false,'intact padlock hidden after breaking');
 assert.equal(bl.gates[0].vis.brokenLock.visible,true,'snapped broken padlock displayed on latch after opening');
 assert.equal(bl.gates[0].vis.brokenFloor.visible,true,'broken brass padlock fragments shown at base of gate');
 assert.ok(bl.gates[0].openAmt>0.5,'gate swings open smoothly');

 // Explosion (Remote Mine / RPG) permanently breaches cracked masonry wall
 bus.emit('explosion',{pos:bl.walls[0].mid.clone(),radius:6.5,by:'player'});
 assert.equal(bl.breached.has(bl.walls[0].id),true,'cracked masonry wall breached by explosion');

 const snap=bl.snapshot();
 bl.restore({v:1,opened:[],breached:[]});
 assert.equal(bl.breached.size,0);
 bl.restore(snap);
 assert.equal(bl.opened.has(bl.gates[0].id),true);
 assert.equal(bl.breached.has(bl.walls[0].id),true);
});

test('10. Leaking Fuel Slicks spill downhill and propagate a running flame front that damages enemies & triggers barrels',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const damaged=[];
 let barrelArmed=false;
 const enemy={id:'e1',alive:true,pos:new THREE.Vector3(4.5,0,0)};
 const ctx={
  scene,bus,
  world:{groundAt:()=>0,markers:{explosives:[{id:'bar1',pos:new THREE.Vector3(6.0,0,0),arm:()=>{barrelArmed=true}}]}},
  physics:{raycast:(o)=>({point:new THREE.Vector3(o.x,0,o.z),normal:new THREE.Vector3(0,1,0)})},
  audio:{playAt(){}},
  ai:{enemies:[enemy],damage:(e,i)=>damaged.push({e,i})},
  vehicles:{cars:[]},
  weapons:{ball:{gone:new Set()}}
 };
 const slicks=createFuelSlicks(ctx,{flame(){},smoke(){}});
 const s=slicks.spill(new THREE.Vector3(0,0,0),new THREE.Vector3(1,0,0),{length:6.8});
 assert.ok(s&&s.nodes.length>=8,'spilled multi-node fuel slick trail');
 assert.equal(slicks.ignite(new THREE.Vector3(0.2,0,0),1.5,'player'),true,'spark ignited slick at origin');

 // Advance 1.6 s: running flame front races along the 6.8 m slick to hit enemy and arm barrel!
 for(let i=0;i<16;i++)slicks.update(0.1);
 assert.ok(s.nodes[s.nodes.length-1].lit,'running flame front reached end of fuel slick');
 assert.ok(damaged.length>=1,'enemy caught in running flame trail took burn damage');
 assert.equal(barrelArmed,true,'linked explosive barrel armed by running flame front');
});
