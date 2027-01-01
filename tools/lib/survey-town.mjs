// The full-scale old town and Sololaki on the CPU, for site surveys: the game's own terrain, houses, landmarks, street colliders,
// posts and (read only) baked navigation. No window, no textures. Import it before anything else that reads `location`.
import {readFileSync} from 'node:fs';
import {MeshBasicMaterial,Scene,Vector3} from 'three';
globalThis.location={search:'?mission=stairs&city=1&survey=1&cityMast=0'};
const {worldExtent,openArmyAlley}=await import('../../src/world/index.js');
const {MAP}=await import('../../src/world/maps/index.js');
const {buildGeo}=await import('../../src/world/geo.js');
const {Batch,Colliders}=await import('../../src/world/batch.js');
const {terrain}=await import('../../src/world/terrain.js');
const {house}=await import('../../src/world/buildings.js');
const {edgeHouses}=await import('../../src/world/maps/old-town-road.js');
const {Physics}=await import('../../src/core/physics.js');
const {Nav}=await import('../../src/core/nav.js');
const {restoreNav}=await import('../../src/core/nav-bake.js');
const {surveyGrid}=await import('./survey-grid.mjs');
const {buildSurvey}=await import('../../src/city/survey.js');
const root=new URL('../../',import.meta.url),read=n=>readFileSync(new URL(n,root));

export async function town(){
 const geo=JSON.parse(read('src/world/geo-data.json'));openArmyAlley(geo);
 const G=buildGeo(geo),B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),mats={terrain:m,opaque:m,cutout:m,farWall:m},puts=[];
 Object.assign(G,{geo,ground:G.heightAt,decks:[],spots:{},hides:[],climbs:[],ziplines:[],channelGaps:[],coverPts:[],navLinks:[],panes:[],breakables:[],MAP,
  scan:{put:(...a)=>puts.push(a)}});
 const parts=await MAP.parts();parts.prepare(G);
 const ground=terrain(G,mats,scene,B,C,geo.water.find(w=>w.area&&w.cls==='river').pts);
 const [x0,x1,z0,z1]=MAP.play,custom=parts.custom,play=b=>b.c[0]>=x0&&b.c[0]<=x1&&b.c[1]>=z0&&b.c[1]<=z1||custom.has(b.id);
 G.play=play;
 for(const b of G.blds)if(play(b)&&!custom.has(b.id))house(G,B,C,b,G.houseOpts?.[b.id]);
 for(const b of edgeHouses(G.blds,MAP,play,true)){
  const ys=b.poly.map(p=>G.heightAt(...p)),y1=Math.max(...ys)+3.2*(b.floors||2);C.walls('plaster',b.poly,Math.min(...ys)-2,y1);C.poly('plaster',b.poly,y1)
 }
 for(const f of parts.build)f(G,B,C,mats,scene);                               // the churches, the bell tower, the mosque, the baths
 const fetch=globalThis.fetch;let u;
 try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey(G,B,C,mats,scene)}finally{globalThis.fetch=fetch}
 const ph=new Physics();ph.build([...ground,...u.colliders,...C.build()]);
 for(const s of u.prisons)u.prepGates(ph,s);u.subsurface.prepNav(ph);for(const s of u.bases)u.prepBase(ph,s);
 const look=new Physics(),art=new Scene();B.build(art,mats);const seen=[];art.traverse(o=>{if(o.isMesh)seen.push(o)});look.build(seen);
 const nav=new Nav(ph);surveyGrid(nav,u);
 restoreNav(nav,read('assets/baked/'+JSON.parse(read('assets/baked/nav-index.json')).survey+'.bin').subarray(32));
 const height=(x,z)=>u.ground(x,z)??(x>=-525&&x<=130&&z>=-180?G.heightAt(x,z):undefined);
 return {G,u,ph,look,nav,height,puts,play,extent:worldExtent(MAP,u,true),at:(x,z,y)=>new Vector3(x,y??height(x,z),z)}
}
