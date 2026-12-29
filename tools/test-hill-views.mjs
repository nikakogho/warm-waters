// node tools/gpu.mjs tools/test-hill-views.mjs before|after [--layers]
// The first view reproduces the Detention Yard phone retreat. The last is
// the summit wingsuit rail. --layers isolates backdrop seams from that rail.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const phase=process.argv[2]||'after';
assert.ok(['before','after'].includes(phase));
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'ridge',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{
  if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text());
 });
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(async layers=>{
  const g=window.__game,P=g.player,view=g.renderer.domElement,r=g.render;
  if(g.errors.length)throw Error(g.errors.join());
  const {parkPoint}=await import('/src/city/summit-park.js');
  const summit=parkPoint(12,6,.08);
  g.step(.4);g.render=()=>{};g.ai.update=()=>{};
  for(const key of ['roof','scout','power','radios','out'])g.story.advance(key);
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.55);
  const start=P.pos.clone();
  const sites=g.world.uptown.forts,prison=sites.find(s=>s.id==='prison'),depot=sites.find(s=>s.id==='depot'),fuel=sites.find(s=>s.id==='fuel');
  const roof=g.world.markers.climbs.find(c=>c.roofSite==='prison').top.clone();roof.y+=.08;
  const rows=[],cv=document.createElement('canvas'),w=950,h=Math.round(w*view.height/view.width);
  cv.width=2*w;cv.height=h*3;const c=cv.getContext('2d');
  const image=()=>cv.toDataURL('image/jpeg',.92).split(',')[1];
  function capture(id,n){
   const x=n%2*w,y=(n>>1)*h;
   c.drawImage(view,x,y,w,h);
   c.font='bold 17px sans-serif';c.fillStyle='#0b1421d8';c.fillRect(x,y,Math.max(110,c.measureText(id).width+16),27);
   c.fillStyle='white';c.fillText(id,x+8,y+20)
  }
  for(const [id,at,to] of [
   ['muster',prison.at(-14,14,.08),prison.at(13,10,1)],
   ['ridgeline',prison.at(-14,14,.08),summit],
   ['roof',roof,summit],
   ['depot',depot.at(0,14,.08),summit],
   ['fuel',fuel.at(0,14,.08),summit],
   ['summit',parkPoint(12,4.8,.08),new g.THREE.Vector3(-1441,78,-798)]
  ]){
   // Summit geometry streams only on boarding, even though collision is always present.
   if(id==='summit'){
    P.teleport(start,0);g.step(.6);
    g.city.funicular.board(null);if(!g.city.funicular.active)throw Error('Could not board');
    g.step(2);g.input.tap('jump');g.step(1);
    if(P.pos.distanceTo(parkPoint(0,7))>1)throw Error('Failed to reach summit');
   }
   P.teleport(at,0);g.step(.6);
   const d=to.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
   g.step(.3);
   if(id==='summit')for(let i=0;i<60;i++){g.step(1/60,1/60);r(1/60)}
   else for(let i=0;i<4;i++)r(.016);
   capture(id,rows.length);
   const q=g.cine.post.scenePass;
   rows.push({id,pos:P.pos.toArray().map(x=>+x.toFixed(2)),drift:+P.pos.distanceTo(at).toFixed(2),calls:q.calls,tris:q.tris})
  }
  const shots={views:image()};
  if(layers){
   capture('normal',0);
   const ids=['skyblocks','far-city','survey-relief','far-terrain','foreground'];
   for(const [i,id] of ids.entries()){
    const o=id==='foreground'?g.scene:g.cine.bg.getObjectByName(id);
    if(!o?.visible)throw Error(id+' missing or hidden');
    o.visible=false;
    for(let j=0;j<3;j++)r(.016);
    capture('hide '+id,i+1);o.visible=true;
   }
   shots.layers=image()
  }
  return {errors:g.errors,rows,shots}
 },process.argv.includes('--layers'));
 mkdirSync('shots/milestones',{recursive:true});
 for(const [key,shot] of Object.entries(result.shots)){
  const suffix=key==='views'?'':'-'+key;
  writeFileSync('shots/milestones/hill-'+phase+suffix+'.jpg',Buffer.from(shot,'base64'))
 }
 console.log(JSON.stringify(result.rows));assert.deepEqual([...errors,...result.errors],[]);
 for(const q of result.rows)assert.ok(q.drift<.4&&q.calls>0&&q.tris>0,q.id+' displaced or empty')
}finally{await close()}
