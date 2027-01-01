// Shared before/after camera poses for the city half of test-furniture.mjs.
import assert from 'node:assert/strict';

export async function northBedrooms(p){
 const rows=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,u=g.world.uptown,V=(...a)=>new g.THREE.Vector3(...a),rows=[];
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.75);g.story.hush();
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(.35);
  async function shoot(id,start,to){
   P.teleport(start.clone(),Math.atan2(start.x-to.x,start.z-to.z));g.step(.52);
   const a=to.clone().sub(P.eye());
   P.yaw=Math.atan2(-a.x,-a.z);P.pitch=Math.atan2(a.y,Math.hypot(a.x,a.z));g.step(.2);
   for(let j=0;j<6;j++)g.render(.016);
   const {calls,triangles}=g.renderer.info.render;
   rows.push({id,position:P.pos.toArray(),drift:P.pos.distanceTo(start),calls,triangles,errors:g.errors.map(String)});
   await window.bedShot(id,g.renderer.domElement.toDataURL('image/jpeg',.94))
  }
  const floor=g.world.geo.homeItems.find(q=>q.id.startsWith('house-1247-table-')).pos[1];
  await shoot('dormitory',V(-315.45,floor+.03,-66.9),V(-312.9,floor+.52,-69.75));
  for(const [id,name,a,b,c,d,height] of [
   [30667,'puppet-maker',3.17,4.56,1.63,6.85,.77],
   [35914,'photographer',11.7,3.02,13.24,5.22,.79],
   [39731,'churchkhela',8.22,7.12,10.02,9.1,.61],
   [28699,'piano-teacher',8.87,5.4,10.89,6.95,.59]
  ]){
   const s=u.northHomes.find(h=>h.plan.id===id);
   const at=(x,z,h)=>{const [X,Z]=s.at(x,z);return V(X,s.floor+h,Z)};
   await shoot(name,at(a,b,.03),at(c,d,height))
  }
  const s=u.iveria;
  await shoot('suite',s.at(.74,5.18,64.03),s.at(4.45,2.25,64.83));
  await shoot('suite-detail',s.at(-12.2,1.78,64.03),s.at(-9.97,2.11,64.75));
  return rows
 });
 console.log(rows);
 for(const r of rows){
  assert.deepEqual(r.errors,[]);
  assert.ok(r.drift<.55,r.id+' camera drift '+r.drift)
 }
}
