import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,PerspectiveCamera,Vector3} from 'three';
import {Physics} from '../src/core/physics.js';
import {installBaseOptics} from '../src/city/base-optics.js';

function fixture(t){
 const prior=global.document;
 const make=()=>({style:{},children:[],append(v){this.children.push(v)},setAttribute(n,x){if(n!=='style')this[n]=x}});
 const host=make();
 global.document={querySelector:s=>s==='.hud .optic.bino'?host:null,createElement:make};
 global.innerWidth=1280;global.innerHeight=720;
 t.after(()=>{global.document=prior;delete global.innerWidth;delete global.innerHeight});
 const soldier=(x,z)=>({pos:new Vector3(x,0,z),alive:true,type:'rifleman',tagged:false,actor:{root:{visible:true}}});
 const e=soldier(0,-24),camera=new PerspectiveCamera(32,1280/720,.1,500);
 camera.position.y=1.2;
 const city={chapters:{},weather:{daylight:.06},steam:{blocks:()=>false},prototypes:new Set(['stairs'])};
 const g={player:{alive:true,binoculars:true,pos:new Vector3()},camera,ai:{enemies:[e]},story:{roaming:true},mission:{id:'stairs'},city,world:{},physics:{lineOfSight:()=>true,raycast:()=>null}};
 const system=installBaseOptics(g);
 const scan=(dt=.14)=>{
  system.update(dt);const root=host.children[0];
  return !root||root.hidden?[]:root.children.slice(1).filter(m=>!m.hidden)
 };
 return {g,e,city,host,soldier,scan}
}

test('optics need the recovered prototype, free roam, night and binoculars',t=>{
 const {g,city,scan,host}=fixture(t);
 city.prototypes.clear();assert.equal(scan().length,0);assert.equal(host.children.length,0);
 city.prototypes.add('stairs');
 for(const [owner,k,x] of [[g.player,'binoculars',false],[g.player,'alive',false],[g.story,'roaming',false],[g,'replayId','cups'],[g.mission,'id','winter'],[g,'metro',{active:true}],[city.chapters,'running',true],[city.chapters,'inside',true],[city.weather,'daylight',.16]]){
  assert.equal(scan().length,1);const old=owner[k];owner[k]=x;assert.equal(scan().length,0,k);owner[k]=old
 }
 assert.equal(host.children.length,1)
});
test('glass, concrete, vehicle cover, smoke and sector transitions erase returns immediately',t=>{
 const {g,e,city,scan}=fixture(t);
 const wall=new Mesh(new BoxGeometry(3,3,.1));wall.position.set(0,1,-10);wall.userData={surface:'glass',part:'pane'};
 const door=new Mesh(wall.geometry);door.position.set(0,1,-17);door.userData={surface:'stone',part:'stone#door'};
 const phys=g.physics=new Physics();phys.build([wall,door]);phys.setPart('stone#door',false);
 const end=e.pos.clone().setY(1.2);
 assert.ok(phys.lineOfSight(g.camera.position,end));assert.equal(scan().length,0);
 phys.setPart('pane',false);assert.equal(scan(.001).length,1);
 phys.setPart('stone#door',true);assert.equal(scan(.001).length,0);
 phys.setPart('stone#door',false);assert.equal(scan().length,1);
 city.steam.blocks=()=>true;assert.equal(scan(.001).length,0);
 city.steam.blocks=()=>false;g.vehicles={raycast:()=>({distance:8})};assert.equal(scan(.001).length,0);
 delete g.vehicles;assert.equal(scan().length,1);
 g.world.sector=p=>p.z<-10?'bunker':'street';assert.equal(scan(.001).length,0)
});
test('heat marks respect frame, range, actor visibility, ordinary tags and the ray budget',t=>{
 const {g,e,soldier,scan}=fixture(t);
 const [mark]=scan();assert.equal(mark.style.transform,'translate(640px,360px)');
 for(const [obj,k,x] of [[e,'tagged',true],[e,'alive',false],[e,'asleep',true],[e,'yielded',true],[e,'egress',{}],[e,'type','civilian'],[e.actor.root,'visible',false],[e.actor.root,'parent',{visible:false}],[e.pos,'z',-86],[e.pos,'z',10],[e.pos,'x',10]]){
  const old=obj[k];obj[k]=x;assert.equal(scan(.001).length,0,k);obj[k]=old
 }
 assert.equal(e.tagged,false);assert.equal(g.player.tagTarget,undefined);
 g.ai.enemies=Array.from({length:30},(_,i)=>soldier(i%4-1,-45));
 assert.equal(scan().length,2);
 let calls=0;g.physics.lineOfSight=()=>{calls++;return false};
 assert.equal(scan().length,0);assert.equal(calls,6);
 assert.ok(g.ai.enemies.every(q=>!q.tagged))
});
test('optics switch hides actual marks, leaving the toggle and drone reminder',t=>{
 const {city,scan,host}=fixture(t);
 assert.equal(scan().length,1);
 const badge=host.children[0].children[0];assert.match(badge.textContent,/Thermal 85/);
 city.prototypes.thermal=false;city.prototypes.add('rustaveli');
 assert.equal(scan(.001).length,0);assert.match(badge.textContent,/Thermal off.*Decoy/);
 city.prototypes.thermal=true;assert.equal(scan(.001).length,1);
 city.weather.daylight=1;city.decoy={cooldown:42.3};assert.equal(scan().length,0);
 assert.match(badge.textContent,/at night.*Decoy 43 s/)
});
