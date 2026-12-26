// WORLD: Abanotubani, Tbilisi, built from real footprints, terrain and roads.
import * as THREE from 'three';
import {buildGeo} from './geo.js';import {buildTextures} from './textures.js';import {makeMaterials} from './material.js';
import {waterMaterial} from './water.js';import {Lod} from './lod.js';import {Batch,Colliders} from './batch.js';import {terrain,streamAndBridges,steps} from './terrain.js';import {house} from './buildings.js';
import {level} from './level.js';import {panes} from './glass.js';import {prepare,landmarks,CUSTOM} from './landmarks.js';import {narikala} from './narikala.js';
import {far,riverPoly} from './far.js';import {nature} from './nature.js';import {dressing} from './props.js';import {climbs,cable} from './climbs.js';import {interactive} from './interact.js';import {missions} from '../missions/index.js';import {Scans} from './scans.js';import {leafTime} from '../core/props.js';
const MAP='abanotubani'; // the one map there is; a mission names its map
export async function create(ctx){const{scene,renderer}=ctx,say=t=>ctx.loadProgress?.(t),pause=()=>new Promise(r=>setTimeout(r));
 const geo=await(await fetch(new URL('./geo-data.json',import.meta.url))).json();const G=buildGeo(geo);G.geo=geo;await pause();
 const tex=await buildTextures(renderer,()=>say('Painting tile and plaster…')),mats=makeMaterials(tex,ctx,G);mats.water=o=>waterMaterial(mats.shared,o);
 const B=new Batch({chunk:66}),C=new Colliders();
 G.spots={};G.hides=[];G.climbs=[];G.ziplines=[];G.decks=[];G.channelGaps=[];G.coverPts=[];G.navLinks=[];G.panes=[];const scan=G.scan=new Scans(ctx);
 G.ground=(x,z)=>{for(const d of G.decks)if(d.in(x,z))return typeof d.y==='function'?d.y(x,z):d.y;return G.heightAt(x,z)};
 prepare(G);                                                       // spots, decks and ground edits the rest relies on
 const colliders=terrain(G,mats,scene,B,C,riverPoly(geo));await pause();say('Raising the old town…');
 streamAndBridges(G,mats,scene,B,C);steps(G,B);
 const play=b=>b.c[0]>-196&&b.c[0]<126&&b.c[1]>-97&&b.c[1]<171;G.play=play;
 let k=0;for(const b of G.blds)if(play(b)&&!CUSTOM.has(b.id)){house(G,B,C,b,G.houseOpts?.[b.id]);if(++k%25===0)await pause()}
 // buildings centred beyond the edge that reach into the play area still need walls and a lid
 for(const b of G.blds)if(!play(b)&&b.poly.some((p,i)=>{const q=b.poly[(i+1)%b.poly.length];return[0,.25,.5,.75].some(t=>{const x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;return x>-192&&x<122&&z>-94&&z<167})})){const ys=b.poly.map(p=>G.heightAt(...p)),y1=Math.max(...ys)+3.2*(b.floors||2);C.walls('plaster',b.poly,Math.min(...ys)-2,y1);C.poly('plaster',b.poly,y1)}
 landmarks(G,B,C);await pause();narikala(G,B,C);await pause();
 far(G,mats,scene);await pause();dressing(G,B,C);nature(G,B,C,mats,scene);await pause();
 // invisible edge keeps the player on the map without a visible wall
 const b=new THREE.Box3(new THREE.Vector3(-190,-20,-92),new THREE.Vector3(120,75,165));C.walls('stone',[[b.min.x+1,b.min.z+1],[b.max.x-1,b.min.z+1],[b.max.x-1,b.max.z-1],[b.min.x+1,b.max.z-1]],-30,140);
 climbs(G,B);const L=level(G),layouts=new Map(missions.filter(m=>m.map===MAP).map(m=>[m.id,L.layout(m)])),markers={...L.fixed};cable(G,B,C,markers.ziplines);const inter=interactive(ctx,G,B,C,L.fixed,layouts);
 // Markers change in place, so nobody holds an old set. False: that mission is not on this map. The caller resets everything afterwards.
 let now=null;const setMission=id=>{const q=layouts.get(id);if(!q)return false;if(id!==now){now=id;Object.assign(markers,q);inter.select(id)}return true};setMission(ctx.mission?.id)||setMission(layouts.keys().next().value);
 G.stats={tris:B.tris()};const lod=new Lod(ctx,mats);lod.add(B.build(scene,mats));inter.finish(mats);say('Placing scanned objects…');await scan.finish(scene);colliders.push(...C.build());
 // default light: the cine system restyles or replaces these
 const sun=new THREE.DirectionalLight(0xffd2a0,3.2);sun.position.set(170,72,105);sun.target.position.set(-20,0,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:120,bottom:-120,near:10,far:480});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;scene.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight(0xbcd0e8,0x8a6a4a,1.5);scene.add(hemi);if(!scene.background)scene.background=new THREE.Color(0xe6c39a);if(!scene.fog)scene.fog=new THREE.Fog(0xe0bd98,120,620);
 const glass=panes(ctx,G.panes,scene,mats);ctx.physics.onGlass=(id,p)=>glass.smash(id,p);
 return{colliders,bounds:b,heightAt:G.heightAt,groundAt:G.ground,sun,hemi,markers,steam:(G.domes||[]).map(d=>new THREE.Vector3(d[0],d[3]+d[2]*1.05+1.3,d[1])),surfaces:{},geo:G,scans:scan,materials:mats,...inter.api,map:MAP,setMission,layoutOf:id=>id===now?markers:layouts.get(id)||null,
  navLinks:G.navLinks,glass,reset(){inter.reset();glass.reset()},update(dt,raw){mats.shared.uTime.value+=raw||0;
   leafTime.value=mats.shared.uTime.value;lod.update();scan.update();
   inter.update(dt,raw)}}}
