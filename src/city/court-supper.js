// The campaign skips the Baths banquet. Bring back one detail from the
// Stairs script at the green rug. No new receipt, marker or interaction.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';
import {shoti} from './goods-bread.js';

export function supperGeometry(){
 const {add,box,vessel,ring,finish}=goodsBatch(false);
 const ivory=0xffedcd,red=0xbc3a29,brass=0xe3ae4c,wood=0x764024;
 // A removable shelf over the parapet, between the last two posts.
 box(0,0,0,1.27,.06,.49,wood);
 for(const x of [-.47,.47]){
  box(x,-.18,0,.055,.33,.07,wood);
  box(x,-.14,.13,.044,.32,.04,wood,.74)
 }
 box(0,.038,0,1.24,.018,.505,ivory);
 box(0,-.165,.25,1.24,.415,.022,ivory);
 for(const y of [-.27,-.31])box(0,y,.264,1.24,.018,.008,red);
 for(let i=-5;i<=5;i++){
  box(i*.105,-.09,.264,.052,.052,.008,red,0,0,.785);
  box(i*.105,-.388,.25,.01,.047,.01,ivory)
 }
 const jug=0xc26637;
 vessel(-.43,.047,-.06,[[0,0],[.073,0],[.126,.07],[.137,.17],[.087,.26],[.055,.3],[.057,.373],[.074,.4],[.065,.4],[.04,.372],[.04,.3]],jug,22);
 ring(-.54,.3,-.06,.077,.018,jug,0);
 for(const x of [.18,.41]){
  const color=x>.2?0x1c8785:0xb44f4b;
  vessel(x,.047,-.11,[[.051,0],[.067,.122],[.071,.134],[.059,.134],[.058,.114],[0,.114]],color,16);
  ring(x+.07,.129,-.11,.032,.008,color,0)
 }
 function loaf(seed){
  const bread=shoti(seed,false),c=bread.attributes.color;
  for(let k=0;k<c.count;k++)c.setXYZ(k,c.getX(k),c.getY(k)*.46,c.getZ(k)*.13);
  return bread
 }
 for(let i=0;i<3;i++)add(loaf(i+3),.014,.052+i*.05,.1,ivory,0,(i-1)*.22,0);
 // One piece kept apart for Tako under the next bay, with its own towel.
 box(-1.38,0,0,.77,.057,.38,wood);
 box(-1.38,.033,0,.74,.015,.39,ivory);
 for(const dx of [-.32,.32])box(-1.38+dx,.045,0,.022,.011,.39,red);
 // Upright at the back of its covered bread basket.
 vessel(-1.38,.045,0,[[.135,0],[.185,.14],[.19,.163],[.17,.163],[.13,.02],[0,.02]],brass,24);
 for(const y of [.128,.171,.204])ring(-1.38,y,0,.164+(y-.128)*.29,.009,wood);
 add(loaf(6).rotateX(Math.PI/2),-1.38,.375,.06,ivory,0,0,1.29);
 return finish()
}

function shelf(g,gate){
 const m=new T.Mesh(supperGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.88}));
 m.name='Kiacheli · One loaf set aside';
 m.position.copy(gate.table);m.rotation.y=gate.yaw;m.receiveShadow=true;
 g.scene.add(m);
 return m
}
export function supperSite(court){
 if(!court)return;
 const {d,y}=court.gates[0];
 const point=(x,z,h)=>court.at(d-z,x).setY(y+3.4+h);
 return {table:point(3.45,2.98,.928),guest:point(-2.07,2.56,-.03),yaw:court.yaw}
}

export function installCourtSupper(g){
 const site=supperSite(g.world.uptown?.courtyards?.find(t=>t.id==='kiacheli'));
 if(!site)return {};
 const {guest,yaw}=site,forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 const eye=guest.clone();eye.y+=1.53;
 let table,actor,waved=false,fear=0,panic=false,check=0;
 const leave=()=>{actor?.dispose();actor=null;waved=panic=false;check=0};
 const stop=()=>{
  leave();
  if(table)table.visible=false
 };
 const scare=(q,r)=>{if(actor&&q?.distanceToSquared(guest)<r*r)fear=9};
 g.bus.on('shot',e=>scare(e.pos,e.suppressed?8:38));
 g.bus.on('explosion',e=>scare(e.pos,65));
 g.bus.on('reset',()=>{stop();fear=0});
 function update(dt){
  if(fear>0)fear=Math.max(0,fear-dt);
  const p=g.player.pos,d2=p.distanceToSquared(guest);
  if(d2>42**2){if(table?.visible)stop();return}
  const c=g.city;
  if(g.mission.id!=='stairs'||!c.progression.claimed('baths:rescue:c2')||!c.territories.liberated('vera')){
   if(table?.visible)stop();return
  }
  if(!table)table=shelf(g,site);
  table.visible=true;
  const hour=c.weather.hour;
  const awake=hour>=6&&hour<22;
  if(d2>34**2||!awake&&d2>16**2){if(actor)leave();return}
  if(!actor){
   // Resident behaviour, outside the playable space. Never add a second
   // captive or an unreachable first-aid objective on the upper floor.
   if(!awake||d2>29**2||g.story.civilians?.some(q=>q.who==='zaira'))return;
   actor=g.actors.spawn('civilian',{look:'zaira',id:'kiacheli-zaira'});
   actor.root.name='Kiacheli · Zaira';actor.root.position.copy(guest);actor.root.rotation.y=yaw+Math.PI;
   actor.setWeaponVisible(false);actor.play('idle')
  }
  if((fear>0)!==panic){panic=fear>0;actor.play(panic?'panic':'idle')}
  if(!waved&&!panic&&g.ai.alert==='calm'&&d2<14**2&&(check-=dt)<=0&&
    (p.x-guest.x)*forward.x+(p.z-guest.z)*forward.z>3){
   check=.3;
   if(g.physics.lineOfSight(eye,g.player.eye())){actor.play('wave');waved=true}
  }
 }
 return {update,restore:()=>{stop();fear=0}}
}
