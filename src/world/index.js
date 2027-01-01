// WORLD: one map of Old Tbilisi (maps/index.js picks it), built from real footprints, terrain and roads.
import {StaticMapLayer} from './static-scene.js';
import {DetailStream} from './detail-stream.js';
import * as THREE from 'three';
import {buildGeo} from './geo.js';import {buildTextures} from './textures.js';import {makeMaterials} from './material.js';
import {waterMaterial} from './water.js';import {Lod} from './lod.js';import {Batch,Colliders} from './batch.js';import {terrain,streamAndBridges,steps} from './terrain.js';import {house} from './buildings.js';
import {level} from './level.js';import {panes} from './glass.js';import {breakables} from './breakables.js';import {MAP} from './maps/index.js';import {edgeHouses} from './maps/old-town-road.js';
import {far,riverPoly} from './far.js';import {nature} from './nature.js';import {dressing} from './props.js';import {climbs,cable} from './climbs.js';import {interactive} from './interact.js';import {createPower} from './power.js';import {missions} from '../missions/index.js';import {Scans} from './scans.js';import {leafTime} from '../core/props.js';
const box=([x0,x1,z0,z1],x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
// The survey is a lower-city grid plus disconnected shelter and hill areas.
// The player also needs the upper balcony. Guards only need the hillside,
// which Nav samples downwards from 50 m above the navigation box.
export function worldExtent(map,uptown,survey){
 const [x0,x1,z0,z1]=map.bounds;
 const mast=survey&&uptown.mast;
 const navBounds=new THREE.Box3(
  new THREE.Vector3(survey?uptown.limits[0]:x0,map.ys[0],survey?uptown.limits[1]:uptown?-575:z0),
  new THREE.Vector3(x1,mast?300:uptown?200:map.ys[1],z1));
 if(!survey)return {bounds:navBounds,navBounds,navWhere:uptown?((x,z)=>z>=-180||x>=-480&&x<=-135):undefined};
 // Military sites may cross the ribbon's recovery limits. Round outwards so
 // existing metre-grid cell centres stay put in both loaded and baked nav.
 const access=uptown.prisonAccess,bases=uptown.baseAccess;
 for(const siteAccess of [access,bases])if(siteAccess){
  const [west,north,east,south]=siteAccess.bounds;
  navBounds.min.x=Math.min(navBounds.min.x,Math.floor(west)-1);
  navBounds.min.z=Math.min(navBounds.min.z,Math.floor(north)-1);
  navBounds.max.x=Math.max(navBounds.max.x,Math.ceil(east)+1);
  navBounds.max.z=Math.max(navBounds.max.z,Math.ceil(south)+1)
 }
 const bounds=navBounds.clone();
 bounds.min.x=Math.min(mast?-2520:-2120,bounds.min.x);
 bounds.max.y=mast?420:380;
 const areas=uptown.shelter?.areas;
 const centre=mast?.at(0,0);
 function navWhere(x,z){
  if(access?.inside(x,z)||bases?.inside(x,z))return true;
  if(z>=-180)return x>=x0&&x<x1&&z<z1;
  if(mast&&x<=centre.x+80){
   // Do not sweep the entire, mostly empty strip west of the road grid.
   // Keep both yards and the 28 m passage around the ridge footpath.
   if(mast.inside(x,z)){
    const a=x-centre.x,b=z-centre.z;
    return a< -225||a> -60||b>=2&&b<=30
   }
   if(x<centre.x)return false
  }
  return uptown.navWhere(x,z)||uptown.inFort?.(x,z)||uptown.shelter?.inside(x,z)||
   z>-290&&x>-530&&x< -325&&uptown.kitchen?.inside(x,z)
 }
 // Ground patrols must actually connect to the street. The elevated
 // sentry platforms need explicit disconnected AI components.
 const posts=uptown.prisons?.flatMap(s=>[s.at(26,25,5),s.at(-26,-25,5)])||[];
 for(const s of uptown.bases||[])posts.push(s.at(47,48,6),s.at(-48,-46,6));
 // Upper lift stops share the nav grid but have no walkable street link.
 if(uptown.iveria)for(const h of [64,72])posts.push(uptown.iveria.at(0,-6,h));
 const hill=mast?[mast.at(3,12),mast.at(-285,21)]:[];
 return {bounds,navBounds,navWhere,navSkip:['water','ceiling'],
  navAreas:hill.length||posts.length?[...(areas||[]),...hill,...posts]:areas}
}
// Keep the old perimeter solid on both sides of each new access ramp.
export function surveyBoundary(C,[x0,x1,z0,z1],access,bases){
 const lo=x0+1,hi=x1-1,z=z1-1;
 const splits=access?access.cutSouth(lo,hi,z):[[lo,hi]];
 const edges=bases?splits.flatMap(([a,b])=>bases.cutSouth(a,b,z)):splits;
 for(const [a,b] of edges){
  const line=[[a,z],[b,z]];
  if(a===lo)line.unshift([lo,z0]);
  if(b===hi)line.push([hi,z0]);
  C.walls('stone',line,-30,140,false)
 }
}
// The old survey footprints touch all the way across the hillside. Recess
// the east face of house 525 to leave a public alley to the army road.
// Do this before the heightfield mask so the alley has a walkable floor.
export function openArmyAlley(geo){
 const home=geo.buildings[525];
 if(home?.poly[4]?.[0]===101.6&&home.poly[5]?.[0]===104.8){
  home.poly.splice(4,2,[98.8,134.75],[102,124.74])
 }
}
export async function create(ctx){if(MAP.create)return(await MAP.create()).create(ctx); /* a map that is not part of the city builds itself */ const{scene,renderer}=ctx,say=t=>ctx.loadProgress?.(t),pause=()=>new Promise(r=>setTimeout(r));
 const parts=await MAP.parts(),geo=await(await fetch(new URL(MAP.geo||'./geo-data.json',import.meta.url))).json();
 const survey=MAP.city&&new URLSearchParams(location.search).get('survey')==='1';
 if(survey)openArmyAlley(geo);
 const G=buildGeo(geo),CUSTOM=parts.custom||new Set();G.geo=geo;if(MAP.deep!==undefined)G.deep=MAP.deep;await pause();
 const tex=await buildTextures(renderer,()=>say('Painting tile and plaster…')),mats=makeMaterials(tex,ctx,G);mats.water=o=>waterMaterial(mats.shared,o);
 const B=new Batch({chunk:66}),C=new Colliders();
 G.spots={};G.hides=[];G.climbs=[];G.ziplines=[];G.decks=[];G.channelGaps=[];G.coverPts=[];G.navLinks=[];G.panes=[];G.breakables=[];const scan=G.scan=new Scans(ctx);
 G.ground=(x,z)=>{for(const d of G.decks)if(d.in(x,z))return typeof d.y==='function'?d.y(x,z):d.y;return G.heightAt(x,z)};
 G.MAP=MAP;parts.prepare?.(G,ctx);                                               // spots, decks and ground edits the rest relies on
 const colliders=terrain(G,mats,scene,B,C,riverPoly(geo));await pause();say('Raising the old town…');
 streamAndBridges(G,mats,scene,B,C);steps(G,B);
 const play=b=>box(MAP.play,...b.c)&&!(MAP.plain&&b.id>=0)||CUSTOM.has(b.id);G.play=play;
 let k=0;for(const b of G.blds)if(play(b)&&!CUSTOM.has(b.id)){house(G,B,C,b,G.houseOpts?.[b.id]);if(++k%25===0)await pause()}
 // buildings centred beyond the edge that reach into the play area still need walls and a lid
 for(const b of edgeHouses(G.blds,MAP,play,new URLSearchParams(location.search).get('survey')==='1')){const ys=b.poly.map(p=>G.heightAt(...p)),y1=Math.max(...ys)+3.2*(b.floors||2);C.walls('plaster',b.poly,Math.min(...ys)-2,y1);C.poly('plaster',b.poly,y1)}
 for(const f of parts.build||[]){f(G,B,C,mats,scene);await pause()}
 far(G,mats,scene);await pause();dressing(G,B,C);nature(G,B,C,mats,scene);await pause();
 let uptown;
 if(MAP.city){
  if(survey){
   const {buildSurvey}=await import('../city/survey.js');
   uptown=await buildSurvey(G,B,C,mats,scene)
  }else{
   const {buildUptown}=await import('../city/uptown.js');
   uptown=buildUptown(G,B,C,mats,scene)
  }
  colliders.push(...uptown.colliders);
  await pause()
 }
 // invisible edge keeps the player on the map without a visible wall
 const[x0,x1,z0,z1]=MAP.bounds,extent=worldExtent(MAP,uptown,survey),b=extent.navBounds;
 if(survey){
  // Survey ribbon owns the northern perimeter, leaving the Betlemi opening.
  surveyBoundary(C,MAP.bounds,uptown.prisonAccess,uptown.baseAccess)
 }else C.walls('stone',[[b.min.x+1,b.min.z+1],[b.max.x-1,b.min.z+1],[b.max.x-1,b.max.z-1],[b.min.x+1,b.max.z-1]],-30,140);
 climbs(G,B);const L=level(G),layouts=new Map(missions.filter(m=>m.map===MAP.id||MAP.city&&m.id==='stairs').map(m=>[m.id,L.layout(m)])),markers={...L.fixed};cable(G,B,C,markers.ziplines);const inter=interactive(ctx,G,B,C,L.fixed,layouts),power=createPower(ctx,G,B,C);if(power){
  if(MAP.city)Object.assign(layouts.get('stairs'),power.markers);
  else Object.assign(markers,power.markers)
 }
 // Markers change in place, so nobody holds an old set. False: that mission is not on this map. The caller resets everything afterwards.
 let now=null;const setMission=id=>{const q=layouts.get(id);if(!q)return false;if(id!==now){now=id;if(MAP.city)delete markers.generator;Object.assign(markers,q);inter.select(id)}return true};setMission(ctx.mission?.id)||setMission(layouts.keys().next().value);
 for(const m of missions)if(layouts.has(m.id))for(const q of m.breakables||[])G.breakables.push({...q,mission:m.id,pos:[q.at[0],q.at[2]??G.ground(q.at[0],q.at[1]),q.at[1]]});const brk=breakables(ctx,G,C,G.breakables);
 G.stats={tris:B.tris()};const lod=new Lod(ctx,mats);
 const stream=(MAP.city||MAP.id==='rustaveli')&&!new URLSearchParams(location.search).has('resident')?new DetailStream(scene):null;
 const resident=survey?new StaticMapLayer(scene):scene;
 lod.add(B.build(resident,mats,{stream}));uptown?.addShopSigns?.(stream,lod);inter.finish(mats);power?.finish(mats);brk.finish(scene,mats);say('Placing scanned objects…');await scan.finish(resident);colliders.push(...C.build());
 // default light: the cine system restyles or replaces these
 const sun=new THREE.DirectionalLight(0xffd2a0,3.2);sun.position.set(170,72,105);sun.target.position.set(-20,0,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:120,bottom:-120,near:10,far:480});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;scene.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight(0xbcd0e8,0x8a6a4a,1.5);scene.add(hemi);if(!scene.background)scene.background=new THREE.Color(0xe6c39a);if(!scene.fog)scene.fog=new THREE.Fog(0xe0bd98,120,620);
 const glass=panes(ctx,G.panes,scene,mats);ctx.physics.onGlass=(id,p,k,d)=>glass.smash(id,p)||brk.hit(id,p,k,d);ctx.physics.onThrough=brk.through;
 const surface=fn=>uptown?((x,z)=>uptown.ground(x,z)??fn(x,z)):fn;
 if(survey)inter.dressForts?.(uptown.forts);
 const world={stream,uptown,colliders,...extent,heightAt:surface(G.heightAt),groundAt:surface(G.ground),
  edgeText:uptown?'Beyond the city perimeter. Turn back.':undefined,sun,hemi,markers,steam:(G.domes||[]).map(d=>new THREE.Vector3(d[0],d[3]+d[2]*1.05+1.3,d[1])),surfaces:{},geo:G,scans:scan,materials:mats,...inter.api,power:power?.api||null,lightAt:MAP.city?(p=>now==='stairs'&&p.x<-215&&p.z>=-180?power.api.lightAt(p):-1):power?.api.lightAt,
  get map(){return MAP.city&&now==='stairs'?'sololaki':MAP.id},MAP,setMission,layoutOf:id=>id===now?markers:layouts.get(id)||null,navLinks:G.navLinks,glass,breakables:brk,beforeNav(){
   brk.prep();
   // As with all working doors, bake a route through the open gate.
   for(const site of uptown?.prisons||[])uptown.prepGates(ctx.physics,site)
   uptown?.subsurface?.prepNav(ctx.physics);
   uptown?.prepShowroom?.(ctx.physics);
   for(const site of uptown?.bases||[])uptown.prepBase(ctx.physics,site)
  },
  // for checkpoints
  snapshot:()=>({dark:!!power&&!power.api.on,panes:glass.mark(),broken:brk.snapshot()}),restore(s){if(s?.dark)power?.api.cut(true);glass.restore(s?.panes);brk.restore(s?.broken)},
  reset(){inter.reset();glass.reset();brk.reset();power?.reset()},update(dt,raw){mats.shared.uTime.value+=raw||0;
   uptown?.update(dt);leafTime.value=mats.shared.uTime.value;lod.update();stream?.update(ctx.camera,ctx.settings.quality,ctx.vehicles?.mine?.body.vel);scan.update();
   inter.update(dt,raw);power?.update(dt,raw);brk.update(dt)}};
 return parts.wrap?.(world,{ctx,G,mats,scene,layouts})||world}
