import {CITY_LANES,CITY_ROAD} from '../world/maps/old-town-road.js';

// Only the public approaches to the old quarter. The southern branch
// through the garrison on Gomi and the porter's lane are deliberately absent.
// Centre lines follow the Betlemi pedestrian descent, north edge of Ascana
// Lane up to the old road, and lower Data Gulua Ascent (survey way 554).
const approaches=[
 ...CITY_LANES,
 [[-464,-131.5],[-457,-131],[-453,-137],[-452,-145],[-448,-152],[-439,-152],[-423,-168],[-418,-183],[-407,-194]],
 [[-457,-131],[-449,-128],[-427,-127],[-418,-124.5],[-403,-125],[-389,-135],[-380,-144],[-372,-144],[-365,-139]],
 [[-99,-1],[-84.2,17.4],[-84.2,21.4],[-86,24.4],[-100.1,32.8]]
];
const civilian=new Set(['sedan','compact','taxi','bus','bike','courier']);
function pavement(x,z){
 for(const line of approaches)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],px=x-a[0],pz=z-a[1];
  const t=Math.max(0,Math.min(1,(dx*px+dz*pz)/(dx*dx+dz*dz)));
  if((px-t*dx)**2+(pz-t*dz)**2<(line===CITY_ROAD?4.25:3.5)**2)return true
 }
 return false
}

// No state or awareness is cleared here. A guard who noticed trouble
// continues to follow the normal perception, memory and search rules.
export function publicPassage(A,e,noise=''){
 const g=A.ctx,id=g?.mission?.id;
 if(!g?.city||(id!=='stairs'&&id!=='baths')||e.streetPost||e.reinf||
    !g.world?.MAP?.city||A.level!=='calm'||A.search?.on||A.squad?.known||A.raised||
    A.bodyAlarm||A.t-A.lastFight<6||g.city.occupation?.wanted||
    (e.state!=='post'&&e.state!=='patrol')||e.awareness>0||e.wary||e.mem?.known)return false;
 const p=g.player,w=g.weapons,car=g.vehicles?.mine;
 if(!w||!p?.alive||p.carrying||p.tankSeat||p.hidden||w.aiming||w.throwing||w.reloading)return false;
 if(car){
  if(p.mode!=='drive'||!w.hidden||car.mount||car.wreck||!civilian.has(car.m?.paint)||
     g.vehicles.driver?.gunOut||g.vehicles.driver?.post||noise&&noise!=='engine')return false
 }else if(p.mode!=='walk'||!w.holstered||p.binoculars||p.handsBusy||p.crouched||
          p.sliding||p.sprinting||p.vel?.y>2||p.blocked||noise&&noise!=='step')return false;
 const {x,y,z}=p.pos;
 if(!pavement(x,z))return false;
 if(!(Math.abs(y-g.world.heightAt(x,z))<(car?1.3:.85)))return false;
 return g.mission.enemies?.some(s=>s.id===e.id)===true
}
