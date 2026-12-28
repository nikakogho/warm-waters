// The hill in the connected city uses the chapter's rig, compacted to the
// plateau. Ladders, their hand targets and collision all follow the same origin.
import {Vector3} from 'three';
import {install,wheel} from '../world/mast.js';
import {fair} from '../world/mast-fair.js';
import {plants} from '../world/nature.js';
import {rng} from '../world/geo.js';
import {L} from '../world/textures.js';

export const mastSite=[-486,-315];
export function buildHill(G,B,C,mats,scene,ground){
 const roadX=-456,[X,Z]=mastSite,Y=ground(X,Z),origin=new Vector3(X,Y,Z);
 const local={heightAt:(x,z)=>ground(X+x,Z+z)-Y,climbs:[]};
 const translated=fn=>(surface,x,y,z,...args)=>C[fn](surface,x+X,y+Y,z+Z,...args);
 B.at(X,Y,Z,0,()=>install(local,B,{box:translated('box'),cyl:translated('cyl')},19));
 for(const run of local.climbs){
  for(const v of [run.bottom,run.top,run.hold,run.rungs.first])v.add(origin);
  run.rungs.end+=Y;
  G.climbs.push(run);
 }
 const hill={ground,heightAt:ground,scan:G.scan};
 const spin=wheel(hill,B,C,scene,-456,-210,.12);
 fair(hill,B,C,mats,scene,{
  stall:[[-473,-239,1.35,0x218c8b,'ბილეთები'],[-473,-232,1.35,0xe04530,'ნაყინი'],
         [-438,-234,-1.4,0xffb330,'ყავა'],[-438,-227,-1.4,0x218c8b,'სუვენირები']],
  festoon:[[-469,-243,-442,-240],[-469,-237,-442,-234],[-469,-229,-442,-226]],
  rail:[[-468,-222,-459,-222],[-453,-222,-444,-222],[-444,-222,-440,-218]]
 });
 // The west footing sits in the background grove. The east one clears
 // the road. Leave a paved service apron from the road to the chapter
 // sign and the first ladder, on the level part of the plateau.
 B.quad([-490,Y+.02,-301],[-462,Y+.02,-301],[-462,Y+.02,-318],[-490,Y+.02,-318],L.asphalt,0x909193);
 const R=rng(2405),{cypress,plane,shrub}=plants(hill,B,C,R);
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const x=roadX+s*(12+R()*4),z=-339+i*7;
   if(s<0&&(z<-332||z>=-318))continue;
   cypress(x,z,8+R()*6);
   shrub(x+1.2,z,.7);
  }
  for(let i=0;i<8;i++){
   const x=roadX+s*(23+R()*6),z=-280+i*8;
   if(i%3===0)plane(x,z,10+R()*4);
   else cypress(x,z,8+R()*6);
  }
 }
 // Break the exposed skyline with a wooded ridge, beyond the west
 // perimeter. No colliders out there. Keep the funicular alignment clear.
 const grove=plants(hill,B,{cyl(){}},R);
 for(let i=0;i<47;i++){
  const x=-502-R()*16,z=-457+5.3*i+R()*2;
  if(Math.hypot(x-(X-19),z-(Z-25))<9)continue;
  if(i%4===0)grove.plane(x,z,13+R()*9);
  else grove.cypress(x,z,10+R()*10)
 }
 // Follow the actual road grade, including the change of slope at the crest.
 // White edge stripes and intermittent centre paint define a metric scale.
 const line=(x,z,l,w,color)=>{
  const p=(u,v)=>[u,ground(u,v)+.026,v];
  B.quad(p(x-w,z+l),p(x+w,z+l),p(x+w,z),p(x-w,z),L.paint,color)
 };
 for(let z=-452;z<-294;z+=2){
  if(z%6===0)line(roadX,z,2,.075,0xe7c471);
  for(const side of [-1,1]){
   line(roadX+side*5.35,z,2,.065,0xf3efdf);
   const x=roadX+side*(6.5+R()*3.6);
   if(z<-345||(side<0&&z>-300))shrub(x,z+R(),.42+R()*.32);
   if(z<-345&&z%4===0){
    const xx=x+side*(3+R()*4);
    shrub(xx,z,.65+R()*.09)
   }
  }
 }
 return {spin};
}
