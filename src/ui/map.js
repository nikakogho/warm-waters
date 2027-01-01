import {mapPointer} from './map-pointer.js';
import {choosingDescent,drawDescents} from './baths-descent.js';
import {densify} from '../world/geo.js';
import {approachPath} from './approach-path.js';
import {activeGoals,splitMini} from './objective-layout.js';
import {parkChart} from './park-chart.js';
import {warning,perimeters} from './yard-map.js';
import {tunnelSheet} from './tunnel-map.js';
import {fieldLabels} from './operations-map.js';
import {territoryPaint} from './sector-fill.js';
import {districtAt} from '../city/occupation.js';
import {controlLayer,sectorReports} from './district-map.js';
import {gates} from '../city/cordon.js';
import {CITY_ROAD,WEST_APPROACH} from '../world/maps/old-town-road.js';
import {drawAtlas,atlasImage} from './atlas.js';
import {destinations,directory} from './directory.js';
// Minimap and full map, drawn once from the real footprints and then only rotated and blitted.
// A map is one or more sheets {title:[en,ka],half,at:[x,z],view:{x,z,w,h},labels:[[text,x,z]],keys:[css class],draw(g,X,Z,px),when(pos),known()}. The first whose `when` holds is shown;
// while `known` is false the player has not found it yet and sees none. A world of its own (test worlds, the bunker) brings world.sheets; without them it has no map at all.
import{h,surface,cls}from'./dom.js';import{C,starPoints}from'./ornament.js';
import{MAP}from'../world/maps/index.js';
const PX=MAP.city?2.5:screen.height*(devicePixelRatio||1)>1200?5:3.2; // metres each side, baked pixels per metre
const BATH=/bath|abano|აბანო/i,HOLY=/church|cathedral|mosque|synagogue|monastery|sioni|metekhi/i;
const ROADW={primary:11,secondary:9,tertiary:7,residential:5.5,unclassified:5.5,pedestrian:5,living_street:5,service:3.6,footway:2,path:1.6,steps:2.4,track:2.2,cycleway:1.8};
function bake(S){const c=document.createElement('canvas');c.width=c.height=S.half*2*PX;const g=c.getContext('2d'),X=v=>(v-S.at[0]+S.half)*PX,Z=v=>(v-S.at[1]+S.half)*PX;g.fillStyle='#2a211c';g.fillRect(0,0,c.width,c.height);g.lineJoin=g.lineCap='round';S.draw(g,X,Z,PX);return c}
export const town=(geo,HALF,CX,CZ)=>(g,X,Z)=>{
 const trace=(p,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));if(close)g.closePath()},near=p=>p.some(q=>Math.abs(q[0]-CX)<HALF+20&&Math.abs(q[1]-CZ)<HALF+20);
 for(const a of geo.green||[])if(a.area&&a.pts.length>2){trace(a.pts,1);g.fillStyle='#2f3d2c';g.fill()}
 for(const w of geo.water||[]){if(w.area){trace(w.pts,1);g.fillStyle='#1b6d7c';g.fill()}else{trace(w.pts);g.strokeStyle='#1b6d7c';g.lineWidth=4*PX;g.stroke()}}
 for(const r of[...geo.roads||[],...MAP.roads||[]]){if(!near(r.pts))continue;trace(r.pts);g.strokeStyle=r.cls==='steps'?'#c08a4e':'#77665a';g.lineWidth=(ROADW[r.cls]||4)*PX*.8;if(r.cls==='steps')g.setLineDash([2.4*PX,1.6*PX]);g.lineCap=r.cls==='steps'?'butt':'round';g.stroke();g.setLineDash([])}
 // The fortress cuts across mapped paths. Match narikala.js's stonework
 // and leave the actual 3.1 m gate open on both maps.
 g.save();g.lineCap='butt';
 for(const wall of geo.points||[]){
  if(wall.cls!=='city_wall'||!wall.pts.some(([x,z])=>x>-300&&x<-90&&z>-40&&z<110))continue;
  const pts=densify(wall.pts,2.2);
  g.beginPath();
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[a,b]=pts[i];
   if(Math.hypot((x+a)/2+100.1,(z+b)/2-32.8)<1.55)continue;
   g.moveTo(X(x),Z(z));g.lineTo(X(a),Z(b))
  }
  g.strokeStyle='#271b16';g.lineWidth=2.6*PX;g.stroke();
  g.strokeStyle='#cba884';g.lineWidth=1.65*PX;g.stroke()
 }
 g.restore();
 for(const b of geo.buildings||[]){if(!near(b.poly))continue;trace(b.poly,1);const n=b.name||'';g.fillStyle=BATH.test(n)?C.tile:HOLY.test(n)?'#e9d9b8':'#b9684a';g.fill();g.strokeStyle='#1a1310';g.lineWidth=1.2;g.stroke()}}
