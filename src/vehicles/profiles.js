// Geometry in body-local metres (origin CAR.ride above road, nose -Z).
// Effective HP scales incoming damage, keeping saved hull health on its original scale.
import {CAR,HULL} from './tune.js';
import {variants} from './transport.js';

function shape(label,{half,width,roof,axle,track,r,tyre=.22,eye,wheelAt,belt,front,rear,tall=false}){
 const hull=[],rows=Math.ceil((half*2-.68)/.67),upper=Math.min(.24,(roof-belt)/2);
 for(const side of [-1,1]){
  for(let i=0;i<=rows;i++)hull.push([side*(width-.34),belt-CAR.ride-.34,(half-.34)*(2*i/rows-1),.34]);
  for(const z of [front+upper,(front+rear)/2,rear-upper])hull.push([side*(width-upper-.1),roof-CAR.ride-upper,z,upper]);
 }
 return {label,tall,roof,eye,wheelAt,extents:[width,half],axle,track,wheelRadius:r,tyreWidth:tyre,hull,
  cabin:[-width-.04,-.6,-half,width+.04,roof-CAR.ride+.12,half],
  box:[[-width,-.27,-half,width,belt-CAR.ride,half],[-width+.075,belt-CAR.ride,front,width-.075,roof-CAR.ride,rear]]};
}
function tune(base,kg,hp,[accel,power,vmax,brake,rear,drag],[max,lat,rate,front,back,slide,off,droop],springs){
 return {...base,mass:kg/CAR.mass,armor:hp/HULL.health,springs,droop,
  drive:{...CAR.drive,accel,power,vmax,brake,rear,drag},
  steer:{...CAR.steer,max,lat,rate,back:rate*1.5},
  traction:{...CAR.grip,front,rear:back,slide,off:{...CAR.grip.off,dirt:off,grass:off*.92}}};
}
const stock={
 sedan:tune(variants.sedan,1130,262,[7.6,87,31,12,.58,.0034],[.60,11,3.1,1.02,1.06,.80,.79,.14],[.80,.72]),
 taxi:tune(variants.taxi,1210,278,[7.1,78,28,11.7,.58,.0034],[.64,10.6,2.9,1,1.04,.79,.80,.155],[.72,.65]),
 compact:tune(variants.compact,930,232,[7.9,77,29,12.3,.37,.0031],[.675,11.5,3.6,1.04,1.07,.79,.75,.125],[.88,.74]),
 bus:tune(variants.bus,2120,360,[5.3,52,21,9.8,.62,.004],[.54,8.8,2.45,.93,.98,.74,.76,.175],[.85,.72]),
 truck:tune(variants.truck,2430,528,[4.95,46,19,9,.67,.0043],[.50,8.2,2.2,.92,.97,.76,.86,.19],[1.3,.85])
};
const modern={
 crossover:tune(shape('Crossover',{half:2.28,width:.943,roof:1.607,axle:1.375,track:.801,r:.383,tyre:.293,eye:[-.37,.698,-.016],wheelAt:[-.37,.39,-.416],belt:1.14,front:-1.016,rear:2.12}),
  1630,328,[6.92,104,32,12.15,.49,.0033],[.59,11.15,3.24,1.065,1.08,.81,.86,.154],[1.12,.90]),
 estate:tune(shape('City hatch',{half:1.93,width:.866,roof:1.59,axle:1.22,track:.741,r:.312,tyre:.205,eye:[-.37,.72,-.07],wheelAt:[-.37,.415,-.47],belt:1.056,front:-1.015,rear:1.648}),
  995,237,[8.25,94,31.2,12.55,.31,.0030],[.695,11.85,3.87,1.07,1.085,.8,.72,.119],[.94,.79]),
 goblin:tune(shape('V12 Goblin',{half:2.25,width:1.02,roof:1.096,axle:1.234,track:.782,r:.327,tyre:.35,eye:[-.285,.307,.15],wheelAt:[-.285,.054,-.235],belt:.79,front:-1.04,rear:.78}),
  1395,226,[11.3,213,45,14.6,.75,.00226],[.535,13.6,4.02,1.21,1.18,.76,.56,.078],[1.89,1.17]),
 coupe:tune(shape('Sport coupe',{half:2.075,width:.90,roof:1.175,axle:1.27,track:.724,r:.328,tyre:.263,eye:[-.38,.384,.36],wheelAt:[-.38,.096,-.035],belt:.91,front:-.78,rear:1.5}),
  1340,248,[9.4,148,37,13.4,.65,.00275],[.575,12.6,3.85,1.14,1.16,.82,.69,.095],[1.56,1.02]),
 executive:tune(shape('Executive',{half:2.17,width:.90,roof:1.50,axle:1.261,track:.744,r:.344,eye:[-.38,.61,.09],wheelAt:[-.38,.30,-.43],belt:1.055,front:-.8,rear:1.56}),
  1480,304,[8.05,110,33,12.7,.6,.00295],[.565,11.7,3.2,1.07,1.10,.83,.76,.12],[1.14,.91]),
 suv:tune(shape('SUV',{half:2.15,width:.91,roof:1.715,axle:1.2335,track:.745,r:.377,eye:[-.38,.74,.09],wheelAt:[-.38,.355,-.43],belt:1.025,front:-.9,rear:1.91}),
  1720,350,[7.15,93,30,11.6,.51,.0034],[.585,10.5,2.94,1.01,1.05,.8,.89,.176],[1.12,.84]),
 offroader:tune(shape('Lifted 4x4',{half:2.11,width:.88,roof:1.983,axle:1.27,track:.755,r:.457,tyre:.39,eye:[-.34,1.055,-.04],wheelAt:[-.34,.675,-.425],belt:1.22,front:-.92,rear:1.84}),
  2020,400,[6.75,82,26,10.9,.5,.0042],[.615,9.0,2.72,1,1.045,.81,.98,.21],[1.02,.81]),
 van:tune(shape('Delivery van',{half:2.48,width:.87,roof:2.18,axle:1.56,track:.736,r:.325,tyre:.205,tall:true,eye:[-.428,.95,-.924],wheelAt:[-.428,.64,-1.362],belt:1.16,front:-1.82,rear:2.41}),
  1930,335,[5.8,69,24,10.4,.45,.0041],[.555,9.1,2.55,.965,1,.79,.80,.15],[1.06,.83]),
 exotic:tune(shape('Supercar',{half:2.23,width:.934,roof:1.07,axle:1.205,track:.786,r:.328,tyre:.27,eye:[-.36,.298,.178],wheelAt:[-.36,.07,-.218],belt:.81,front:-.8,rear:1.54}),
  1260,213,[10.5,172,40,14.2,.69,.00258],[.555,13.2,4.15,1.18,1.19,.78,.64,.085],[1.76,1.12])
};
export function vehicleProfile(paint,style){
 if(Object.hasOwn(modern,style))return modern[style];
 return stock[paint]??variants[paint];
}
// Open scouts share the original asymmetric axle layout and gun/seat anchors.
// Keep their model kit empty for passenger and mounted-weapon code.
const scouts={
 green:tune({open:true,label:'Armed scout'},1150,320,[6.6,64,25,11.5,.58,.0036],[.60,11,3.1,1.02,1.06,.80,.80,.13],[1,1]),
 sand:tune({open:true,label:'Scout'},1090,300,[6.95,71,27,11.65,.55,.00355],[.62,10.8,3.2,1.03,1.065,.81,.87,.16],[.9,.94]),
 courier:tune({open:true,label:'Courier'},1020,265,[7.45,82,30,11.95,.57,.0033],[.65,11.35,3.4,1.04,1.08,.82,.82,.145],[.96,.90])
};
export const driveProfile=(paint,style)=>scouts[paint]??vehicleProfile(paint,style);
export function vehicleStats(paint,style){
 const k=driveProfile(paint,style),d=k?.drive||CAR.drive,[w,l]=k?.extents||[.88,1.9];
 return {label:k?.label||'Scout',kmh:Math.round(3.6*Math.min(d.vmax,Math.cbrt(d.power/d.drag))),
  kg:Math.round((k?.mass||1)*CAR.mass),hp:Math.round((k?.armor||1)*HULL.health),
  accel:d.accel,brake:d.brake,steer:(k?.steer||CAR.steer).max,grip:(k?.traction||CAR.grip).front,
  height:k?.roof||1.68,length:l*2,width:w*2};
}
