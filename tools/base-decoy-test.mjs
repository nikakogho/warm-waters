import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,MeshBasicMaterial,Vector3} from 'three';
import {installBaseDecoy} from '../src/city/base-decoy.js';
import {hear} from '../src/ai/perception.js';

function scene(){
 const events=[],sounds=[],warn=[],camera=new PerspectiveCamera();
 camera.position.y=1.6;
 const g={camera,scene:new Scene(),mats:{opaque:new MeshBasicMaterial()},player:{alive:true,mode:'walk'},
  city:{occupation:{wanted:true}},state:'playing',story:{roaming:true},physics:{raycast:()=>null},
  audio:{playAt:(...a)=>sounds.push(a)},bus:{emit:(...a)=>events.push(a)},ui:{toast:s=>warn.push(s)}};
 return {g,events,sounds,warn,d:installBaseDecoy(g)}
}

test('Signal Range flies on the original heading, draws the nearest guard only once and cannot clear heat',()=>{
 const {g,events,sounds,d}=scene();
 assert.equal(g.scene.children.length,0);assert.ok(d.launch());
 const mesh=g.scene.children[0];assert.ok(mesh.geometry.index.count/3<1800);
 assert.equal(g.scene.children.length,1);assert.ok(mesh.visible);
 const before=mesh.geometry.attributes.position.array.slice();
 g.camera.rotation.y=Math.PI/2;d.update(1);
 assert.notDeepEqual(mesh.geometry.attributes.position.array,before);
 assert.ok(Math.abs(mesh.position.z+12.9)<.001);assert.equal(events.length,0);
 assert.equal(d.launch(),false);d.update(3);d.update(1);
 assert.equal(events.length,1);assert.equal(sounds.length,2);assert.equal(mesh.visible,false);
 assert.ok(g.city.occupation.wanted);
 const [[name,{pos,radius,kind}]]=events;
 assert.equal(name,'noise');assert.ok(Math.abs(pos.z+42)<.001);
 const enemies=[1,4,6,32].map(x=>({alive:true,type:x===1?'sniper':'rifleman',state:'post',
  eye:new Vector3(x,1.6,-42),stim:new Vector3(),awareness:0}));
 hear({running:true,enemies,t:1000,apart:()=>false,los:()=>true},pos,radius,kind);
 assert.deepEqual(enemies.map(e=>!!e.curious),[false,true,false,false]);
 assert.ok(enemies[1].stim.equals(pos));assert.equal(enemies[3].awareness,0);
 d.update(40);assert.ok(d.launch());assert.equal(g.scene.children.length,1)
});

test('Near wall refuses launch, a moving gate clips the outer rotor, and a roof catches upward flight',()=>{
 const {g,d,events}=scene();
 g.physics.raycast=()=>({distance:.4});
 assert.equal(d.launch(),false);assert.equal(d.cooldown,0);assert.equal(events.length,0);
 g.physics.raycast=()=>null;assert.ok(d.launch());d.update(.4);
 g.physics.raycast=o=>o.x>.15?{distance:1.2}:null;d.update(.25);
 assert.equal(d.flying,false);assert.ok(Math.abs(events[0][1].pos.z+6.66)<.001);
 d.restore(null);g.camera.rotation.x=Math.PI/2;
 g.physics.raycast=(o,v,r)=>8-o.y<=r?{distance:8-o.y}:null;
 assert.ok(d.launch());d.update(2);
 assert.equal(events.length,2);assert.ok(Math.abs(events[1][1].pos.y-7.76)<.001)
});

test('Idle costs no ray tests. Pause and reload cannot refund or duplicate a flight',()=>{
 const {g,d,events}=scene();let count=0;
 g.physics.raycast=()=>{count++;return null};d.update(.5);assert.equal(count,0);
 assert.ok(d.launch());d.update(.5);
 g.state='paused';d.update(50);assert.equal(d.cooldown,44.5);assert.ok(d.flying);
 g.state='playing';d.restore(JSON.parse(JSON.stringify(d.snapshot())));
 assert.ok(!d.flying);assert.equal(d.cooldown,44.5);d.update(60);
 assert.equal(events.length,0);assert.ok(!g.scene.children[0].visible);
 d.restore({cooldown:Infinity});assert.equal(d.cooldown,0);
 d.restore({cooldown:9999});assert.equal(d.cooldown,45)
});
