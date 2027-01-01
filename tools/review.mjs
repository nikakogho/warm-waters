// Inspect the packaged player's local log without opening their profile in Electron.
// node tools/review.mjs [path] --summary      deaths, sightings and time by mission and level
// node tools/review.mjs [path] [--run 0] [--at 12.5] [--view observer|player] [--out shots/why.png]
import fs from 'node:fs';
import path from 'node:path';
import {request} from './ww-pipe.mjs';
import {summarise,text} from './lib/play-summary.mjs';
const args=process.argv.slice(2);
function arg(k,d){const j=args.indexOf(k);return j<0?d:args[j+1]}
const file=args[0]&&!args[0].startsWith('--')?args[0]:path.join(process.env.APPDATA||'.','Warm Water','play-log.json');
if(!fs.existsSync(file))throw Error('No local play log at '+file+'. Supply the path as the first argument.');
const runs=JSON.parse(fs.readFileSync(file,'utf8')).reverse();
if(args.includes('--summary'))console.log(text(summarise(runs)));
else if(!args.includes('--run')){
 console.table(runs.map(({mission,difficulty,started,time,result,events,frames},i)=>({i,mission,difficulty,started,seconds:Math.round(time),result,sightings:events.filter(e=>e.type==='ai:sighting').length,worstMs:frames.maxMs})));
}else{
 const run=runs[Number(arg('--run',0))];if(!run)throw Error('No such run');
 const t=Number(arg('--at',run.time));
 const near=run.samples.reduce((p,v)=>!p||Math.abs(v[0]-t)<Math.abs(p[0]-t)?v:p,null);
 const sight=run.events.filter(e=>e.type==='ai:sighting'&&e.t<=t+.01).at(-1);
 const events=run.events.filter(e=>Math.abs(e.t-t)<=6);
 const controls=run.controls.filter(e=>Math.abs(e[0]-t)<=3);
 console.log(JSON.stringify({mission:run.mission,sections:run.sections,nearestSample:near,controls,events,previousSighting:sight},(_,v)=>typeof v==='number'?Math.round(v*100)/100:v,1));
 const view=arg('--view');
 if(view){
  if(view==='observer'&&!sight)throw Error('No previous sighting');
  if(view==='player'&&(!near||Math.abs(near[0]-t)>1))throw Error('No nearby sample retained');
  if(!['player','observer'].includes(view))throw Error('Use player or observer');
  const camera=(g,{id,near,sight,view})=>{
   if(g.mission.id!==id)throw Error('Load '+id+' in the live session first');
   const c=g.camera,p=c.position.clone(),q=c.quaternion.clone();
   try{
    if(view==='observer'){c.position.fromArray(sight.observer);c.lookAt(...sight.target)}
    else{const [,x,y,z,yaw,pitch]=near;if(near.length>=12)c.position.fromArray(near,9);else c.position.set(x,y+1.6,z);c.rotation.set(pitch,yaw,0,'YXZ')}
    c.updateMatrixWorld();g.world.stream?.update(c,g.settings.quality);
    for(let i=0;i<8;i++)g.render(1/60);
    return g.renderer.domElement.toDataURL('image/png').split(',')[1];
   }finally{c.position.copy(p);c.quaternion.copy(q);c.updateMatrixWorld();g.world.stream?.update(c,g.settings.quality);g.render(0)}
  };
  const {out}=await request({cmd:'run',js:'return ('+camera.toString()+')(g,'+JSON.stringify({id:run.mission,near,sight,view})+')'});
  const dest=arg('--out','shots/review-'+view+'.png');
  if(!dest.endsWith('.png'))throw Error('Choose a PNG output');
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(out,'base64'));
  console.log('Reconstructed viewpoint on the loaded map. Dynamic objects and poses belong to the live session.',dest);
 }
}
