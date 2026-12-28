// node tools/gpu.mjs tools/shot-scale.mjs after
// Images use staged eye-level views. The separate ascent stages the foot of
// the new path once, then follows the controller uphill and downhill.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'scaleQA',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {png,errors,footprints}=await p.evaluate(()=>{
  const g=window.__game,canvas=document.createElement('canvas'),view=g.renderer.domElement,w=590,h=Math.round(w*view.height/view.width),pad=30;
  canvas.width=w*3;canvas.height=(h+pad)*2;
  const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);c.font='16px system-ui';c.fillStyle='#f0f4f8';
  const views=[
   ['Sololaki lip',-404,-179,-396,-220,.12],['Western ramp',-404,-253,-375,-253,.18],['Terrace base',-363,-302,-389,-272,.15],
   ['At the ridge',-423,-356,-402,-326,.05],['Hill approach',-456,-398,-456,-265,.22],['Village edge',-432,-195,-376,-208,.05]
  ];
  if(!g.world.uptown)throw Error("Campaign unavailable "+g.errors);
  g.step(2.5,1/60);
  views.forEach(([label,x,z,a,b,pitch],i)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a,z-b));
   g.player.pitch=pitch;g.step(.74,1/60);
   for(let j=0;j<6;j++)g.render(1/60);
   const u=i%3*w,v=Math.floor(i/3)*(h+pad);
   c.drawImage(view,u,v,w,h);c.fillText(label,u+11,v+h+20)
  });
  return {png:canvas.toDataURL('image/png').split(',')[1],errors:g.errors,footprints:g.world.uptown?.footprints?.length}
 });
 if(errors.length)throw Error(errors.join("\n"));
 console.log({errors,footprints});fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/scale-'+(process.argv[2]||'latest')+'.png',Buffer.from(png,'base64'));
 if(process.argv[2]!=='before'){
  const route=await p.evaluate(async()=>{
   const g=window.__game,p=g.player,{controls}=await import('/src/player/tests/ghost.js');
   const {wait,walk}=controls(g),render=g.render;
   try{
    const x=-406,z=-222;
    p.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.PI/2);
    g.render=()=>{};wait(.5);
    const rescues=p._.move.rescues.length;
    const path=[[-420,-222],[-420,-314],[-436,-314],[-420,-314],[-420,-222],[-406,-222]];
    const points=[];
    for(const [x,z] of path){
     walk(x,z,.45);
     points.push(p.pos.toArray().map(n=>+n.toFixed(2)));
    }
    return {points,hp:p.health,rescues:p._.move.rescues.length-rescues,errors:g.errors};
   }finally{g.render=render;g.input.clear()}
  });
  console.log(route);
  if(route.hp<=0||route.rescues||route.errors.length)throw Error('Traversal failed');
 }
}finally{await close()}
