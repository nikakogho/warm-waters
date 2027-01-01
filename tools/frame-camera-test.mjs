import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {frameCamera,frameJPEG} from '../src/city/frame-camera.js';

const jpeg='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAAQABAAD/2Q==';
class Element{
 children=[];style={};
 append(...nodes){for(const n of nodes){this.children.push(n);if(typeof n==='object')n.parent=this}}
 setAttribute(){}
 remove(){this.parent.children=this.parent.children.filter(n=>n!==this)}
}
function setup(){
 const host=new Element(),events=[],source={width:1280,height:720};
 globalThis.innerWidth=1280;globalThis.innerHeight=720;
 globalThis.document={
  querySelector:()=>host,
  createElement:tag=>tag!=='canvas'?new Element():{
   getContext:()=>({getImageData:()=>({data:source.black?[0,0,0,255]:[10,20,30,255]}),drawImage(image,...args){
    assert.equal(image,source);assert.deepEqual(args,[0,0,400,225]);events.push('copy')
   }}),toDataURL(type){assert.equal(type,'image/jpeg');return jpeg}
  }
 };
 const camera=new PerspectiveCamera(25,16/9,.03,500);
 const truck=new Vector3(0,0,-12),s={started:true},cars={tail:new Vector3(1,0,-12)};
 const inspector={working:true,cuff:new Vector3(-1,0,-10),bolt:new Vector3(-1,-.2,-10)};
 const g={camera,player:{pos:new Vector3(),alive:true,mode:'walk',binoculars:true},
  physics:{lineOfSight:()=>true},input:{pressed:key=>key==='interact'&&g.edge},
  renderer:{domElement:source},render:()=>events.push('render')};
 const api=frameCamera(g,{truck},s,cars,inspector,()=>{
  assert.equal(s.photo.jpeg,jpeg);s.negative=true;events.push('expose')
 });
 const step=(edge=false,enabled=true)=>{g.edge=edge;api.update(.1,enabled)};
 return {api,g,s,inspector,cars,step,events,host}
}
test('a binocular interact edge copies the game canvas before granting one negative',()=>{
 const a=setup();
 a.step();assert.ok(a.api.reading.ok);assert.equal(a.host.children.length,1);
 assert.deepEqual(a.events,[]);
 a.step(true);a.step(true);
 assert.deepEqual(a.events,['render','copy','expose']);
 assert.deepEqual(a.s.photo.marks.map(q=>q.id),['cuff','bolt','tail']);
 assert.ok(a.s.photo.marks[0].x<0&&a.s.photo.marks[2].x>0);
 const print=a.host.children[0].children.at(-1);
 assert.equal(print.hidden,false);assert.equal(print.children[0].src,jpeg);
 a.api.update(5);assert.equal(a.host.children.length,0);
 a.step(true);assert.equal(a.events.length,3)
});

test('a new obstruction, clipped subject or interrupted handoff rejects a prior good view',()=>{
 const a=setup();a.step();assert.ok(a.api.reading.ok);
 a.g.physics.lineOfSight=(eye,target)=>target!==a.cars.tail;
 a.step(true);assert.equal(a.api.reading.reason,'blocked');
 a.g.physics.lineOfSight=()=>true;
 a.cars.tail.x=7;a.step(true);assert.equal(a.api.reading.reason,'edge');
 a.cars.tail.x=1;a.inspector.working=false;a.step(true);
 assert.equal(a.api.reading,null);assert.deepEqual(a.events,[]);assert.equal(a.s.photo,undefined);
 a.inspector.working=true;a.step(true);assert.equal(a.events.at(-1),'expose')
});

test('closing B, leaving the job and a conflicting activity remove stale controls',()=>{
 for(const leave of [a=>a.g.player.binoculars=false,a=>a.g.player.pos.x=90,
  a=>a.s.started=false,a=>a.s.departed=true,a=>a.g.replayId='stairs',a=>a.g.player.alive=false]){
  const a=setup();a.step();leave(a);a.step(true);
  assert.equal(a.host.children.length,0);assert.deepEqual(a.events,[])
 }
 const a=setup();a.step();a.step(true,false);assert.equal(a.host.children.length,0);
 a.step(true);a.api.restore();assert.equal(a.host.children.length,0);
 a.api.dispose();assert.ok(a.s.negative)
});

test('no photo without a renderer and saved print URLs stay local',()=>{
 const a=setup();a.g.renderer=null;a.step(true);assert.deepEqual(a.events,[]);
 for(const bad of [null,42,'https://invalid.test','data:image/svg+xml,<svg>',
  'data:image/jpeg;base64,garbage',jpeg+'?','#'+jpeg,jpeg.repeat(5000)])assert.equal(frameJPEG({jpeg:bad}),null);
 assert.equal(frameJPEG({jpeg}),jpeg)
});

test('a discarded black buffer cannot grant the negative and the player can retry',()=>{
 const a=setup(),buffer=a.g.renderer.domElement;
 buffer.black=true;a.step(true);
 assert.deepEqual(a.events,['render','copy']);assert.equal(a.s.photo,undefined);
 buffer.black=false;a.step(true);assert.ok(a.s.negative)
});
