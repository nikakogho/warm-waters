// Floor anchors only. The west stair wall faces +X. Cups and ward pulls
// face -Z. Keep both cords between bed frames and clear of the patrol lane.
export function nightBellSite(g){
 const sub=g.world.uptown?.subsurface,c=sub?.clinic;
 const mouth=sub?.mouths?.find(q=>q.id==='clinic-vera')?.pos;
 if(!mouth||!c)return null;
 const board=mouth.clone();
 board.x-=1.82;board.z+=.7;board.y-=.7*6.6/12;
 const pulls=[-11.8,1.1,13.1].map(x=>c.at(x,12.58));
 return {board,boardYaw:Math.PI/2,cups:[-1.9,-1,-.1].map(x=>c.at(x,-.92)),pulls,
  cut:pulls.map(p=>p.clone().setX(p.x+.97))}
}
