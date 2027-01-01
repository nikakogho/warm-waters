import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export async function inspectRailway(p,dir,errors){
 await p.exposeFunction('imageRail',(id,data)=>writeFileSync(dir+'/'+id+'.jpg',Buffer.from(data,'base64')));
 const metrics=await p.evaluate(async()=>{
  const g=window.__game,R=g.renderer,cam=new g.THREE.PerspectiveCamera(71,innerWidth/innerHeight,.035,120);
  const {railway}=await import('/src/metro/railway.js');
  const rail=railway(...g.metro.stops),rows=[];
  const uploaded=[];
  rail.scene.traverse(o=>{if(o.name==='Platform fittings')uploaded.push(o)});
  const attached=()=>uploaded.every(h=>h.children.length===2&&!h.children[0].visible);
  if(uploaded.length!==2||!await rail.depart(0)||!attached())throw Error('Missing metro fixtures');
  const first=uploaded[0].children[1].children[0].geometry;
  rail.releaseFittings();
  if(uploaded.some(h=>h.children.length!==1||!h.children[0].visible))throw Error('Retained metro fixtures');
  if(!await rail.depart(1)||!attached()||uploaded[0].children[1].children[0].geometry===first)throw Error('Metro fixtures did not reload');
  const c=document.createElement('canvas');c.width=1280;c.height=Math.round(1280*innerHeight/innerWidth);
  const take=async(name,x,z,yaw,pitch,train=-51)=>{
   rail.train.position.x=train;rail.open(train===0?1:0);
   cam.rotation.set(pitch,yaw,0,'YXZ');cam.position.set(x,1.58,z);
   R.setRenderTarget(null);R.clear();R.render(rail.scene,cam);
   rows.push({name,calls:R.info.render.calls,triangles:R.info.render.triangles});
   c.getContext('2d').drawImage(R.domElement,0,0,c.width,c.height);
   await window.imageRail(name,c.toDataURL('image/jpeg',.95).split(',')[1])
  };
  for(const [i,s] of g.metro.stops.entries()){
   rail.depart(i);
   if(i===0){
    await take('waiting-area',.68,5.78,Math.PI-.235,-.345);
    await take('fire-box',2.13,4.46,-Math.PI+.44,-.10);
   }
   await take(s.id+'-arrival',-2.6,5.65,-.52,-.03);
   await take(s.id+'-gallery',-10,4,-1.89,.05);
   await take(s.id+'-portal',9,4.5,-1.25,.06);
   await take(s.id+'-boarding',-2.6,5.65,-.52,-.03,0);
   await take(s.id+'-alight',0,3.8,Math.PI,.03,0)
  }
  await take('doors',1,0,Math.PI,0,1);await take('cab',-2.6,5.65,.4,-.03,-33);
  await take('car',0,0,Math.PI,0,0);await take('seats',0,0,-Math.PI/2,0,0);
  rail.releaseFittings();
  return {rows,errors:g.errors}
 });
 console.log(metrics);writeFileSync(dir+'/counts.json',JSON.stringify(metrics,null,2));
 assert.deepEqual([...errors,...metrics.errors],[])
}
