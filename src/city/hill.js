// The hill in the connected city uses the chapter's rig, compacted to the
// plateau. Ladders, their hand targets and collision all follow the same origin.
import {Vector3} from 'three';
import {install,wheel} from '../world/mast.js';
import {fair} from '../world/mast-fair.js';
import {plants} from '../world/nature.js';
import {rng} from '../world/geo.js';

export function buildHill(G,B,C,mats,scene,ground){
 const X=-456,Z=-265,Y=ground(X,Z),origin=new Vector3(X,Y,Z);
 const local={heightAt:(x,z)=>ground(X+x,Z+z)-Y,climbs:[]};
 const translated=fn=>(surface,x,y,z,...args)=>C[fn](surface,x+X,y+Y,z+Z,...args);
 B.at(X,Y,Z,0,()=>install(local,B,{box:translated('box'),cyl:translated('cyl')},28));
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
 // Keep the approach, transmitter east of the road and all ladder exits clear.
 const R=rng(2405),{cypress,plane,shrub}=plants(hill,B,C,R);
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const x=X+s*(12+R()*4),z=-339+i*7;
   cypress(x,z,8+R()*6);
   shrub(x+1.2,z,.7);
  }
  for(let i=0;i<8;i++){
   const x=X+s*(23+R()*6),z=-280+i*8;
   if(i%3===0)plane(x,z,10+R()*4);
   else cypress(x,z,8+R()*6);
  }
 }
 return {spin};
}
