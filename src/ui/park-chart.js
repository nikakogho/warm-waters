import {parkPoint} from '../city/summit-park.js';
import map from '../world/maps/mast.js';

// Cached once at map creation. Use the actual collision edge and AI radii.
// The train is dashed to distinguish it from continuous street access.
export function parkChart(ctx){
 const {mast,chapters}=ctx.world.uptown;
 const area=new Path2D(),track=new Path2D(),routes=new Path2D(),cable=new Path2D();
 const poly=(path,points)=>{
  path.moveTo(points[0].x,points[0].z);
  for(const {x,z} of points.slice(1))path.lineTo(x,z)
 };
 poly(area,mast.outline);area.closePath();
 poly(area,[parkPoint(-18,4),parkPoint(18,4),parkPoint(18,42),parkPoint(-18,42)]);area.closePath();
 track.moveTo(...chapters.mast);track.lineTo(parkPoint(0,7).x,parkPoint(0,7).z);
 const at=([x,z])=>mast.at(x,z);
 poly(routes,[parkPoint(0,7),parkPoint(0,33),mast.at(74,94),...map.roads[0].pts.map(at)]);
 poly(routes,map.roads[1].pts.map(at));
 for(const c of map.ziplines)poly(cable,[at(c.from),at(c.to)]);
 const icons=new Path2D(),tower=mast.at(0,0),wheel=mast.at(-316.6,26.3);
 icons.rect(tower.x-7,tower.z-7,14,14);
 icons.moveTo(wheel.x+10,wheel.z);icons.arc(wheel.x,wheel.z,10,0,Math.PI*2);
 return {area,view:{x:-1150,z:-1070,w:2910,h:2720},paint(g,x,z,k,r,detail){
  if(x-r> -1450||x+r< -2520||z+r< -910||z-r> -690)return;
  g.save();
  const stroke=(path,colour,w)=>{g.lineWidth=w/k;g.strokeStyle=colour;g.stroke(path)};
  g.fillStyle='#28433d';g.fill(area);stroke(area,'#aed6b6',1.4);
  stroke(track,'#29252a',4);g.setLineDash([5/k,4/k]);stroke(track,'#f9c1a9',2);g.setLineDash([]);
  if(detail){
   const guards=ctx.city?.chapters?.mast?.guards;
   if(ctx.story?.roaming&&ctx.mission.id==='stairs'&&guards){
    g.save();g.clip(area);g.beginPath();
    for(const {pos,r} of guards.zones){
     g.moveTo(pos.x+r,pos.z);g.arc(pos.x,pos.z,r,0,Math.PI*2)
    }
    g.fillStyle='#b8262699';g.fill();g.lineWidth=1.4/k;g.strokeStyle='#ff8a7e';g.stroke();g.restore()
   }
   stroke(routes,'#131e20',4);stroke(routes,'#dbd4af',2);
   g.setLineDash([4/k,3/k]);stroke(cable,'#ffcf63',1.8);g.setLineDash([]);
   g.fillStyle='#241e1d';g.fill(icons);stroke(icons,'#f7db9f',1.4)
  }
  g.restore()
 }}
}
