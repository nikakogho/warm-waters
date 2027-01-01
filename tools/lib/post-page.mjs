// Helpers inside the game page for bots that attack a post (window.__t). window.__sites may stand in for g.city.warOutposts:
// {posts:[{id,site}],garrison(id),state(id)}, as test-fort-quiet.mjs does for the forts.
export const tools=()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,I=g.input,W=g.world,u=W.uptown,O=window.__sites||g.city.warOutposts,real=g.render,ai=g.ai;
 const step=(t,d=1/60)=>{g.render=()=>{};g.step(t,d);g.render=real},H=(x,z)=>W.groundAt(x,z),post=id=>O.posts.find(f=>f.id===id);
 const aim=(x,y,z)=>{const e=P.eye();P.yaw=Math.atan2(-(x-e.x),-(z-e.z));P.pitch=Math.atan2(y-e.y,Math.hypot(x-e.x,z-e.z))};
 const shots={},shot=(name,look)=>{for(let i=0;i<14;i++){W.update(.016,.016);look?.();g.render(1/60)}const c=document.createElement('canvas');c.width=1280;c.height=720;c.getContext('2d').drawImage(g.renderer.domElement,0,0,1280,720);shots[name]=c.toDataURL('image/jpeg',.88).split(',')[1]};
 const hour=h=>{g.city.weather.advance((h-g.city.weather.hour+24)%24);step(.1)};
 const begin=(h=13)=>{for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);step(.65);g.story.hush();hour(h);if(!g.weapons.holstered)I.tap('holster');step(.5)};
 const face=q=>aim(q.x,q.y??P.eye().y,q.z);
 const go=(q,r=.3,left=900)=>{I.set('forward',true);let ok=true;while(Math.hypot(q.x-P.pos.x,q.z-P.pos.z)>r){if(!left--){ok=false;break}P.yaw=Math.atan2(P.pos.x-q.x,P.pos.z-q.z);P.pitch=0;step(1/60)}I.set('forward',false);return ok};
 const way=(q,r=.4)=>{const L=g.nav.path(P.pos,q);if(!L)return go(q,r);for(const k of L.slice(1))if(!go(k,.45))return false;return go(q,r)};
 // from far off, with the back turned first, so that the men are there as in a real approach
 const arrive=(id,at)=>{const s=post(id).site,q=at||s.P(0,16);const far=u.roads.flat().map(([x,z])=>[x,z,Math.hypot(x-s.x,z-s.z)]).filter(r=>r[2]>95&&r[2]<170).sort((a,b)=>a[2]-b[2])[0];
  if(far){P.teleport(V(far[0],H(far[0],far[1])+.05,far[1]));for(let i=0;i<8;i++){P.yaw+=1.3;step(.45,1/30)}}P.teleport(V(q.x,H(q.x,q.z)+.05,q.z));step(.3);return O.garrison(id).map(m=>m.e).filter(e=>e?.alive)};
 const use=t=>{I.set('interact',true);I.tap('interact');step(t);I.set('interact',false);step(.2)};
 // a place to shoot from with a corner to step back behind, as a player would look for one: [where he sees them, where nobody sees him]
 const vantage=(id,men,min,max,h=1.55)=>{const s=post(id).site,los=(x,z,e)=>g.physics.lineOfSight(V(x,H(x,z)+h,z),e.eye),out=[];
  for(let r=min;r<=max;r+=3)for(let k=0;k<40;k++){const a=k*Math.PI/20,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;if(u.distance(x,z)>17||!Number.isFinite(H(x,z)))continue;const n=g.nav.nearest(V(x,H(x,z),z),1);if(!n||Math.abs(n.y-H(x,z))>.6)continue;
   const see=men.filter(e=>los(n.x,n.z,e)).length;if(!see)continue;
   for(const [i,j] of [[2,0],[-2,0],[0,2],[0,-2],[1.6,1.6],[-1.6,1.6],[1.6,-1.6],[-1.6,-1.6]]){const q=g.nav.nearest(V(n.x+i,n.y,n.z+j),1);if(q&&q!==n&&Math.hypot(q.x-n.x,q.z-n.z)>1&&!men.some(e=>los(q.x,q.z,e))){out.push({at:V(n.x,n.y,n.z),hide:V(q.x,q.y,q.z),see,r});break}}}
  return out.sort((a,b)=>a.see-b.see||b.r-a.r)[0]};
 return {vantage,g,V,P,I,W,u,H,O,post,step,aim,shot,shots,begin,hour,face,go,way,arrive,use,ai}};
