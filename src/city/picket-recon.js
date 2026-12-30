import {Vector3} from 'three';
import {clearSight} from './street-sight.js';

// Called by the existing rangefinder at 150 ms intervals. No autonomous
// polling, map discoveries, or toasts. Keep prior hits in front of the post.
export function picketRecon(g){
 const ray=new Vector3(),point=new Vector3(),face=new Vector3();
 return (eye,dir,depth)=>{
  const out=g.city.warOutposts,war=g.city.war;
  if(!out?.posts?.length||!g.player?.binoculars||!g.story?.roaming||g.metro?.active)return null;
  let post=null,best=Math.min(145,depth),phoneHit=false;
  // Stop at the near surface of the phone. Its own metal collider lies
  // just behind the red case, unlike the open flag above the pole.
  function phoneVisible(f){
   const box=f.site.box;
   face.subVectors(eye,box).setLength(.21).add(box);
   return clearSight(g,eye,face)
  }
  function aim(f,at,width,phone=false){
   ray.subVectors(at,eye);
   const d=ray.dot(dir);
   const distance=phone?d-.21:d;
   if(d<1||distance>=best||ray.lengthSq()-d*d>(width+d*.007)**2)return;
   if(!(phone?phoneVisible(f):clearSight(g,eye,at)))return;
   post=f;best=distance;phoneHit=phone
  }
  for(const f of out.posts){
   if(f.taken||eye.distanceToSquared(f.site.box)>150**2)continue;
   aim(f,f.site.box,.36,true);
   aim(f,f.site.flag,1)
  }
  // A tagged rifleman must still be visible and at his post. A man in
  // transit cannot give away his destination or act as a remote sensor.
  for(const e of g.player.tagged||[]){
   if(!e.alive||e.yielded||!e.outpostGuard)continue;
   const f=out.posts.find(q=>q.id===e.outpostGuard);
   if(!f||f.taken||e.pos.distanceToSquared(f.site.pole)>16**2)continue;
   aim(f,point.copy(e.pos).setY(e.pos.y+1.25),.53)
  }
  if(!post)return null;
  const id=post.id,d=post.district,s=out.state(id);
  if(!s||s.taken||!s.remaining||war.done(id)||war.free(d))return null;
  const hint=label=>({distance:best,label});
  if(s.called)return hint('Field phone · Call already made');
  if(g.city.resistance?.jammed?.(d))return hint('Field phone · Signal jammed');
  if(!war.works('tower',d))return hint('Field phone · Mast offline');
  if(!phoneHit&&(eye.distanceToSquared(post.site.box)>150**2||!phoneVisible(post)))return hint('Picket · Red phones call for backup');
  if(s.muted)return hint('Field phone · Line cut');
  const next=out.donor(id);
  if(!next)return hint('Field phone · No picket can answer');
  return hint(war.known(next.id)?'Cut wire to stop backup from '+next.label:'Field phone · Cut wire to stop backup')
 }
}
