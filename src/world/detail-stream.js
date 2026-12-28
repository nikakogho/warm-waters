// Camera-relative streaming of 22/44 m render cells. The collision world and
// proxies stay resident. +24 m prefetch, +54 m eviction prevent edge thrash.
export class DetailStream{
 constructor(scene){
  this.scene=scene;this.cells=[];
  this.stats={total:0,loaded:0,created:0,evicted:0,pending:0};
 }
 add(id,x,z,lod,build){
  this.cells.push({id,x,z,lod,build,mesh:null});this.stats.total++;
 }
 update(camera,quality,velocity){
  const [mid,near,shadow]=({low:[62,0,0],medium:[80,20,0],high:[120,34,60],ultra:[190,52,90]})[quality]||[120,34,60];
  const e=camera.matrixWorld.elements,x=e[12],z=e[14],k=Math.min(4,.767/Math.tan(camera.fov*Math.PI/360));
  // Predict about 1.5 seconds ahead along the actual velocity, including reversing.
  // The extra band stays inside the eviction radius, even at maximum speed.
  const vx=velocity?.x||0,vz=velocity?.z||0,scale=Math.min(1.5,29/Math.max(1,Math.hypot(vx,vz)));
  let budget=3,pending=0;
  for(const c of this.cells){
   const d=Math.hypot(c.x-x,c.z-z)-(c.lod===1?31:15.5);
   const limit=(c.lod===1?mid:near)*k;
   if(c.mesh&&d>limit+54){
    this.scene.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=null;this.stats.evicted++;this.stats.loaded--;
   }
   const forward=d<limit+53&&(vx||vz)&&Math.hypot(c.x-x-vx*scale,c.z-z-vz*scale)-(c.lod===1?31:15.5)<limit+24;
   if(!c.mesh&&(d<limit+24||forward)){
    if(d>=limit&&budget<=0){pending++;continue}
    c.mesh=c.build();this.scene.add(c.mesh);this.stats.created++;this.stats.loaded++;budget--;
   }
   if(c.mesh){c.mesh.visible=d<limit;c.mesh.castShadow=c.lod===1&&d<shadow}
  }
  this.stats.pending=pending;
 }
}
