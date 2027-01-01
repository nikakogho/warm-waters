// Called from test-panel-bays.mjs --forecourt, one shared city load. Hide
// only the dressing triangles and their registered scans on the baseline.
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export async function inspectForecourts(p){
 const dir='shots/forecourt';mkdirSync(dir,{recursive:true});
 await p.exposeFunction('captureDoor',(name,url)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(url.split(',')[1],'base64')));
 const rows=await p.evaluate(async()=>{
  const {Batch}=await import('/src/world/batch.js'),{portals,pointAt}=await import('/src/metro/entrances.js');
  const {buildForecourts}=await import('/src/metro/forecourt.js');
  const g=__game,P=g.player,u=g.world.uptown,scans=g.world.scans,rows=[];
  const batch=new Batch(),items=[],diagrams=[],layers=[];
  buildForecourts({scan:{put(id,x,y,z){
   for(const q of scans.groups.values())if(q.id===id)for(const it of q.items)
    if(Math.hypot(it.x-x,it.y-y,it.z-z)<.001)items.push(it)
  }}},batch,u,null);
  const sig=(p,j)=>p.subarray(j,j+12).join(',');
  const keys=new Set();
  for(const b of batch.b.values())for(let j=0;j<b.v*3;j+=12)keys.add(sig(b.p,j));
  g.scene.traverse(m=>{
   if(m.name.startsWith('M1 diagram '))diagrams.push(m);
   if(!m.name.startsWith('w:')||!m.geometry?.index)return;
   const geo=m.geometry,p=geo.attributes.position.array,ix=geo.index,skip=new Set();
   for(let j=0;j<p.length;j+=12){
    if(Math.abs(p[j]+852)>10&&Math.abs(p[j]+1714)>10)continue;
    if(keys.has(sig(p,j)))skip.add(j/12)
   }
   if(skip.size)layers.push({geo,ix,keep:Array.from(ix.array).filter(i=>!skip.has(i>>2))})
  });
  if(diagrams.length!==2||items.length!==8||!layers.length)throw Error(JSON.stringify([diagrams.length,items.length,layers.length]));
  const view=g.renderer.domElement;
  for(const [i,s] of portals.entries())for(const [label,f,l,y] of [['street',8,0,2.25],['guide',2.35,i?-4.56:-4.9,1.55]]){
   const [x,z]=pointAt(s,f,l),[a,b]=pointAt(s,0,l);
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z),0);g.step(.5);
   const d=new g.THREE.Vector3(a,u.ground(s.x,s.z)+y,b).sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));g.step(.3);
   for(const show of [false,true]){
    for(const {geo,ix,keep} of layers)geo.setIndex(show?ix:keep);
    for(const it of items)it.on=show;scans.dirty=true;scans.update();
    for(const m of diagrams)m.visible=show;
    for(let k=0;k<4;k++)window.renderDoorFrame(.016);
    await window.captureDoor(i+'-'+label+(show?'-after':'-before'),view.toDataURL('image/jpeg',.95))
   }
   rows.push({i,label,pos:P.pos.toArray(),errors:g.errors})
  }
  delete window.renderDoorFrame;
  return rows
 });
 console.log(rows);
 for(const r of rows)assert.deepEqual(r.errors,[])
}
