// The Baths rescue receipt survives chapter and layout changes. Read it on
// map open instead of creating a second source of truth for discoveries.
const tips=[
 ['c0','Otar','lermontovi','Lermontovi','Red rug, one stripe. Check the road from behind the yellow pots.'],
 ['c1','Luka','besiki','Besiki','Blue rug, two stripes. Go under the washing.'],
 ['c2','Zaira','kiacheli','Kiacheli','Green rug, three stripes. Cross the little garden.']
];
export function escapeNotice(g,id){
 if(!g.world?.uptown?.survey||g.mission.id!=='baths')return;
 const tip=tips.find(q=>q[0]===id);
 if(!tip)return;
 const points=g.world.uptown.courtyards?.find(q=>q.id===tip[2])?.points;
 if(!points?.length)return;
 const p=g.player.pos,dist=q=>Math.hypot(p.x-q.x,p.z-q.z);
 const d=Math.min(dist(points[0]),dist(points.at(-1)));
 const range=d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
 g.ui?.toast?.(tip[1]+' added a footpath to your map · '+tip[3]+', '+range+' away','good')
}
export function escapeRoutes(g){
 const u=g.world?.uptown,p=g.player?.pos,book=g.city?.progression;
 if(!u?.survey||!p||!book?.claimed)return [];
 const out=[];
 for(const [key,name,id,street,line] of tips){
  // The desk lends directions only while the foot bonus is still open.
  // Luka's permanent route stays independent of the newspaper delivery.
  const passage=id==='besiki'&&g.city.activities?.needsPassage;
  if(!passage&&!book.claimed('baths:rescue:'+key))continue;
  const court=u.courtyards?.find(q=>q.id===id);
  if(!court)continue;
  const path=court.points.slice(),distance=q=>(p.x-q.x)**2+(p.z-q.z)**2;
  if(distance(path.at(-1))<distance(path[0]))path.reverse();
  const {x,z}=path[0];
  if(passage){
   out.push({x,z,label:'Blue rug · Foot bonus',passage:true,request:'edition',escape:path});
   continue
  }
  out.push({x,z,label:street+' · Shortcut',status:name+' · On foot',summary:line+' Pin the entrance to follow it through.',escape:path})
 }
 return out
}
// The compass changes its destination only after the player reaches the
// chosen mouth. Neither the search nor a recorded plate changes here.
export function reachPin(city){
 const path=city.pin?.escape;
 if(!path){city.pin=city.footpath=null;return}
 const {x,z}=path.at(-1);
 const {passage,request}=city.pin;
 city.pin={x,z,label:'On foot · Far exit',...(passage?{passage,request}:{})};
 city.footpath=path
}
