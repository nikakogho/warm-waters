// Native supplement to the vehicle profile control test. Use actual driver
// and passenger APIs, returning the player's facing and seat to the caller.
import fs from 'node:fs';
import assert from 'node:assert/strict';
export async function capture(p,style,id,phase='seat'){
 const data=await p.evaluate(({style,id,phase})=>{
  const g=window.__game,P=g.player,S=g.vehicles,view=g.renderer.domElement;
  const shots={},V=(...q)=>new g.THREE.Vector3(...q);
  const step=t=>{const render=g.render;try{g.render=()=>{};g.step(t,1/60)}finally{g.render=render}};
  const snap=tag=>{
   for(let i=0;i<4;i++)g.render(.016);
   shots[tag]=view.toDataURL('image/jpeg',.92).split(',')[1]
  };
  const yaw=P.yaw,pitch=P.pitch,where=P.pos.clone();
  if(phase==='parked'){
   const q=g.city.hijack.kerb.row.find(v=>v.id===id);
   if(!q)throw Error('Unknown kerb spot '+id);
   const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
   const z=4.55,x=q.id.startsWith('parked-0l')?3.5:-3.5;
   const at=V(q.x+x*c+z*s,0,q.z-x*s+z*c);at.y=g.world.groundAt(at.x,at.z)+.05;
   P.teleport(at,yaw);step(.12);
   const d=V(q.x,q.y+(style==='van'||style==='offroader'?1:.71),q.z).sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));step(.08);
   snap(phase);
   P.teleport(where,yaw);P.pitch=pitch;step(.12)
  }else if(phase!=='seat')snap(phase);
  else{
   const k=S.mine;
   if(!k||k.view.style!==style)throw Error('Wrong vehicle '+k?.view.style);
   const restore=(offset=0,tilt=0)=>{P.yaw=yaw+offset;P.pitch=tilt;step(.08)};
   step(1.02);restore();snap('seat');
   restore(0,-.59);snap('grip');
   const guest=g.actors.spawn('civilian',{id:'seat-test',variant:0});guest.setWeaponVisible(false);guest.play('idle');
   guest.root.position.copy(k.body.pos).add(V(1,0,0));
   try{
    const why=S.canBoard(k,guest);
    if(why||!S.board(k,guest,{who:'seat-test'}))throw Error('Passenger could not board '+style+' '+why);
    restore(-1.21,-.14);snap('passenger')
   }finally{
    if(S.passenger(k)?.actor===guest)S.alight(k,{force:true});
    guest.dispose();restore(0,pitch)
   }
  }
  return {shots,errors:g.errors.map(String)}
 },{style,id,phase});
 const dir='shots/benchmark/profile-views/';
 fs.mkdirSync(dir,{recursive:true});
 for(const [tag,img] of Object.entries(data.shots))fs.writeFileSync(dir+style+'-'+tag+'.jpg',Buffer.from(img,'base64'));
 assert.deepEqual(data.errors,[])
}
