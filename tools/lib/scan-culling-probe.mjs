// Single-frame counterfactual. Never alter what gets drawn. Test after the
// packed batch passes normal shadow culling, using the live cascade frustum.
export async function measure(p){
 return p.evaluate(()=>{
  const g=window.__game,{THREE:T,camera,renderer:R}=g;
  if(!g.hold||g.simOnly)throw Error('Scan probe requires a held rendered page');
  for(let i=0;i<5;i++)g.step(1/30);
  const {post,lights}=g.cine,shadow=lights.sun.shadow,packed=new Map();
  for(const {g:group,meshes} of g.world.scans.sets)
   for(const m of meshes.flat())packed.set(m,group.padding);
  const q=camera.quaternion.clone(),old=R.renderBufferDirect;
  const sphere=new T.Sphere(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0);
  const empty=()=>({calls:0,tris:0}),threshold=5000,views=[];
  for(const yaw of [0,120,-120]){
   const passes={sky:empty(),main:empty(),csm:empty()},base=empty(),all=empty(),heavy=empty(),scans=empty();
   let tested=0,instances=0;
   const families={};
   R.renderBufferDirect=function(cam,scene,geo,mat,obj,group){
    const info=R.info.render,c=info.calls,t=info.triangles;
    const result=old.call(this,cam,scene,geo,mat,obj,group);
    if(R.info.autoReset||info.calls===c)return result; // outside ScenePass
    const tris=info.triangles-t;
    const add=o=>{o.calls+=info.calls-c;o.tris+=tris};
    add(base);
    const caster=cam===shadow.camera;
    add(caster?passes.csm:cam===camera?passes.main:passes.sky);
    if(!caster||!packed.has(obj)||obj.count<2)return result;
    add(scans);
    if(tris>=threshold)tested++;
    const frustum=shadow.getFrustum();
    for(let i=0;i<obj.count;i++){
     if(tris>=threshold)instances++;
     obj.getMatrixAt(i,matrix);
     sphere.copy(geo.boundingSphere).applyMatrix4(matrix);
     sphere.radius+=packed.get(obj);
     if(frustum.intersectsSphere(sphere.applyMatrix4(obj.matrixWorld)))return result;
    }
    add(all);if(tris>=threshold)add(heavy);
    families[obj.name]=(families[obj.name]||0)+tris;
    return result;
   };
   try{
    camera.quaternion.copy(q);camera.rotateOnWorldAxis(up,yaw*Math.PI/180);
    post.cut=true;g.render(0);
   }finally{
    R.renderBufferDirect=old;camera.quaternion.copy(q);camera.updateMatrixWorld();post.cut=true;
   }
   if(base.calls!==post.scenePass.calls||base.tris!==post.scenePass.tris)throw Error('Scene counters diverged');
   const projected=s=>({calls:base.calls-s.calls,tris:base.tris-s.tris});
   views.push({yaw,base,passes,scans,tested,instances,aboveThreshold:projected(heavy),allCosts:projected(all),
    topSaved:Object.entries(families).sort((a,b)=>b[1]-a[1]).slice(0,5)});
  }
  return {quality:post.quality,threshold,at:camera.position.toArray(),views};
 });
}
