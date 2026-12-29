// The Baths rescue receipt survives chapter and layout changes. Read it on
// map open instead of creating a second source of truth for discoveries.
const tips=[
 ['c0','Otar','lermontovi','Lermontovi','Red rug, one stripe. Cut through the flower pots.'],
 ['c1','Luka','besiki','Besiki','Blue rug, two stripes. Go under the washing.'],
 ['c2','Zaira','kiacheli','Kiacheli','Green rug, three stripes. Cross the little garden.']
];
export function escapeNotice(g,id){
 if(!g.world?.uptown?.survey||g.mission.id!=='baths')return;
 const tip=tips.find(q=>q[0]===id);
 if(tip)g.ui?.toast?.(tip[1]+' marked a foot escape · '+tip[3]+' [M]','good')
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
  out.push({x,z,label:street+' · Foot escape',status:name+' · Pin both ends',summary:line+' Leave the car. Stay out of sight.',escape:path})
 }
 return out
}
// The compass changes its destination only after the player reaches the
// chosen mouth. Neither the search nor a recorded plate changes here.
export function reachPin(city){
 const path=city.pin?.escape;
 if(!path){city.pin=null;return}
 const {x,z}=path.at(-1);
 const {passage,request}=city.pin;
 city.pin={x,z,label:'On foot · Far exit',...(passage?{passage,request}:{})};
 city.footpath=path
}
