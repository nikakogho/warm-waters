// Stage cage interactions, preserve the city AI, and exercise real M pins.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&hold=1&auto=1',tag:'escape',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,C=g.city;
  g.step(.3);
  const routes=()=>g.streetIndex().filter(q=>q.kind==='Foot escape');
  const counts=[routes().length];
  for(const id of ['c0','c1','c2']){
   g.bus.emit('interact',{kind:'cage',id});counts.push(routes().length)
  }
  if(!P||!routes().length)return {counts,errors:g.errors};
  const k=g.streetIndex().findIndex(q=>q.kind==='Foot escape');
  g.input.tap('map');g.step(.25);
  const tap=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
  for(let i=0;i<k;i++)tap('ArrowDown');
  tap('Enter');
  const selected=C.pin?.label,path=C.pin?.escape;
  g.input.tap('map');g.step(.25);
  if(!path)return {counts,selected,errors:g.errors};
  const at=q=>P.teleport(q.clone().add(new g.THREE.Vector3(0,.05,0)),Math.atan2(path[0].x-path.at(-1).x,path[0].z-path.at(-1).z));
  if(!g.weapons.holstered)g.input.tap('holster');
  g.city.weather.restore({time:14});at(path[0]);g.step(.55);
  const exit=C.pin?.label;
  g.render(.016);
  const cv=document.createElement('canvas');cv.width=880;cv.height=495;
  cv.getContext('2d').drawImage(g.renderer.domElement,0,0,880,495);
  const image=cv.toDataURL('image/jpeg',.9);
  at(path.at(-1));g.step(.25);
  return {counts,selected,exit,clear:!C.pin,errors:g.errors,image}
 });
 const {image,...r}=result;
 console.log(r);
 if(image){
  fs.mkdirSync('shots/milestones',{recursive:true});
  fs.writeFileSync('shots/milestones/escape.jpg',Buffer.from(image.split(',')[1],'base64'))
 }
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.counts,[0,1,2,3]);
 assert.match(r.selected,/Lermontovi/);assert.match(r.exit,/Far exit/);assert.equal(r.clear,true)
}finally{await close()}
