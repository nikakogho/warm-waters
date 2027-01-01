// The bolt hits what the bead is on up to 25 m (owner's decision 2026-12-30) and only then begins to fall. Real flight code, flat target.
import test from 'node:test';import assert from 'node:assert/strict';import {EventEmitter} from 'node:events';import {readFileSync} from 'node:fs';
import {Scene,PerspectiveCamera,Vector3 as V} from 'three';
import {createFx} from '../src/weapons/fx.js';import {createBallistics} from '../src/weapons/ballistics.js';import {DEFS} from '../src/weapons/defs.js';
const D=DEFS.crossbow;
let hit=null,at=0;
const wall=(o,d,l)=>{const s=d.z<0?(o.z+at)/-d.z:1e9;return s>=0&&s<=l?{distance:s,point:o.clone().addScaledVector(d,s),normal:new V(0,0,1),surface:'stone'}:null};
const g={THREE:{Vector3:V},scene:new Scene(),camera:new PerspectiveCamera(),bus:new EventEmitter(),world:{markers:{}},stats:{},audio:{playAt(){}},city:{smokeBolt:{impact:p=>hit=p}},physics:{shot:wall,raycast:wall},ai:{raycast:()=>null}};
g.bus.on('impact',e=>hit=e.point||e.pos);g.bus.on('noise',e=>hit??=e.pos);
const ball=createBallistics(g,{M:{}},createFx(g,{env:null}));
// how far below the aimed point the bolt meets an upright plane `far` metres along the ground
function drop(far,{fps=60,pitch=0,smoke=false}={}){
 hit=null;at=far;ball.reset();ball.bolt(D,new V(0,1.6,0),new V(0,Math.sin(pitch),-Math.cos(pitch)),new V(.1,1.5,-.4),smoke);
 for(let i=0;i<fps*4&&!hit;i++)ball.update(1/fps);
 assert.ok(hit,'no hit at '+at);return 1.6+Math.tan(pitch)*at-hit.y
}
test('up to 25 m it lands on the bead, at any frame rate, uphill and down, with a smoke head too',()=>{
 for(const at of [3,10,16,22,24.9])for(const fps of [24,60,144])for(const pitch of [0,.3,-.4]){if(at/Math.cos(pitch)>25)continue;const d=drop(at,{fps,pitch});assert.ok(Math.abs(d)<.005,[at,fps,pitch,d].join())}
 assert.ok(Math.abs(drop(24,{smoke:true}))<.03)
});
test('farther out it falls, smoothly and more with distance',()=>{
 const [a,b,c,d]=[30,40,60,90].map(at=>drop(at));console.log('drop at 30, 40, 60, 90 m:',[a,b,c,d].map(v=>v.toFixed(2)).join(' '));
 assert.ok(a>0&&a<.06&&b>a&&c>b&&d>c&&c>.8);assert.ok(Math.abs(drop(60,{fps:24})-drop(60,{fps:144}))<.12)
});
test('speed, damage, spread and the lead on a moving man are untouched, and the field guide tells the truth',()=>{
 assert.deepEqual([D.projectile,D.dmg,D.adsSpread,D.hipSpread,D.mag,D.range],[62,120,.03,1.7,1,120]);
 const s=readFileSync(new URL('../src/ui/guide.js',import.meta.url),'utf8');assert.match(s,/Crossbow bolts fly straight for 25 m, then start to drop\. Lead moving targets\./)
});