// The northern extension has its own compressed geography. Mask the old
// background north of the seam, then draw the streets the player can use.
function campaignSheet(geo,north){
 const at=north?[-190,-200]:MAP.mapAt,half=north?450:MAP.mapHalf;
 const labels=north?[
  ['Vera Park',-340,-514],['Rustaveli',-259,-411],['Liberty Square',-300,-313],
  ['Mtatsminda',-465,-286],['Kartlis Deda',-473,21],['Sololaki',-399,-62],['Narikala',-166,57],
  ['Abanotubani',33,57],['Mtkvari',72,-136]
 ]:MAP.labels;
 return {title:['City streets','თბილისი'],half,at,labels,keys:['bath','step'],
  view:north?{x:-190,z:-200,w:700,h:780}:MAP.mapView,
  draw(g,X,Z,px){
   g.save();const [x0,x1,z0,z1]=MAP.bounds;
   g.beginPath();g.rect(X(x0),Z(north?-180:z0),(x1-x0)*px,(z1-(north?-180:z0))*px);g.clip();
   town(geo,half,...at)(g,X,Z);
   const lane=MAP.props?.clearLane;
   if(lane?.length){
    g.beginPath();for(const [x,z] of lane)g.lineTo(X(x),Z(z));
    g.strokeStyle='#d9b28c';g.lineWidth=2.8*px;g.stroke()
   }
   g.restore();
   if(!north)return;
   const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(X(x),Z(z),w*px,d*px)};
   rect(x0,-580,x1-x0,400,'#382c24');
   rect(x0,-580,-414-x0,400,'#2f3d2c');
   rect(-414,-547,125,65,'#2f3d2c');
   const line=(path,w,color)=>{
    g.strokeStyle=color;g.lineWidth=w*px;
    g.beginPath();for(const [x,z] of path)g.lineTo(X(x),Z(z));g.stroke()
   };
   for(const path of north.roads)line(path,13,'#5a483c');
   for(const path of north.roads)line(path,9,'#ac9078');
   for(const [x,z,w,d] of north.footprints||[]){
    rect(x-w/2,z-d/2,w,d,'#231c18');
    rect(x-w/2+1,z-d/2+1,w-2,d-2,'#ab644a')
   }
   // The two rail tracks and the paved pedestrian climb on the west ridge.
   line([[-431,-449],[-431,-344]],5,'#1c2220');
   g.setLineDash([px,3*px]);
   line([[-431,-449],[-431,-344]],6,'#f6c6a4');
   line([[-406,-222],[-420,-222],[-420,-314],[-436,-314]],2.6,'#d7bc99');
   g.setLineDash([]);
   const [mx,mz]=north.locations.mast;
   line([[mx-6,mz+5],[mx,mz-7],[mx+6,mz+5],[mx-6,mz+5]],2,'#ffe5ca');
   for(const [x,z,r] of [[-456,-210,9],[-300,-286,5]]){
    g.beginPath();g.arc(X(x),Z(z),r*px,0,7);
    g.strokeStyle='#f6d6a7';g.lineWidth=2*px;g.stroke()
   }
   // Fade inaccessible scenery beyond the main avenue into the perimeter.
   g.save();g.beginPath();g.rect(X(-131),Z(-580),261*px,400*px);g.clip();
   rect(-131,-580,261,400,'#1b1918b8');
   for(let x=-550;x<135;x+=13)line([[x,-180],[x+400,-580]],1,'#e8d0a625');
   g.restore();
   if(!north.footprints){const [x,z]=north.locations.cups;rect(x-7,z-10,14,8,'#b9684a')}
  }}
}
// Project the geographic sheet directly, cropping to the canvas. Only
// the existing Old Town footprint needs a separate detailed tile.
function surveySheet(geo,north,park){
 const [x0,x1,z0,z1]=MAP.bounds,district=document.createElement('canvas');
 // Only allocate covered cells, not a second full canvas of the atlas.
 const tw=x1-x0,th=z1-z0;
 district.width=Math.ceil(tw*PX);district.height=Math.ceil(th*PX);
 const tile=district.getContext('2d');
 tile.fillStyle='#2a211c';tile.fillRect(0,0,district.width,district.height);
 tile.lineJoin=tile.lineCap='round';
 town(geo,320,-190,0)(tile,x=>(x-x0)*PX,z=>(z-z0)*PX);
 const base=atlasImage(),streets=new Path2D(),tiles=new Map(),connector=new Path2D();
 for(const [x,z] of [...CITY_ROAD,...WEST_APPROACH])connector.lineTo(x,z);
 const compounds=new Path2D(),halls=new Path2D(),approaches=new Path2D();
 for(const s of [...north.prisons||[],...north.bases||[]]){
  const rect=(p,m,n,w,d)=>{
   const q=s.at(m,n);p.moveTo(q.x,q.z);
   for(const [x,z] of [[w,n],[w,d],[m,d]]){
    const a=s.at(x,z);p.lineTo(a.x,a.z)
   }
   p.closePath()
  };
  const base=s.half===56,w=base?54:30,side=base?-40:-23,walk=base?61:36;
  rect(compounds,-w,-w,w,w);
  if(base)rect(halls,-23,-49,23,-15);else rect(halls,-16,-21,16,-3);
  approaches.moveTo(s.approach.x,s.approach.z);
  for(const q of [s.at(0,w),s.at(0,walk),s.at(side,walk),s.at(side,w)])approaches.lineTo(q.x,q.z)
 }
 const courtyards=new Path2D();
 for(const {points} of north.courtyards||[]){
  courtyards.moveTo(points[0].x,points[0].z);
  for(const p of points.slice(1))courtyards.lineTo(p.x,p.z)
 }
 const alleys=new Path2D();
 for(const {points} of north.lanes||[]){
  alleys.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)alleys.lineTo(...points[i])
 }
 for(const line of north.roads){
  streets.moveTo(...line[0]);
  for(let i=1;i<line.length;i++)streets.lineTo(...line[i])
 }
 // A frontage is drawn as one path in its 128 m tile. The minimap only
 // touches the few nearby tiles, regardless of the total route length.
 for(const [,,,poly] of north.footprintsSurvey||[]){
  const [x,z]=poly[0],key=Math.floor(x/128)*128+Math.floor(z/128);
  let path=tiles.get(key);if(!path)tiles.set(key,path=new Path2D());
  path.moveTo(x,z);for(let i=1;i<poly.length;i++)path.lineTo(...poly[i]);
  path.closePath()
 }
 function paint(g,cx,cz,k,r){
  g.save();g.scale(k,k);g.translate(-cx,-cz);
  if(base.naturalWidth)g.drawImage(base,-3000,-2800,3900,3400);
  g.fillStyle='#14232691';g.fillRect(-3000,-2800,3900,3400);
  // The same scale state applies at 720p and 4K. The overview uses
  // the unbroken atlas, the close view adds actual walkable geometry.
  const detail=r<480;
  if(detail&&cx+r>x0&&cx-r<x1&&cz+r>z0&&cz-r<z1)g.drawImage(district,x0,z0,tw,th);
  if(detail){
   g.fillStyle='#9f5a43';g.strokeStyle='#412f29';g.lineWidth=.8;
   for(let i=Math.floor((cx-r)/128)-1;i<=Math.floor((cx+r)/128)+1;i++){
    for(let j=Math.floor((cz-r)/128)-1;j<=Math.floor((cz+r)/128)+1;j++){
     const path=tiles.get(i*128+j);if(path){g.fill(path);g.stroke(path)}
    }
   }
  }
  g.lineCap=g.lineJoin='round';
  const line=(w,min,c)=>{g.lineWidth=Math.max(w,min/k);g.strokeStyle=c;g.stroke(streets)};
  if(north.lanes?.length){
   g.lineWidth=Math.max(15,4.6/k);g.strokeStyle='#172f42';g.stroke(alleys);
   g.lineWidth=Math.max(13,2.7/k);g.strokeStyle='#9fcffc';g.stroke(alleys);
   if(detail){g.lineWidth=9;g.strokeStyle='#324961';g.stroke(alleys)}
  }
  line(29,7,'#14363a');line(27,4,'#85e5d4');
  if(!detail){
   g.lineWidth=5/k;g.strokeStyle='#14363a';g.stroke(connector);
   g.lineWidth=2.7/k;g.strokeStyle='#85e5d4';g.stroke(connector)
  }else{
   line(20,1,'#344c4d');g.setLineDash([4,6]);line(.55,.8,'#97e9d5');
   g.setLineDash([]);g.lineWidth=4;g.strokeStyle='#342617';g.stroke(courtyards);
   g.setLineDash([2.3,1.4]);g.strokeStyle='#ffda86';g.lineWidth=1.8;g.stroke(courtyards)
  }
  park?.paint(g,cx,cz,k,r,detail);
  if(north.prisons?.length||north.bases?.length){
   g.setLineDash([]);g.strokeStyle='#bfa984';g.lineWidth=detail?6:1.4/k;g.stroke(approaches);
   g.fillStyle='#513d37';g.lineWidth=detail?1.4:1/k;g.fill(compounds);g.stroke(compounds);
   if(detail){g.fillStyle='#97654c';g.fill(halls);g.stroke(halls)}
  }
  g.restore()
 }
 return {title:['Tbilisi streets','\u10d7\u10d1\u10d8\u10da\u10d8\u10e1\u10d8'],span:83,
  view:park?park.view:{x:-1050,z:-1070,w:2650,h:2720},keys:[],paint,base}
}
function background(g,sheet,x,z,k,r){
 if(sheet.paint)sheet.paint(g,x,z,k,r);
 else g.drawImage(sheet.base,-(x-sheet.at[0]+sheet.half)*k,-(z-sheet.at[1]+sheet.half)*k,sheet.half*2*k,sheet.half*2*k)
}
// Keep the case and the truck separately readable, even when their world
// positions coincide. The leader points to the true position, not a new pin.
export function satchelSpot(q,u,edge,occupied){
 const free=([x,y])=>occupied.every(p=>!p||Math.hypot(p[0]-x,p[1]-y)>1.48*u);
 if(free(q))return q;
 for(const radius of [1.8,2.8])for(let i=0;i<8;i++){
  const t=i*Math.PI/4,p=[q[0]+u*radius*Math.sin(t),q[1]+u*radius*Math.cos(t)];
  if(Math.hypot(...p)<=edge&&free(p))return p
 }
 return q
}
function satchel(g,q,u,edge,occupied,selected,color){
 const at=satchelSpot(q,u,edge,occupied);
 g.save();
 if(at!==q){
  const a=(at[0]-q[0])*.36,b=(at[1]-q[1])*.36;
  g.beginPath();g.moveTo(q[0]+a,q[1]+b);g.lineTo(...at);
  g.strokeStyle=C.ink;g.lineWidth=.2*u;g.stroke();
  g.strokeStyle=color;g.lineWidth=.09*u;g.stroke()
 }
 g.translate(...at);g.scale(u,u);
 if(selected){
  g.strokeStyle='#fff';g.lineWidth=.1;g.beginPath();g.arc(0,0,.84,0,7);g.stroke()
 }
 g.strokeStyle=C.ink;g.lineWidth=.14;g.lineJoin='round';
 g.strokeRect(-.21,-.51,.42,.32);
 g.fillStyle=color;g.fillRect(-.54,-.3,1.08,.72);g.strokeRect(-.54,-.3,1.08,.72);
 g.fillStyle=C.ink;g.fillRect(-.54,-.05,1.08,.09);g.fillRect(-.1,-.12,.2,.29);
 g.restore();return at
}
export async function createMap(ctx,root){
 const survey=ctx.world?.uptown?.survey;
 const park=survey&&ctx.world.uptown.mast?parkChart(ctx):null;
 let sheets=ctx.world?.sheets;if(!sheets&&ctx.world?.MAP){let geo=ctx.world.geo?.geo;try{geo??=await(await fetch('src/world/geo-data.json')).json()}catch{geo={}}const at=MAP.mapAt||[0,0];
  sheets=MAP.city?[(survey?surveySheet:campaignSheet)(geo,ctx.world.uptown,park)]:[{title:MAP.title,half:MAP.mapHalf,at,view:MAP.mapView,labels:MAP.labels,keys:MAP.id==='abanotubani'?['bath','holy','step']:['holy','step'],draw:town(geo,MAP.mapHalf,...at)}]}
 if(survey&&ctx.world.uptown.shelter){
  const [{planSheet},{underground}]=await Promise.all([import('../world/bunkerplan.js'),import('../city/shelter-geometry.js')]);
  const origin=underground(0,0),below=()=>!!ctx.city?.chapters?.shelter?.inside;
  const plan=planSheet(below,()=>ctx.city?.chapters?.shelter?.hasPlan);
  const draw=plan.draw;
  plan.lower=true;
  plan.draw=(g,X,Z,k)=>draw(g,x=>X(x+origin.x),z=>Z(z+origin.z),k);
  plan.at[0]+=origin.x;plan.at[1]+=origin.z;
  plan.view.x+=origin.x;plan.view.z+=origin.z;
  plan.labels=plan.labels.map(([label,x,z])=>[label,x+origin.x,z+origin.z]);
  sheets[0].when=()=>!below();
  sheets.unshift(plan)
 }
 if(survey&&ctx.world.uptown.subsurface)sheets.unshift(tunnelSheet(ctx));
 sheets||=[];for(const s of sheets)if(!s.when&&!s.known&&!s.base)s.base=bake(s); // the others are drawn when first needed
 let sheet=null;const mini=surface('mini'),big=surface('big'),star=new Path2D('M'+starPoints(1,0).split(' ').join('L')+'Z');
 const mm=h('div',{class:'minimap'},mini.c,h('i',{class:'rim'}));let name,nameKa;const keys={},key=(k,t)=>keys[k]=h('span',{},h('i',{class:'k '+k}),t),bm=h('div',{class:MAP.city?'bigmap campaign-map':'bigmap'},h('header',{},name=h('b',{}),nameKa=h('span',{class:'ka',lang:'ka'}),h('span',{class:'close'},h('kbd',{},'M'),' Close')),big.c,
  h('footer',{},key('bath','Baths'),key('holy','Places of worship'),key('goal','Objective'),key('foe',MAP.city?'Tagged':'Tagged soldier'),key('step','Stairs'),MAP.city&&key('car','Car'),MAP.city&&ctx.world.uptown&&!survey&&key('metro','Metro'),survey&&h('span',{},'\u00a9 OpenStreetMap contributors \u00b7 Mapzen')));root.append(mm,bm);
 const index=MAP.city?directory(ctx,bm):null;

 // Keep the district visible above the clock even with the paper map folded.
 const zone=index?h('div',{class:'zone-readout'}):null;
 if(zone){
  zone.style.cssText='position:absolute;bottom:12.55rem;width:100%;text-align:center;pointer-events:none;font:700 .85rem system-ui;color:#fff3de;background:#101d21db;padding:.24rem 0;border-radius:.16rem';
  zone.hidden=true;mm.append(zone)
 }
 let zoneTime=0,previousZone='',street='';
 function showZone(dt){
  if(!zone||!ctx.city?.territories||(zoneTime-=dt)>0)return;
  zoneTime=.35;
  const id=districtAt(ctx.player.pos,survey),state=ctx.city.territories.status(id).state;
  const {x,z}=ctx.player.pos,u=ctx.world.uptown;
  const court=survey&&u.courtyards?.find(c=>c.inside(x,z,4));
  street=!survey||ctx.city.chapters?.inside?'':court?court.id[0].toUpperCase()+court.id.slice(1)+' yard':u.streetName?.(x,z,street)||'';
  if(park&&u.mast.inside(x,z))street='Mtatsminda Park';
  // Nothing on the pavement overhead concerns a man in the galleries.
  const below=survey&&u.subsurface?.covers(x,ctx.player.pos.y,z);
  const near=survey&&warning(ctx,x,z),yard=below&&!near?.underground?null:near;
  if(yard?.underground)street=yard.street;
  else if(below)street='Service gallery';
  const key=id+state+street+(yard?yard.label+yard.inside:'');
  if(previousZone===key)return;
  previousZone=key;
  const row=sectorReports(ctx).find(r=>r.id===id);
  if(!row)return;
  const status=h('div',{},yard?(yard.inside?'RESTRICTED':'RESTRICTED NEARBY'):state.toUpperCase());
  status.style.cssText='letter-spacing:.1em;font-size:.71rem;color:'+(yard?'#ffa28a':row.color);
  zone.replaceChildren(yard?yard.label:row.label,status);
  if(street){
   const plate=h('div',{},street);
   plate.style.cssText='font:600 .75rem system-ui;color:#fbdfb2;line-height:1.45';
   zone.append(plate)
  }
  zone.hidden=false
 }
 let acc=1,open=false,span=55;
 const pointer=index?mapPointer(ctx,bm,big,index,()=>{acc=1}):null;
 function toggle(v=!open){
  if(v&&!pick())return;
  if(!v){index?.reset();pointer?.disable()}
  else if(!open&&!ctx.city?.pin&&choosingDescent(ctx))index?.focusPlayer();
  if(v!==open){
   ctx.input?.mapMode?.(v,ctx.state==='playing');
   ctx.audio?.play?.('ui_page')
  }
  open=v;cls(bm,'on',open);acc=1
 }
 const close=bm.querySelector('header .close');
 const gestures=index?h('small',{class:'map-gestures'}):null;
 if(gestures)close.before(gestures);
 close.onclick=()=>toggle(false);
 ctx.bus?.on('state',({state})=>{if(state!=='playing'&&open)toggle(false)});
 const approach=survey?approachPath(ctx):null;
 let lastPath=null,marked=null;
 function travelLine(g,x,z,k,u,hint){
  const path=hint||(ctx.city?.pin&&ctx.city.footpath);
  if(!path?.length)return;
  if(path!==lastPath){
   lastPath=path;marked=new Path2D();
   for(const v of path)marked.lineTo(v.x,v.z)
  }
  g.save();g.scale(k,k);g.translate(-x,-z);
  g.lineCap=g.lineJoin='round';g.strokeStyle='#112021';g.lineWidth=u*.32/k;g.stroke(marked);
  g.strokeStyle=hint?'#f9e2a3':survey?'#ffd271':'#f6e8bc';
  g.setLineDash(hint?[.01,u*.46/k]:[u*.35/k,u*.36/k]);g.lineWidth=u*.17/k;g.stroke(marked);
  g.restore()
 }
 function pick(){const s=sheets.find(q=>(!q.when||q.when(ctx.player.pos))&&(!q.known||q.known()))||null;if(s===sheet)return s;sheet=s;bm.classList.toggle('below',!!s?.lower);mm.style.display=s?'':'none';if(!s){if(open){toggle(false)}return s}s.base||=bake(s);name.textContent=s.title[0];nameKa.textContent=s.title[1];for(const k of['bath','holy','step'])keys[k].style.display=(s.keys||[]).includes(k)?'':'none';span=s.span||55;return s}
 const arrow=(g,s)=>{g.beginPath();g.moveTo(0,-s);g.lineTo(s*.72,s*.8);g.lineTo(0,s*.42);g.lineTo(-s*.72,s*.8);g.closePath();g.fillStyle=C.paper;g.strokeStyle=C.ink;g.lineWidth=s*.24;g.stroke();g.fill()};
 // rot: map rotation; k: screen px per metre; cx,cz: world centre
 const goals=[],goalPoints=[];
 function dots(g,k,u,rot,cx,cz,edge,isMini=false,reserved=null){const co=Math.cos(rot),si=Math.sin(rot),place=(p,cl)=>{const x=(p.x-cx)*k,y=(p.z-cz)*k;let a=x*co-y*si,b=x*si+y*co;const l=Math.hypot(a,b);if(l>edge){if(!cl)return null;a*=edge/l;b*=edge/l}if(reserved&&Math.abs(a)<big.w/2+u&&Math.abs(b)<big.h/2+u)reserved.push([a,b]);return[a,b]};
  const destination=sheet.target?sheet.target():sheet.lower?ctx.city.chapters.shelter.target():ctx.city?.target?.();
  let parcelPinned=false;
  if(ctx.city&&!sheet.lower){
   const large=g===big.g,points=large?index.points:destinations(ctx,false);
   if(isMini&&approach){
    const hint=approach(destination,points);
    if(hint){g.save();g.rotate(rot);travelLine(g,cx,cz,k,u,hint);g.restore()}
   }
   const parcel=ctx.city.seizures&&points.find(p=>p.parcel!=null);
   const occupied=parcel?[place(ctx.player.pos)]:null;
   if(occupied&&destination&&destination.parcel==null)occupied.push(place(destination,true));
   const badge=(pos,metro,car)=>{
    const q=place(pos);if(!q)return;
    if(large&&!metro){
     const point=points.find(p=>p.parked===car.id);
     if(!point)pointer.hit({x:pos.x,z:pos.z,label:car.body.speed>.55?'Vehicle position':car.body.kit?.bike?'Parked bike':'Parked car',custom:true},...q,1.4*u,1.4*u,'Vehicle')
    }
    occupied?.push(q);
    g.save();g.translate(...q);g.scale(u,u);g.lineWidth=.1;g.strokeStyle=C.ink;
    g.beginPath();g.arc(0,0,.54,0,7);g.fillStyle=metro?C.red:'#5fd0cd';g.fill();g.stroke();
    if(metro){
     g.fillStyle=C.paper;g.font='bold 0.75px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('M',0,.05)
    }else if(car?.body.kit?.bike){
     g.beginPath();
     for(const x of [-.25,.25]){g.moveTo(x+.115,.11);g.arc(x,.11,.115,0,7)}
     g.moveTo(-.25,.11);g.lineTo(-.16,-.08);g.lineTo(.12,-.08);g.lineTo(.25,.11);
     g.moveTo(.12,-.08);g.lineTo(.06,-.25);g.lineTo(-.05,-.25);g.stroke()
    }else{
     if(car?.mount){g.fillStyle=C.ink;g.fillRect(.12,-.24,.27,.1)}
     g.fillStyle=C.ink;g.fillRect(-.36,-.06,.72,.25);g.strokeRect(-.22,-.24,.44,.19);
     for(const x of [-.24,.12])g.fillRect(x,.16,.12,.12)
    }
    g.restore()
   };
   // Stops and their parked vehicles sit only metres apart. Use the
   // neighbourhood zoom for individual vehicles at these stops.
   const overview=survey&&large&&!pointer?.detail;
   if(overview&&park&&!index.field){
    const q=place(ctx.world.uptown.mast.at(-151,-40));
    g.save();g.font='bold '+u*.78+'px '+getFont();g.textBaseline='bottom';g.textAlign='center';
    g.strokeStyle='#152a28';g.lineWidth=.24*u;g.fillStyle='#faf0d4';
    g.strokeText('Mtatsminda',q[0],q[1]-.38*u);g.fillText('Mtatsminda',q[0],q[1]-.38*u);
    g.restore()
   }
   for(const car of ctx.vehicles?.cars||[]){
    if(large&&index.filtered)continue;
    if(car===ctx.vehicles.mine||car.wreck||car.burning||car.crew?.driver?.ride||car.crew?.gunner?.ride)continue;
    if(overview&&index.points.some(t=>t.kind==='Route'&&Math.hypot(t.x-car.body.pos.x,t.z-car.body.pos.z)*k<1.5*u))continue;
    badge(car.body.pos,false,car)
   }
   if(!large||!index.filtered&&(!survey||pointer.detail))for(const stop of ctx.metro?.stops||[])badge(stop.pos,true);
   if(!survey)for(const gate of gates){
    const q=place(gate);if(!q)continue;
    g.save();g.translate(...q);g.scale(u,u);
    g.fillStyle='#c84738';g.strokeStyle='#391e19';g.lineWidth=.1;
    g.beginPath();g.arc(0,0,.5,0,7);g.fill();g.stroke();
    g.fillStyle='#fff1db';g.fillRect(-.35,-.08,.7,.16);g.restore()
   }

   const labels=survey&&large&&!index.field?[]:null;
   for(const p of points){
    if(p===parcel)continue;
    const selected=large&&index.selected===p;
    const q=place(p);if(!q)continue;
    if(overview&&!index.filtered&&p.kind!=='Route'&&p.kind!=='Convoy'&&!index.field&&!selected)continue;
    occupied?.push(q);
    if(large)pointer.hit(p,...q);
    if(survey&&large&&!index.field&&(selected||(p.kind==='Route'||p.kind==='Convoy')&&overview)){
     if(Math.abs(q[0])>big.w/2||Math.abs(q[1])>big.h/2)continue;
     const label=p.label;
     g.save();g.font='bold '+u*.78+'px '+getFont();g.textBaseline='middle';
     const ww=Math.min(g.measureText(label).width+u,big.w-u);
     const side=q[0]+ww+u*1.5>big.w/2&&q[0]>0?-1:1;
     const dx=(big.w-ww-u)*.5,dy=big.h*.5-u;
     // A courtyard can sit just above a station at city scale. Try the
     // other side of the marker before obscuring an existing caption.
     const x=Math.max(-dx,Math.min(dx,q[0]+side*(u+ww/2)));
     const offsets=selected?[1.35,-1.35]:[-.8,1.35];
     const clear=y=>Math.abs(y)<=dy&&labels.every(r=>Math.abs(y-r.y)>1.4*u||Math.abs(x-r.x)>(ww+r.ww)/2+.2*u);
     const y=offsets.map(d=>q[1]+d*u).find(clear);
     if(y!=null||selected){
      const top=y??Math.max(-dy,Math.min(dy,q[1]-.8*u));
      pointer.hit(p,x,top,ww,u*1.24);
      labels.push({x,y:top,ww});reserved?.push([x,top,ww/2,u*.7]);
      g.translate(x,top);
      g.fillStyle='#122c30e8';g.fillRect(-ww/2,-u*.62,ww,1.24*u);
      g.textAlign='center';g.fillStyle=selected?'#ffcf76':'#eee9d2';
      g.fillText(label,0,0,ww-u)
     }
     g.restore()
    }
    g.save();g.translate(...q);g.scale(u,u);
    if(selected){g.strokeStyle='#fff';g.lineWidth=.14;g.beginPath();g.arc(0,0,.97,0,7);g.stroke()}
    if(p.kind!=='Metro'||overview||large&&index.filtered){
     g.fillStyle=p.color;g.strokeStyle=C.ink;g.lineWidth=.11;
     g.beginPath();g.arc(0,0,.58,0,7);g.fill();g.stroke();
     g.fillStyle=C.ink;g.font='bold .82px sans-serif';g.textBaseline='middle';g.textAlign='center';
     g.fillText(p.mark,0,.03)
    }
    g.restore()
   }
   if(parcel){
    const selected=large&&index.selected===parcel;
    parcelPinned=destination?.parcel===parcel.parcel;
    if(selected||parcelPinned||ctx.player.mode==='walk'||large&&pointer.detail){
     const q=place(parcel,parcelPinned);
     if(q){const at=satchel(g,q,u,edge,occupied,selected||parcelPinned,parcel.color);if(large)pointer.hit(parcel,...at)}
    }
   }
  }
  for(const e of ctx.ai?.enemies||[]){if(!e.alive||!e.tagged||(sheet.sees?!sheet.sees(e):survey&&!!sheet.lower!==!!e.shelterGuard))continue;const q=place(e.pos);if(!q)continue;g.save();g.translate(q[0],q[1]);g.rotate(rot-(e.yaw||0));g.beginPath();g.moveTo(0,0);g.arc(0,0,u*.95,-Math.PI/2-.5,-Math.PI/2+.5);g.closePath();g.fillStyle='rgba(244,234,216,.38)';g.fill();g.beginPath();g.arc(0,0,u*.27,0,7);g.fillStyle=C.red;g.strokeStyle=C.paper;g.lineWidth=u*.09;g.fill();g.stroke();g.restore()}
  if(parcelPinned)return;
  sheet.marks?.(g,u,place);
  activeGoals(goals,destination?[{pos:destination,state:'active'}]:ctx.story?.objectives);
  goalPoints.length=0;
  for(const o of goals){
   const q=place(o.pos,true);
   if(isMini&&o.optional)splitMini(q,goalPoints,u,edge);
   if(!isMini&&pointer&&!sheet.lower){
    const item=index.points.find(p=>Math.hypot(p.x-o.pos.x,p.z-o.pos.z)<1);
    if(item)pointer.hit(item,...q);
    else pointer.hit({label:destination?.label||o.text||'Current objective'},...q,u*1.5,u*1.5,'Objective')
   }
   goalPoints.push(q);
  }
  // Paint gold last. The full chart retains exact coordinates for navigation.
  for(let i=goals.length-1;i>=0;i--){const o=goals[i],q=goalPoints[i];g.save();g.translate(q[0],q[1]);const s=u*(o.optional?.38:.55);g.scale(s,s);g.fillStyle=o.optional?C.ice:C.saffron;g.strokeStyle=C.ink;g.lineWidth=.32;g.stroke(star);g.fill(star);g.restore()}}
 function drawMini(u){const{g,s,w}=mini,P=ctx.player,k=w/2/span,yaw=P.yaw;g.setTransform(s,0,0,s,w/2*s,w/2*s);g.clearRect(-w,-w,w*2,w*2);g.save();g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,r=w/2*1.0823;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.clip();g.fillStyle='#2a211c';g.fillRect(-w,-w,w*2,w*2);
  g.rotate(yaw);background(g,sheet,P.pos.x,P.pos.z,k,span*1.1);if(survey&&!sheet.lower){perimeters(g,ctx,P.pos.x,P.pos.z,k,span*1.2);travelLine(g,P.pos.x,P.pos.z,k,u)}g.rotate(-yaw);dots(g,k,u,yaw,P.pos.x,P.pos.z,w/2-u*.75,true);
  g.restore();arrow(g,u*.5);const nx=Math.sin(yaw)*(w/2-u*.62),ny=-Math.cos(yaw)*(w/2-u*.62);g.beginPath();g.arc(nx,ny,u*.52,0,7);g.fillStyle=C.ink;g.fill();g.fillStyle=C.paper;g.font=`700 ${u*.72}px ${getFont()}`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+u*.04)}
 let font='';const getFont=()=>font||(font=getComputedStyle(root).fontFamily);
 const tint=MAP.city?territoryPaint(survey,park?.area):null;
 function drawBig(u){
  const {g,s,w,h:hh}=big,P=ctx.player;
  const streets=index&&!sheet.lower;
  if(!streets)pointer?.disable();
  if(streets){
   index.draw();
   name.textContent=index.atlas?'Geographic reference':index.report.active?'District control':index.field?'Operations':sheet.title[0];
   if(index.atlas){
    pointer.disable();
    g.setTransform(s,0,0,s,0,0);g.fillStyle='#222c2a';g.fillRect(0,0,w,hh);
    bm.dataset.painted=String(drawAtlas(g,w,hh,index.region));
    return
   }
  }
  const control=streets&&index.report.active;
  const center=control||sheet.lower?null:index?.focus===1?index.selected:index?.focus===2?P.pos:null;
  if(gestures){
   const hint=control?'Drag to pan · Click a district':'Drag to pan · Click a street to pin';
   if(gestures.textContent!==hint)gestures.textContent=hint
  }
  const frame=streets?pointer.start(sheet,center,u):null;
  const VIEW=frame?.view||sheet.view,detail=!!frame?.detail;
  const k=frame?.k??(MAP.city?Math.min:Math.max)(w/VIEW.w,hh/VIEW.h);
  g.setTransform(s,0,0,s,w/2*s,hh/2*s);g.fillStyle='#2a211c';g.fillRect(-w,-hh,w*2,hh*2);background(g,sheet,VIEW.x,VIEW.z,k,Math.max(w,hh)/(2*k));
  if(streets&&tint)tint(g,index.report,VIEW,k,u,detail);
  if(control){
   controlLayer(g,index.report,w,hh,k,VIEW,u,getFont(),(r,x,y,a,b)=>pointer.hit(r,x,y,a,b,'District'));
  }else{
  if(streets&&detail&&survey)perimeters(g,ctx,VIEW.x,VIEW.z,k,Math.max(w,hh)/k);
  if(streets)travelLine(g,VIEW.x,VIEW.z,k,u);
  const reserved=!sheet.lower&&!index?.field&&choosingDescent(ctx)&&(!MAP.city||detail)?
   [[(P.pos.x-VIEW.x)*k,(P.pos.z-VIEW.z)*k],[-w/2+u,-hh/2+2*u,2*u,u],[-w/2,hh/2,25*k+2*u,3*u]]:null;
  g.font=`600 ${u*(MAP.city?.79:.86)}px ${getFont()}`;g.textAlign='center';g.lineJoin='round';for(const[t,x,z]of sheet.labels||[]){const X=(x-VIEW.x)*k,Y=(z-VIEW.z)*k;reserved?.push([X,Y-u*.3,g.measureText(t).width/2+.2*u,.65*u]);g.strokeStyle='rgba(15,10,8,.85)';g.lineWidth=u*.26;g.strokeText(t,X,Y);g.fillStyle=C.paper;g.fillText(t,X,Y)}
  dots(g,k,u*1.15,0,VIEW.x,VIEW.z,1e4,false,reserved);
  if(reserved)drawDescents(g,VIEW,k,u,w,hh,reserved);
  if(streets&&index.field)fieldLabels(g,index.points,index.selected,VIEW,k,u,w,hh,getFont(),pointer.hit);
  }
  g.save();g.translate((P.pos.x-VIEW.x)*k,(P.pos.z-VIEW.z)*k);g.rotate(-P.yaw);arrow(g,u*.75);g.restore();
  if(index){
   g.save();g.translate(-w/2+u,hh/2-u);g.fillStyle='#171f20df';
   const d=frame?.scale??sheet.scale??10;
   g.fillRect(-.6*u,-1.7*u,d*k+1.2*u,2.3*u);
   g.font='bold '+u*.8+'px sans-serif';g.fillStyle=C.paper;g.fillText(d+' m',d*k/2,-.6*u);g.fillRect(0,-.2*u,d*k,.16*u);
   g.translate(0,-hh+2.25*u);g.textAlign='left';g.fillText('↑  N',0,0);g.restore()
  }
 }
 let u=16;return{el:mm,get open(){return open},toggle,fit(r){u=r;mini.fit(Math.round(10.4*u),Math.round(10.4*u));const hh=Math.min(innerHeight-(MAP.city?13:15.2)*u,48*u); // leaves room for subtitles underneath
  const W=Math.round(Math.min(hh*(MAP.city&&ctx.world.uptown?1.13:1.32),innerWidth*.6)),Y=Math.round(hh),pad=Math.round(u),bar=Math.round(2.9*u);big.fit(W,Y);bm.style.width=(W+pad*2)+'px';bm.style.setProperty('--pad',pad+'px');bm.style.setProperty('--bar',bar+'px');bm.style.left=Math.round((innerWidth-W)/2)-pad+'px';bm.style.top=Math.max(Math.round(1.6*u),Math.round((innerHeight-Y)/2)-bar-Math.round((MAP.city?4:3)*u))+'px';font='';acc=1},
  update(dt){if(!open)showZone(dt);acc+=dt;if(acc<(open?.05:.032))return;acc=0;if(!pick())return;if(open)drawBig(u);else drawMini(u)}}}
