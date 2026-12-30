// Pure parsing and validation. This module does not import the desktop harness.
export function timedViews(text) {
 const result=new Set();
 for(const token of text.split(',')){
  const parts=/^(\d{1,4})(?:-(\d{1,4}))?$/.exec(token);
  if(!parts)throw Error('Expected e.g. --time=27,31-35');
  const first=+parts[1],last=+(parts[2]??parts[1]);
  if(first>last||last-first>=64)throw Error('Invalid timing range '+token);
  for(let n=first;n<=last;n++)result.add(n)
 }
 if(result.size>64)throw Error('At most 64 timed views per run');
 return [...result].sort((a,b)=>a-b)
}

export function selectPoses(walk,ids){
 if(walk.errors?.length)throw Error('Walk errors: '+walk.errors.join(', '));
 return ids.map(n=>{
  const v=walk.views[n];
  if(!v||v.n!==n||!['x','y','z','yaw','dy','draws','tris'].every(k=>Number.isFinite(v[k]))||
    v.draws<=1||v.tris<=1)throw Error('Missing or invalid walk view '+n);
  return v
 })
}

// Serialized by Playwright. Revisit only the selected poses after all ordinary
// captures, using the recorded precision on both sides of the comparison.
export async function measureWalk(poses){
 const g=window.__game,gl=g.renderer.getContext(),C=g.camera,V=g.THREE.Vector3;
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const debug=gl.getExtension('WEBGL_debug_renderer_info');
 if(!timer||!debug)throw Error('Walk timings require GPU timer and adapter identification');
 const samples=24,round=n=>+n.toFixed(3);
 const config=()=>({
  method:'walk-render-v1',samples,views:poses.map(v=>v.n),fov:75,
  quality:g.settings.quality,renderScale:g.settings.renderScale,
  resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],
  adapter:gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
 });
 const timing=config(),rows=[];
 if(!timing.adapter||timing.resolution.join()!=='1280,720'||timing.quality!=='ultra'||timing.renderScale!==1)
  throw Error('Unexpected renderer setup '+JSON.stringify(timing));
 const check=()=>{
  if(g.errors.length||gl.isContextLost()||gl.getError()!==gl.NO_ERROR||
   JSON.stringify(config())!==JSON.stringify(timing))throw Error('Walk renderer changed or failed '+g.errors.join(', '));
 };
 const hidden=C.children.filter(m=>!m.isLight&&m.visible);
 hidden.forEach(m=>m.visible=false);
 try{
  for(const {n,x,y,z,yaw,dy} of poses){
   const eye=new V(x,y,z),target=new V(x-Math.sin(yaw)*14,y+dy+.1,z-Math.cos(yaw)*14);
   g.player.teleport(new V(x,y-1.60,z));
   for(let j=0;j<16;j++){
    g.world.update(.016,.016);g.city.hijack?.update?.(0);
    C.position.copy(eye);C.lookAt(target);C.fov=75;C.updateProjectionMatrix();C.updateMatrixWorld();
    g.render(1/60)
   }
   check();
   if(gl.getParameter(timer.GPU_DISJOINT_EXT))throw Error('Disjoint timer before view '+n);
   const query=gl.createQuery(),times=[];
   if(!query)throw Error('Cannot allocate timer');
   try{
    gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
    try{
     for(let j=0;j<samples;j++){
      const t=performance.now();
      g.render(1/60);
      times.push(performance.now()-t)
     }
    }finally{gl.endQuery(timer.TIME_ELAPSED_EXT)}
    gl.flush();
    const until=performance.now()+3000;
    while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
     if(gl.isContextLost()||performance.now()>=until)throw Error('GPU timer timeout at view '+n);
     await new Promise(r=>setTimeout(r,12))
    }
    if(gl.getParameter(timer.GPU_DISJOINT_EXT))throw Error('Disjoint GPU timer at view '+n);
    const gpuBatchMsPerFrame=round(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6/samples);
    times.sort((a,b)=>a-b);
    const submitMs={median:round((times[11]+times[12])/2),p95:round(times[22])};
    if(![gpuBatchMsPerFrame,submitMs.median,submitMs.p95].every(t=>Number.isFinite(t)&&t>0))
     throw Error('Invalid renderer sample at view '+n);
    check();
    rows.push({n,submitMs,gpuBatchMsPerFrame})
   }finally{gl.deleteQuery(query)}
  }
 }finally{hidden.forEach(m=>m.visible=true)}
 return {timing,rows}
}
