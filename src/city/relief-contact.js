import {Vector3} from 'three';

// The driver can brake once per loaded run. The riders hear the same
// report, but only a recent, nearby noise matters when the tailgate opens.
function investigate(e,pos){
 e.reliefSound=pos.clone();
 e.stim.copy(pos);e.calmT=0;e.heard='fight';e.curious=true;
 e.awareness=Math.max(e.awareness,.66)
}
export function reliefContact(g){
 const sound=new Vector3();
 let left=0,braked=false,scouted=false;
 function hear(pos,radius){
  const t=g.city.life?.transport;
  if(!t?.manifest.length||!pos||t.destroyed||t.truck.captured||!g.story?.roaming||g.mission.id!=='stairs')return;
  const a=t.truck,p=a.mesh.position;
  if(Math.abs(pos.y-p.y)>7||pos.distanceToSquared(p)>radius*radius)return;
  sound.copy(pos);left=8;
  if(braked||scouted||a.driverOut||t.arrived||a.speed<2||a.stop>0)return;
  const x=pos.x-p.x,z=pos.z-p.z;
  if(x*a.dir.x+z*a.dir.z<9||Math.abs(x*a.dir.z-z*a.dir.x)>13)return;
  braked=true;a.stop=3;
  g.bus.emit('city:reliefBraking',{pos:p.clone()})
 }
 g.bus.on('shot',({pos,suppressed,loudness})=>{
  if(!suppressed&&loudness>=30)hear(pos,Math.min(38,loudness*.7))
 });
 g.bus.on('explosion',({pos})=>hear(pos,42));
 // The lookout and escort exchange fire outside ordinary weapon events.
 // Respond to the local muzzle report, never the other end of the tracer.
 for(const event of ['resistance:shot','resistance:reply'])g.bus.on(event,({pos})=>hear(pos,38));
 function restore(s){
  braked=!!s?.braked;scouted=!!s?.scouted;left=0;
  if(Number.isFinite(s?.left)&&s.left>0&&Array.isArray(s.at)&&s.at.length===3&&s.at.every(Number.isFinite)){
   left=Math.min(8,s.left);sound.fromArray(s.at)
  }
 }
 g.bus.on('city:reliefSent',()=>restore());
 return {restore,
  update(dt){if(left>0)left-=dt},
  snapshot:()=>braked||scouted||left>0?{braked,scouted,...(left>0?{at:sound.toArray(),left}:{})}:undefined,
  // The dismounted scout owns this evidence independently of the load.
  // A later sound, visual contact or a completed investigation supersedes it.
  report(e){
   if(e.alive&&e.reliefSound&&e.stim.equals(e.reliefSound)&&
      (e.state==='return'&&e.curious||e.state==='suspicious'||e.state==='investigate'))return e.reliefSound.toArray()
  },
  resume(e,at){
   if(e.state!=='return'||!Array.isArray(at)||at.length!==3||!at.every(Number.isFinite))return;
   const pos=new Vector3(...at);
   if(e.pos.distanceToSquared(pos)<45**2)investigate(e,pos)
  },
  scout(e){
   if(scouted||left<=0||e.pos.distanceToSquared(sound)>39**2||e.type==='sniper')return false;
   // Normal suspicion after the tailboard animation. No squad report,
   // target lock, or knowledge of where the shooter moved afterwards.
   scouted=true;
   investigate(e,sound);
   return true
  }}
}
