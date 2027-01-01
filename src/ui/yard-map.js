// A liberated neighbourhood can still have an occupied compound. Use the
// same oriented local bounds that AI trespass checks use in fort-sites.
export function yards(g){
 if(g.mission.id!=='stairs'||!g.story.roaming||g.city?.chapters?.inside||!g.city?.forts)return;
 return g.world.uptown?.forts
}
export function warning(g,x,z){
 const sites=yards(g);
 if(!sites)return;
 const {relay,clinic,pump}=g.world.uptown.subsurface||{},y=g.player?.pos?.y;
 if(relay&&Math.abs(y-relay.y)<2.4&&relay.inside(x,z))
  return {label:'Relay No. 6',street:'Underground exchange',inside:true,underground:true};
 if(clinic&&Math.abs(y-clinic.y)<2.4&&clinic.inside(x,z))
  return {label:'West Clinic',street:'Hospital basement',inside:true,underground:true};
 if(pump&&Math.abs(y-pump.y)<2.4&&pump.inside(x,z))
  return {label:'Betlemi Pump House',street:'Old water works',inside:true,underground:true};
 let closest;
 for(const q of g.city.chapters?.mast?.guards.zones||[]){
  const d=(x-q.pos.x)**2+(z-q.pos.z)**2;
  if(d<q.r*q.r)return {label:q.label,inside:true};
  if(d<(q.r+18)**2)closest=q
 }
 if(closest)return {label:closest.label,inside:false};
 for(const t of sites){
  if(Math.abs(t.x-x)>50||Math.abs(t.z-z)>50||g.city.forts.has(t.id))continue;
  const c=Math.cos(t.yaw),s=Math.sin(t.yaw);
  const dx=Math.max(0,Math.abs((x-t.x)*c-(z-t.z)*s)-t.halfWidth);
  const dz=Math.max(0,Math.abs((x-t.x)*s+(z-t.z)*c)-t.halfDepth);
  if(dx*dx+dz*dz>22**2)continue;
  const label=g.city.forts.sites.find(site=>site.id===t.id)?.label;
  return {label,inside:t.inside(x,z)}
 }
}
export function perimeters(g,ctx,x,z,k,range){
 const sites=yards(ctx);
 if(!sites)return;
 for(const t of sites){
  if(Math.abs(x-t.x)>range+26||Math.abs(z-t.z)>range+26||ctx.city.forts.has(t.id))continue;
  g.save();g.translate((t.x-x)*k,(t.z-z)*k);g.rotate(-t.yaw);
  const w=t.halfWidth*k,h=t.halfDepth*k;
  g.fillStyle='#c5282580';g.fillRect(-w,-h,w*2,h*2);
  g.lineWidth=3;g.strokeStyle='#501312';g.strokeRect(-w,-h,2*w,2*h);
  g.lineWidth=1.6;g.strokeStyle='#ff8873';g.strokeRect(-w,-h,2*w,2*h);
  g.beginPath();g.rect(-w,-h,2*w,2*h);g.clip();
  g.strokeStyle='#ffe4ce61';g.lineWidth=1.25;
  g.beginPath();
  for(let px=-w-h;px<w+h;px+=9){g.moveTo(px-h,h);g.lineTo(px+h,-h)}
  g.stroke();g.restore()
 }
}
