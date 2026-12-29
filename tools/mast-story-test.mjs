import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installMastStory} from '../src/city/mast-story.js';

function rig(save,done=false){
 const at=(x,z,h=0)=>new Vector3(x-2152,h+331.4,z-851.5);
 const actions={},lines=[],receipts=[],bus=new Bus();
 const g={bus,scene:new Scene(),mission:{id:'stairs'},story:{roaming:true},world:{markers:{explosives:[]},uptown:{chapters:{mast:[-1615,-798]},mast:{at,equipment:{markers:[],alarms:[]}}}},
  player:{pos:at(65,89),alive:true,grounded:true,mode:'walk',flight:{},addInteractable:a=>actions[a.id]=a},
  city:{requestSave(){},life:{},occupation:{}},ai:{alert:'calm',enemies:[],placePost(){}},
  ui:{toast(){},subtitle:(name,line)=>lines.push(line)}};
 const a=installMastStory(g,()=>receipts.push(true));
 g.city.chapters={mast:a};
 if(save)a.restore(save,done);
 bus.emit('reset');
 return {a,g,actions,lines,receipts,walk(...xyz){g.player.pos.copy(at(...xyz));a.update(.1)}}
}
test('Tower balcony heights, relay pickup, restoration before reset and a single quiet handover',()=>{
 const {a,walk,actions}=rig();
 assert.equal(a.target(),null);a.start();
 assert.equal(actions.balcony.enabled(),false);
 walk(100,106);assert.match(a.target().label,/stairs/);
 walk(3,9.75);assert.equal(a.phase,'east');
 walk(8.75,-3);assert.equal(a.phase,'east');
 walk(8.75,-3,23);assert.equal(a.phase,'west');
 walk(-7.75,-3,46);assert.equal(a.phase,'radios');
 walk(-4.9,-.5,70);assert.ok(actions.relay.enabled());actions.relay.onUse();
 const r=rig(a.snapshot());
 r.walk(500,53,-230);assert.equal(r.a.target().x,-1615);
 assert.equal(r.a.phase,'out');assert.ok(!r.actions.relay.enabled());
 r.walk(-6,.7,70);assert.ok(r.actions.balcony.enabled());
 r.walk(-316,26);assert.ok(r.actions.operator.enabled());
 r.g.ai.alert='combat';r.actions.operator.onUse();assert.equal(r.a.running,true);
 r.g.ai.alert='calm';r.actions.operator.onUse();r.actions.operator.onUse();r.a.update(5);
 assert.equal(r.receipts.length,1);assert.match(r.lines.at(-1),/Sunday/);
 const post=rig(r.a.snapshot(),true);post.a.start();assert.equal(post.a.target(),null)
});
