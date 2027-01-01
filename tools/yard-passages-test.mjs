import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {prisonSites} from '../src/city/prison-sites.js';
import {baseSites} from '../src/city/base-sites.js';
import {buildBaseYards} from '../src/city/base-yard.js';
import {buildPrisonYards} from '../src/city/prison-yard.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {baseDetail} from '../src/city/base-guards.js';
import {prisonDetail} from '../src/city/prison-guards.js';

// Observer on a patrol segment, concealed waiting point, exposed end.
const yards={
 baths:[[-22,-6],[-25.7,-6],[-25.7,-11.5]],
 stairs:[[14,6],[14,2.3],[19,2.3]],
 liberty:[[-22,-16],[-25.8,-16],[-25.8,-10.3]],
 rustaveli:[[21,-11],[24.9,-11],[24.9,-6]],
 vera:[[-11,6],[-11,9.8],[-6,9.8]],
 mast:[[-22,14],[-25.7,14],[-25.7,20.5]]
};
const labs={
 baths:[[-27,-16],[-30.7,-16],[-30.7,-12]],
 stairs:[[-40,13],[-43.7,13],[-43.7,19]],
 liberty:[[-23,40],[-23,43.7],[-18.5,43.7]],
 rustaveli:[[9,19],[9,22.75],[3,22.75]],
 vera:[[27,-24],[30.85,-24],[30.85,-28]],
 mast:[[40,-6],[43.76,-6],[43.76,0]]
};

for(const base of [false,true])test((base?'base':'prison')+' bays provide a real blind approach but leave last steps exposed',()=>{
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 u.ground=roadHeight;
 const b=new Batch(),c=new Colliders(),ph=new Physics();
 const sites=base?(u.bases=baseSites(u)):(u.prisons=prisonSites(u));
 if(base)buildBaseYards(b,c,u,{});
 else buildPrisonYards(b,c,u);
 ph.build(c.build());
 for(const t of sites){
  const [watch,wait,peek]=(base?labs:yards)[t.district],eye=t.at(...watch,1.62);
  const men=(base?baseDetail:prisonDetail)(t,1.45);
  const foot=t.at(...watch);
  assert.ok(men.some(m=>m.patrol.some((p,i,a)=>{
   const q=a[(i+1)%a.length];
   return p.distanceTo(foot)+foot.distanceTo(q)<p.distanceTo(q)+.02
  })),t.id+' watch');
  assert.equal(ph.lineOfSight(eye,t.at(...wait,1.64)),false,t.id+' concealed');
  assert.equal(ph.lineOfSight(eye,t.at(...peek,1.64)),true,t.id+' exposed');
  // Signal and optics have an extra rear entrance, unlike the machine
  // shops. Check it with a standing body as well as the primary exit.
  const rear=base&&({stairs:[-46.6,13],rustaveli:[9,26]})[t.district];
  for(const exit of rear?[peek,rear]:[peek])for(let i=0;i<=40;i++){
   const p=t.at(...wait,.02).lerp(t.at(...exit,.02),i/40);
   const hit=ph.depenetrate(p,.38,1.9);
   assert.ok(!hit.wall&&!hit.ceil,t.id+' bay blocked '+i)
  }
 }
});
