import * as T from 'three';
import {RoomBatch,createCull} from '../world/bunkercull.js';
import {bunker,failCircuits} from '../world/bunker.js';
import {bunkerMarks} from '../world/bunker-art.js';
import {wallPlan} from '../world/bunkerplan.js';
import {Scans} from '../world/scans.js';
import {L} from '../world/textures.js';
import {bunkerLight} from '../world/bunkerlight.js';
import {uniforms as GI} from '../cine/gi.js';
import {Colliders} from '../world/batch.js';

// Integer offsets keep the original half-metre navigation samples aligned.
// Shaft clearance is local to the city, whose pavement sits below Vera's hill.
const at=[-1857,-14,-2204];
export const underground=(x,z,h=0)=>new T.Vector3(x+at[0],h+at[1],z+at[2]);
export const inside=(x,z)=>x>=-1950&&x<=-1760&&z>=-2203&&z<=-2090;
export function buildShelter(B,C,u,mats,scene){
 const rb=new RoomBatch(),coll=new Colliders();
 const scans=new Scans(null);
 const data=bunker({scan:scans},rb,coll,{at});
 failCircuits(data);
 // Close the service shaft below the terrain. Vertical walls are shortened,
 // entirely buried shaft grates do not become surface navigation decks.
 const cap=at[1]+5;
 for(const [name,a] of Object.entries(coll.s)){
  const target=C.s[name]??=[];
  for(let i=0;i<a.length;i+=9){
   if(Math.min(a[i+1],a[i+4],a[i+7])>=cap)continue;
   for(let j=0;j<9;j++)target.push(j%3===1?Math.min(cap,a[i+j]):a[i+j])
  }
 }
 const roof=underground(2.2,19.2,4.8);
 C.box('ceiling',roof.x,roof.y,roof.z,2.4,.2,2.4);
 rb.room='S';rb.box(roof.x,roof.y,roof.z,2.4,.2,2.4,L.concrete,0x43413d,{skip:''});
 const root=new T.Group();root.name='Lamp Nine · Vera shelter';root.visible=false;
 scene.add(root);
 // Keep the street's GI bindings intact while the battery and mains light
 // fields own the shader. The long eastern escape tunnel gets a thin strip
 // of its own instead of allocating a second half-city of empty voxels.
 const keys=['cineVol','cineVolMin','cineVolInv','cineVolDim','cineVolOn'];
 let cull,plan,light,street;
 function swap(active){
  if(active){
   street=keys.map(k=>k!=='cineVol'&&GI[k].value?.clone?.()||GI[k].value);
   light?.bind(true);
  }else{
   light?.bind(false);
   keys.forEach((k,i)=>{
    if(k!=='cineVol'&&GI[k].value?.copy)GI[k].value.copy(street[i]);
    else GI[k].value=street[i]
   });
   street=null
  }
 }
 function initialize(g){
  cull=createCull(g,data,new Map());
  for(const m of rb.build(root,mats)){m.castShadow=false;cull.mesh(m)}
  // Keep physical cover visible even on a cold cache while its scans load.
  const proxy=new RoomBatch();
  for(const [handle,id] of data.scans)cull.add(id,v=>{handle.visible=v});
  for(const group of scans.groups.values()){
   for(const {x,y,z,m} of group.items){
    const ry=Math.atan2(m[8],m[10]);
    if(group.id==='barrel_03')proxy.cyl(x,y,z,.31,.9,10,L.metal,0x889077);
    if(group.id==='wooden_military_crate')proxy.box(x,y,z,1.24,.46,.56,L.planks,0x9fb878,{ry})
   }
  }
  const temporary=proxy.build(root,mats);
  if(g.props?.loadAll){
   scans.ctx=g;
   scans.finish(root).then(()=>{
    for(const mesh of temporary){root.remove(mesh);mesh.geometry.dispose()}
   }).catch(e=>console.warn('Vera props',e))
  }
  if(g.renderer?.initTexture&&g.physics){
   const vols=[
    {min:underground(8,2,-2.5),max:underground(96,9,4.5),when:p=>p.x>at[0]+13&&p.z<at[2]+9},
    {min:underground(-90,1,-2.5),max:underground(16,83,4.5)}
   ];
   light=bunkerLight({camera:g.camera,physics:g.physics,renderer:g.renderer,scene:root},data,{vols});
   light.glass(mats,cull);
   light.init()
  }
  if(typeof document!=='undefined'){
   plan=wallPlan(underground(-5.4,20.17,1.02));root.add(plan);
   const marks=bunkerMarks(),decals=new Map();
   for(const d of data.decals){
    const id=d[9];if(!decals.has(id))decals.set(id,[]);
    decals.get(id).push(d)
   }
   for(const [id,list] of decals){
    const mesh=marks.mesh(list);root.add(mesh);cull.add(id,v=>{mesh.visible=v})
   }
  }
 }
 u.shelter={inside,data,root,powered:true,
 lightAt:p=>inside(p.x,p.z)&&p.y<0&&light?light.lightAt(p):-1,
 get plan(){return plan},update(g){
  const p=g.player.pos;
  root.visible=p.y<0&&inside(p.x,p.z);
  if(root.visible!==!!street)swap(root.visible);
  if(!root.visible)return;
  if(!cull)initialize(g);
  light?.power(u.shelter.powered,true);
  light?.update(0);
  cull.update(true);
  if(scans.sets.length)scans.update()
 }};
 return u.shelter
}
