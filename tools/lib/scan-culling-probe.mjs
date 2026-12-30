// Render the same pose twice, restoring the old whole-mesh scan test for
// the control only. No simulated time passes between captures.
export async function measure(p){
 return p.evaluate(async()=>{
  const g=window.__game,{THREE:T,camera,renderer:R}=g;
  if(!g.hold||g.simOnly)throw Error('Scan probe requires a held rendered page');
  for(let i=0;i<5;i++)g.step(1/30);
  const {uniforms}=await import('/src/cine/gi.js');
  const {post,lights}=g.cine,fr=lights.sun.shadow.getFrustum(),packed=new Set();
  for(const {meshes} of g.world.scans.sets)for(const m of meshes.flat())packed.add(m);
  const q=camera.quaternion.clone(),at=camera.position.clone(),fov=camera.fov;
  const up=new T.Vector3(0,1,0),forward=camera.getWorldDirection(new T.Vector3());
  const active=fr.intersectsObject,old=R.renderBufferDirect,views=[];
  const basic=T.Frustum.prototype.intersectsObject;
  const baseline=function(m){return packed.has(m)?basic.call(this,m):active.call(this,m)};
  const gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const a=new Uint8Array(w*h*4),b=new Uint8Array(a.length);
  const empty=()=>({calls:0,tris:0});
  function frame(bounds,pixels,time,history){
   const sky=empty(),main=empty(),csm=empty(),scans=empty();
   fr.intersectsObject=bounds;
   R.renderBufferDirect=function(cam,scene,geo,mat,obj,group){
    const info=R.info.render,c=info.calls,t=info.triangles;
    const result=old.call(this,cam,scene,geo,mat,obj,group);
    if(R.info.autoReset||info.calls===c)return result;
    const add=o=>{o.calls+=info.calls-c;o.tris+=info.triangles-t};
    if(cam===lights.sun.shadow.camera){add(csm);if(packed.has(obj))add(scans)}
    else add(cam===camera?main:sky);
    return result;
   };
   uniforms.cineHist.value=history;
   post.time=time;post.frame=0;post.cut=true;g.render(0);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let lo=765,hi=0;
   for(let i=0;i<pixels.length;i+=388){
    const rgb=pixels[i]+pixels[i+1]+pixels[i+2];
    lo=Math.min(lo,rgb);hi=Math.max(hi,rgb);
   }
   if(hi-lo<8)throw Error('Blank scan comparison frame');
   const {calls,tris}=post.scenePass;
   if(calls!==sky.calls+main.calls+csm.calls||tris!==sky.tris+main.tris+csm.tris)throw Error('Scene counters diverged');
   return {calls,tris,sky,main,csm,scans};
  }
  try{
   let previous=new Set();
   for(const [yaw,d,zoom] of [[0,0,1],[120,0,1],[-120,0,1],[0,2,.75],[0,4,.42],[0,6,1]]){
    camera.position.copy(at).addScaledVector(forward,d);
    camera.quaternion.copy(q);camera.rotateOnWorldAxis(up,yaw*Math.PI/180);
    camera.fov=fov*zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    g.world.scans.update();
    const eligible=new Set([...packed].filter(m=>m.visible&&m.castShadow&&m.count>=2&&
     m.count*(m.geometry.index||m.geometry.attributes.position).count>=15000));
    const crossed=[...packed].filter(m=>eligible.has(m)!==previous.has(m)).length;
    previous=eligible;
    // Seed frame 1 so the two frame-0 renders use the same reflection source.
    R.renderBufferDirect=old;fr.intersectsObject=active;post.frame=1;post.cut=true;g.render(0);
    const time=post.time,history=uniforms.cineHist.value;
    const control=frame(baseline,a,time,history),trial=frame(active,b,time,history);
    let max=0,diff=0;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i]){diff++;max=Math.max(max,Math.abs(a[i]-b[i]))}
    views.push({yaw,d,zoom,eligible:eligible.size,crossed:views.length?crossed:0,control,trial,max,diff});
   }
  }finally{
   R.renderBufferDirect=old;fr.intersectsObject=active;
   camera.position.copy(at);camera.quaternion.copy(q);camera.fov=fov;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();post.cut=true;
   g.world.scans.update();
  }
  return {quality:post.quality,at:at.toArray(),views,
   identical:views.every(v=>!v.diff),saved:views.map(v=>v.control.tris-v.trial.tris)};
 });
}
