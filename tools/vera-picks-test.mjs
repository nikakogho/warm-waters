import test from 'node:test';
import assert from 'node:assert/strict';
import {Bus} from '../src/core/bus.js';
import {installShelter} from '../src/city/shelter.js';

test('the locksmith offers a second route after Gia, without bypassing the tape or the battery room',()=>{
 const options={},bus=new Bus();
 const g={bus,world:{uptown:{shelter:{inside:()=>true},chapters:{vera:[0,0]},ground:()=>0}},
  player:{pos:{y:-2},mode:'walk',grounded:true,addInteractable:q=>options[q.id]=q},
  city:{deadLetter:{picks:false}},audio:{play(){}},ui:{toast(){}},ai:{alert:'calm',enemies:[]}};
 const s=installShelter(g,()=>{});
 bus.emit('reset');
 const pick=options['shelter-pick'],key=options['shelter-key'];
 const load=bits=>s.restore({running:true,bits,off:true});
 load(3);assert.equal(pick.enabled(),false);assert.ok(key.enabled());
 g.city.deadLetter.picks=true;load(1);assert.equal(pick.enabled(),false);
 load(3);assert.equal(s.locations().length,2);
 assert.ok(key.enabled()&&pick.enabled());
 g.ai.alert='combat';pick.onUse();assert.equal(s.snapshot().bits,3);
 g.ai.alert='calm';pick.onUse();assert.equal(s.snapshot().bits,7);
 s.restore(s.snapshot());assert.match(s.target().label,/Restore power/);
 assert.equal(options['shelter-desk'].enabled(),false);
 assert.equal(key.enabled(),false);
 assert.equal(pick.enabled(),false)
});
