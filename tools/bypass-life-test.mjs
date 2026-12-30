import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {layout} from '../src/city/survey.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,layout(u.roads));
const branches=['Kirile Ukleba','Griboedov South'];
function fixture(){
 const pos=new Vector3(-405,10,-180);
 const g={world:{uptown:u,groundAt:roadHeight},scene:new Scene(),bus:new Bus(),state:'playing',
  vehicles:{cars:[],raycast:()=>null},actors:{spawn:()=>({root:new Group(),setMove(){}})},
  player:{pos,mode:'walk',eye:()=>pos.clone()},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installSurveyLife(g);
 return {g,life,extra:life.traffic.filter(c=>branches.includes(c.lane))}
}

test('branch walks clear the new junctions while keeping the old commuter save slots',()=>{
 const {life,extra}=fixture(),snap=life.snapshot();
 assert.equal(extra.length,2);
 const first=life.walkers.findIndex(w=>branches.includes(w.lane));
 assert.equal(first,141);
 // The nine bypass saves still occupy slots 141–149. New civilian
 // routines append after those slots, never between or ahead of them.
 const end=first+9;
 assert.equal(life.walkers.length,end+1);
 assert.ok(life.walkers.slice(first,end).every(w=>branches.includes(w.lane)));
 assert.equal(life.walkers[end].seed,1101);
 assert.equal(life.walkers[end].shop.trade,'towels');
 const prior=life.snapshot();
 prior.phases=prior.phases.slice(0,end).map((_,i)=>1+i/100);
 life.restore(prior);
 assert.deepEqual(life.snapshot().phases,[...prior.phases,snap.phases[end]]);
 assert.deepEqual(life.walkers.slice(first-5,first).map(w=>w.seed),[1003,1011,1005,1040,1009]);
 snap.phases=snap.phases.slice(0,first).map((_,i)=>1+i/100);
 snap.traffic=snap.traffic.filter(a=>!extra.some(t=>t.id===a.id));
 life.restore(snap);
 assert.deepEqual(life.snapshot().phases.slice(0,first),snap.phases);
 for(const c of extra)assert.ok(c.health===c.max&&Number.isFinite(c.s));
 for(const w of life.walkers.filter(w=>branches.includes(w.lane)||[115,116,117,119].includes(w.seed))){
  for(let i=0;i<=Math.ceil(w.span*4);i++){
   const d=Math.min(w.span,i/4);
   for(const r of w.pair?[-.52,.52]:[0]){
    const dist=u.distance(w.x+d*w.dx+r*w.dz,w.z+d*w.dz-r*w.dx);
    assert.ok(dist>10.4&&dist<12.5,w.lane)
   }
  }
 }
});

test('side streets leave the crossing lane clear when the player approaches a U-turn',()=>{
 const {g,life,extra}=fixture();
 for(const c of extra){
  const {entry,dir}=c.road.turns[0];
  const d=c.road.pts.findIndex(p=>Math.hypot(p.x-entry.x,p.z-entry.z)<7);
  assert.ok(d>0);
  const snap=life.snapshot(),a=snap.traffic.find(q=>q.id===c.id);
  a.s=d*c.road.step;a.speed=5;
  life.restore(snap);
  const pos=entry.clone().addScaledVector(dir,20);
  pos.y=roadHeight(pos.x,pos.z);
  g.vehicles.mine={body:{pos,vel:dir.clone().multiplyScalar(-8)}};
  for(let i=0;i<30;i++)life.update(1/30);
  assert.equal(c.speed,0,c.id);
  g.vehicles.mine=null;
  for(let i=0;i<30;i++)life.update(1/30);
  assert.ok(c.speed>2,c.id)
 }
});

test('two added cars share geometry and keep rare six-car views under one percent of samples',()=>{
 const {life,extra}=fixture();
 for(const c of extra){
  assert.ok(life.traffic.slice(2,5).some(q=>q.mesh.geometry===c.mesh.geometry));
  assert.ok(c.mesh.geometry.index.count<7000*3)
 }
 // Sample the full road network every two seconds for one supply-truck lap.
 // Count visibility before frustum rejection for a conservative estimate.
 const samples=u.lines.flatMap(line=>line.map(([x,z])=>new Vector3(x,roadHeight(x,z),z)));
 let sixth=0,peak=0,shadow=0;
 for(let i=0;i<330;i++){
  for(let j=0;j<60;j++)life.update(1/30);
  for(const p of samples){
   let shown=0,casts=0;
   for(const c of life.traffic){
    const d=p.distanceToSquared(c.mesh.position);
    if(d<185**2)shown++;
    if(d<65**2)casts++
   }
   if(shown>=6)sixth++;
   peak=Math.max(peak,shown);shadow=Math.max(shadow,casts)
  }
 }
 assert.ok(shadow<=3&&peak<=6&&sixth<330*samples.length*.01,JSON.stringify({peak,shadow,sixth}))
});
