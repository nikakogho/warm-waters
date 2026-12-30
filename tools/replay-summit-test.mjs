import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installMastStory} from '../src/city/mast-story.js';
import {installChapters} from '../src/city/chapters.js';
import {landing} from '../src/city/doorsteps.js';
import {startChapterReplay} from '../src/city/replay-chapters.js';
import {replaySummit} from '../src/city/replay-summit.js';

globalThis.location={search:'?city=1&survey=1&mission=stairs'};
const {layout}=await import('../src/city/survey.js');
const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));

// Exercise the actual departure registration and chapter callbacks. These
// stubs replace the DOM, player, guards, checkpoint sink and vehicle motion.
function rig(){
 const u=makeSurvey(data);
 Object.assign(u,layout(u.roads),{ground:roadHeight,cityMast:true,installMastStory,
  mast:{at:(x,z,y=0)=>new Vector3(x-2152,y+331.4,z-851.5),equipment:{markers:[],alarms:[]}}});
 const bus=new Bus(),errors=[],actions=[],locks=[];
 bus.onError=e=>errors.push(e);
 let arrive;
 const g={bus,scene:new Scene(),mission:{id:'stairs'},story:{enterRoaming(){this.roaming=true}},
  player:{alive:true,mode:'walk',grounded:true,pos:new Vector3(),addInteractable:a=>actions.push(a),
   teleport(p,yaw){this.pos.copy(p);this.yaw=yaw}},
  startMission(){bus.emit('reset');return true},weapons:{},
  world:{uptown:u,markers:{alarms:[],explosives:[],enemySpawns:[]},groundAt:roadHeight},
  city:{save:()=>true,requestSave(){},life:{},occupation:{},jobs:{target(){}},home:{target(){}},
   war:{active:true,force:()=>1,lock:id=>locks.push(id)},funicular:{board:fn=>arrive=fn}},
  ai:{alert:'calm',enemies:[]},ui:{subtitle(){},toast(){}}};
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 try{g.city.chapters=installChapters(g)}finally{delete globalThis.document}
 return {g,errors,actions,locks,arrive:()=>arrive()}
}

for(const id of ['rustaveli','mast'])test('Replay starts at the real '+id+' departure and waits for the player',()=>{
 const {g,errors,actions,locks,arrive}=rig(),ch=g.city.chapters;
 assert(startChapterReplay(g,id,'rebel'));
 assert.deepEqual(errors,[]);
 assert.equal(ch.nextId,id);
 assert.equal(ch.running,false);
 const action=actions.find(a=>a.kind==='departure'&&a.id===id);
 assert(action.enabled());
 const p=g.player.pos,dx=action.pos.x-p.x,dz=action.pos.z-p.z;
 assert(p.distanceTo(action.pos)<action.radius);
 assert(-dx*Math.sin(g.player.yaw)-dz*Math.cos(g.player.yaw)>1);
 if(id==='rustaveli'){
  const [a,b]=landing(g.world.uptown,id).local(p);
  assert(Math.abs(a)<.01&&b> -2.16&&b<-.75);
 }
 const done=ch.snapshot().done;
 action.onUse();
 if(id==='mast'){
  assert(!ch.running);
  g.player.pos.set(-2078,334,-750);arrive();
  assert.match(ch.target().label,/stairs/);
 }else{
  assert.equal(ch.avenue.snapshot().bits,0);
  assert.match(ch.target().label,/carbon copy/);
 }
 assert(ch.running);
 assert.deepEqual(locks,[id]);
 assert.deepEqual(ch.snapshot().done,done)
});
test('Unsupported layouts have no local tower replay start',()=>{
 const {g}=rig();
 assert.equal(replaySummit(g,'winter'),null);
 g.world.uptown.cityMast=false;
 assert.equal(replaySummit(g,'mast'),null);
 g.world.uptown.survey=false;
 assert.equal(replaySummit(g,'rustaveli'),null)
});
