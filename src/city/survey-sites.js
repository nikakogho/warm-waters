/** Survey stops use signed arc length. Positive = right of outbound road.
 * A negative value places the stop on the other kerb. Gate yaw follows
 * the local tangent even where consecutive stages span several turns.
 */
function locate(line,metres,side){
 let left=metres;
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],length=Math.hypot(u-x,v-z);
  if(length<1e-6)continue;
  if(left>length&&i<line.length-1){left-=length;continue}
  const dx=(u-x)/length,dz=(v-z)/length,d=Math.min(left,length);
  return {x:x+dx*d-dz*side,z:z+dz*d+dx*side,dx,dz}
 }
 throw Error('Empty street survey')
}

export function along(line,metres,side=0){
 const {x,z}=locate(line,metres,side);
 return [x,z]
}

function at(line,metres,offset){
 const side=Math.sign(metres);
 const {x,z,dx,dz}=locate(line,Math.abs(metres),side*offset);
 return {x,z,yaw:offset?Math.atan2(dz*side,-dx*side):Math.atan2(dx,dz)}
}

const counters={house:138,bread:591,med:896,car:-499,arms:-2670};
export function placeShops(road,locations){
 return locations.map(({dir,...shop})=>{
  const site={...shop,...at(road,counters[shop.id],11.4)};
  if(shop.id==='car'){
   const bay=at(road,-508,8.5);
   site.bay={...bay,yaw:site.yaw-Math.PI/2}
  }
  return site
 })
}

const desks={liberty:780,rustaveli:1665,mast:979};
// Null keeps a stop on the original Old Town grid. Drive jobs are budgeted
// around 6–8 m/s plus an allowance for reaching the car and boarding it.
const stops={
 school:[null,52,146],
 time:[-766,844],mail:[805,-661,558],meters:[-816,958],ice:[854,-2704],
 seats:[-1695,1590],seal:[1725,-1568],signal:[-1708,1782],
 loop:[1669,1322,935,597],
 tickets:[871,-1180],flares:[-845,949],loud:[925,-1071],
 descent:[893,584,325,130]
};
const script={
 ice:{seconds:327,brief:'The clinic in Vera needs insulin. Park near the cold pack and take it up Rustaveli.'},
 signal:{verbs:['Cut the opera feed','Cut the boulevard feed']},
 loop:{seconds:212,brief:'Park here first. Trace the night bus route back to the bakery below the square.',
  verbs:['Pass the theatre','Follow the avenue','Approach the square','Finish by the bakery']},
 tickets:{brief:'Collect the old tickets and take them to the lower funicular station.',
  verbs:['Collect a roll of tickets','Restock the station kiosk']},
 flares:{verbs:['Read the hill post','Read the station post']},
 loud:{brief:'Knock out the two loudspeakers on the climb before the next announcement.',
  verbs:['Disconnect the hill speaker','Unplug the station speaker']},
 descent:{seconds:180,brief:'Bring a car to this board. Race downhill before the brigade closes the way to the square.',
  verbs:['Start down the hill','Follow the switchback','Pass the lower bend','Return to the square']}
};
export function placeBoards([main,spur],boards){
 return boards.map(b=>{
  const road=b.district==='mast'?spur:main;
  const desk=desks[b.district]?at(road,desks[b.district],11.4):{};
  return {...b,...desk,jobs:b.jobs.map(j=>{
   if(!stops[j.id])return j;
   const {verbs,...text}=script[j.id]||{};
   return {...j,...text,stages:j.stages.map((t,i)=>{
    const m=stops[j.id][i];
    return m===null?t:{...t,...at(road,m,t.kind==='gate'?0:9),verb:verbs?.[i]??t.verb}
   })}
  })}
 })
}
