import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {Physics} from '../src/core/physics.js';
import {Colliders} from '../src/world/batch.js';
import {installWar} from '../src/city/war.js';
import {PLACES} from '../src/city/war-plan.js';

function street(wall=0){
 const eye=new V(0,1.6,40),box=new V(0,1.28,0),flag=new V(5,5.05,0),pole=new V(5,0,0);
 const physics=new Physics(),blocks=new Colliders();
 blocks.box('metal',0,0,-.06,.2,2,.2);
 if(wall)blocks.box('stone',0,0,20,20,wall,.4);
 physics.build(blocks.build());
 const post={...PLACES[0],site:{box,flag,pole}},guard={pos:new V(-4,0,0),outpostGuard:post.id,alive:true};
 const status={remaining:4},out={posts:[post],state:()=>status,donor:()=>PLACES[1]};
 const g={physics,player:{binoculars:true,tagged:[guard]},story:{roaming:true},world:{uptown:{survey:true,war:PLACES}},city:{warOutposts:out}};
 const war=g.city.war=installWar(g);
 const scan=(at=box,depth=600)=>{
  const dir=at.clone().sub(eye).normalize(),hit=physics.raycast(eye,dir,600);
  return war.scan(eye,dir,Math.min(depth,hit?.distance??600))
 };
 return {g,eye,box,flag,guard,post,out,status,war,scan}
}

test('visible phone and flag show a known donor, without discovering or persisting anything',()=>{
 const {war,scan,flag,out,status}=street(),before=war.snapshot();
 assert.match(scan().label,/Cut wire.*Lermontov/);
 assert.match(scan(flag).label,/Lermontov/);
 out.donor=()=>({id:'hidden',label:'Secret place'});
 assert.doesNotMatch(scan().label,/Secret/);
 out.donor=()=>null;assert.match(scan().label,/No picket/);
 status.called=true;assert.match(scan().label,/already made/);
 assert.deepEqual(war.snapshot(),before)
});

test('cut, jammed, offline, empty and liberated pickets follow the current street state',()=>{
 const {status,scan,g,post}=street();
 status.muted=true;assert.match(scan().label,/Line cut/);status.muted=false;
 g.city.resistance={jammed:()=>true};assert.match(scan().label,/jammed/);
 g.city.resistance=null;
 g.city.progression={claimed:k=>k==='war:stairs-tower'};assert.match(scan().label,/offline/);
 status.remaining=0;assert.equal(scan(),null);
 status.remaining=4;post.taken=true;assert.equal(scan(),null)
});

test('a visible flag above cover gives no hidden phone status, solid walls and steam hide the whole post',()=>{
 const low=street(2.2);low.status.muted=true;
 assert.equal(low.scan(),null);assert.match(low.scan(low.flag).label,/Red phones/);
 const high=street(10);
 assert.equal(high.scan(),null);assert.equal(high.scan(high.flag),null);
 const {scan,g,flag}=street();g.city.steam={blocks:()=>true};
 assert.equal(scan(),null);assert.equal(scan(flag),null)
});

test('only tagged defenders still at their post identify it, and closer rangefinder hits win',()=>{
 const {scan,guard,eye,g}=street(),aim=guard.pos.clone().setY(1.25);
 assert.match(scan(aim).label,/Lermontov/);
 assert.equal(scan(aim,15),null);
 guard.pos.x=-30;assert.equal(scan(guard.pos.clone().setY(1.25)),null);
 g.player.binoculars=false;assert.equal(scan(),null);
 g.player.binoculars=true;eye.z=180;assert.equal(scan(),null)
});
