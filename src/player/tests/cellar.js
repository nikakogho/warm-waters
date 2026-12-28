// Traversal fixture. Start atop the opened hatch in a quiet house. No moves after
// setup except mouse, W and E. The encounter itself is exercised separately.
export function run(g,{capture}={}){
 if(g.world.map!=='cups')return ['FAIL load Two Cups'];
 const {input:i,world:w,player:p,THREE:{Vector3:V}}=g,draw=g.render,d=w.cups.doors.get('cellar'),checks=[];
 const r=p._.move.rescues.length,tick=()=>g.step(.008,1/60),wait=n=>{for(let k=0;k<n;k++)tick()};
 const shot=name=>{if(capture){for(let k=0;k<8;k++)draw(.016);capture(name)}};
 const look=(x,z,pitch=0)=>{
  const a=p.yaw-Math.atan2(p.pos.x-x,p.pos.z-z),k=.0022*g.settings.sensitivity;
  i.look(Math.atan2(Math.sin(a),Math.cos(a))/k,(p.pitch-pitch)/k*(g.settings.invertY?-1:1));tick();
 };
 const walk=(x,z)=>{
  look(x,z);i.set('forward',true);
  for(let k=0;k<250&&Math.hypot(x-p.pos.x,z-p.pos.z)>.22;k++)look(x,z);
  i.clear();wait(18);
  check('walk '+x+', '+z,Math.hypot(x-p.pos.x,z-p.pos.z)<.44&&p.grounded)
 };
 function check(name,ok){
  checks.push((ok?'ok ':'FAIL ')+name+' '+[...p.pos.toArray().map(n=>n.toFixed(2)),p.mode,p.promptText||''].join(' '));
  if(!ok){shot('stuck');throw Error('stop')}
 }
 try{
  g.render=()=>{};i.clear();w.cups.prop.hatchTo(true,true);w.cups.prop.moveRug(true,true);
  p.teleport(new V(-3.58,6.42,-14.55),-Math.PI/2);wait(10);
  walk(6.05,-14.55);walk(6,-12.2);look(4.5,-10.15,-.24);wait(12);shot('inside');
  walk(4.5,-11.4);look(4.5,-10.15,-.35);wait(10);i.tap('interact');wait(36);
  check('E opens cellar',d.open);shot('opening');
  check('nav crosses threshold',g.nav.path(p.pos,new V(4.5,0,-7.7))?.some(a=>Math.abs(a.x-4.5)<.3&&Math.abs(a.z+10.15)<.65&&Math.abs(a.y)<.2));
  check('stone threshold',Math.abs(g.physics.groundAt(4.5,-10.15,1)?.point.y)<.01);
  walk(4.5,-7.7);look(4.5,-10.15,-.18);wait(10);shot('yard');
  walk(4.5,-8.9);look(4.5,-10.15,-.35);wait(10);i.tap('interact');wait(36);
  check('E closes door in courtyard',!d.open);i.tap('interact');wait(36);check('E reopens from yard',d.open);
  walk(4.5,-12.25);walk(6,-12.3);walk(6,-14.55);walk(-3.58,-14.55);
  check('upstairs without rescue',p._.move.rescues.length===r&&p.pos.y>6.2&&p.alive&&!p.godMode);
 }catch(e){if(e.message!=='stop')throw e}finally{g.render=draw;i.clear()}
 return checks
}
