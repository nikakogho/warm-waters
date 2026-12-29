import * as T from 'three';
import {goodsBatch} from './goods-batch.js';

const receipt='besiki:projector';
const dusk=c=>c.weather.hour>=19||c.weather.hour<5;

// Red Kite, Besiki. Draw only when the slide changes. All four paintings
// share one 512 x 288 canvas. No video decoder, shadow light or extra pass.
function paint(a,i){
 const ink='#162637',blue='#295469',ochre='#c7804f',cream='#ffe4aa',red='#d43122';
 function rect(c,...v){a.fillStyle=c;a.fillRect(...v)}
 function circle(c,x,y,r){a.fillStyle=c;a.beginPath();a.arc(x,y,r,0,7);a.fill()}
 function shape(c,w,...v){
  a.beginPath();a.moveTo(v[0],v[1]);
  for(let j=2;j<v.length;j+=2)a.lineTo(v[j],v[j+1]);
  if(w){a.strokeStyle=c;a.lineWidth=w;a.stroke()}else{a.fillStyle=c;a.fill()}
 }
 function kite(x,y,toX,toY){
  shape(ink,1,toX,toY,x-16,y+34,x,y);
  shape(red,0,x,y-29,x-29,y-3,x+6,y+38,x+26,y-8);
  shape('#ff7250',0,x,y-29,x-29,y-3,x+2,y-5);
  shape('#8d2320',0,x+26,y-8,x+2,y-5,x+6,y+38);
  shape(red,2,x+6,y+38,x+6,y+46,x-6,y+54,x-2,y+66);
  shape(red,0,x-10,y+46,x+5,y+57,x+8,y+48,x-10,y+56)
 }
 function balcony(x,y,w){
  rect(blue,x,y,w,18);rect(ink,x,y+16,w,6);rect(cream,x,y,w,2);
  for(let l=6;l<w;l+=10){
   rect(cream,x+l,y,2,15);circle(cream,x+l+1,y+8,3)
  }
 }
 function child(x,y,sign){
  shape(ink,0,x-10,y+25,x-5,y-4,x+6,y-4,x+11,y+25);
  circle(ink,x,y-10,8);rect(ink,x-9,y-16,sign*13+15,3);
  shape(ink,4,x,y+3,x+11*sign,y,x+19*sign,y-13);
  rect(red,x-6,y-4,14,4)
 }
 const sky=a.createLinearGradient(0,0,0,210);
 sky.addColorStop(0,['#539898','#ed9d73','#d98779','#737882'][i]);
 sky.addColorStop(1,cream);rect(sky,0,0,512,288);
 circle(cream,[370,244,113,370][i],74,42);
 shape('#918888',0,0,94,52,111,106,99,265,175,374,116,431,133,512,58,512,288,0,288);
 shape(blue,0,0,162,95,126,273,208,385,164,512,129,512,288,0,288);
 // Tiled hillside houses, with a different scatter in each slide.
 for(let j=0;j<21;j++){
  const x=j*26-13,y=171+37*Math.sin(j*.31+i)+15*Math.sin(j*22);
  rect(j%2?ochre:cream,x,y,30,100);
  shape(ink,0,x-3,y,x+16,y-13,x+32,y);
  for(const v of [4,15])rect(blue,x+v,y+6,6,12)
 }
 rect(ink,0,236,512,52);
 if(i===0){
  rect(ochre,0,32,129,256);rect(ink,0,46,67,126);
  rect(blue,132,29,6,145);rect(ink,0,27,149,7);
  child(97,137,1);kite(270,75,116,124);balcony(0,156,154);
  balcony(0,243,145)
 }else if(i===1){
  // Across the river, a trailing thread catches on the cable car.
  rect(blue,0,220,512,68);
  for(let j=0;j<31;j++)rect(j%3?cream:ochre,j*47%500,227+j*19%56,9+j%17,2);
  shape(ink,3,0,157,189,118,512,24);
  shape(ink,4,160,153,161,125,190,116);
  rect(ink,126,146,72,38);rect(ochre,129,166,66,12);
  for(let j=0;j<4;j++)rect(cream,131+j*16,150,13,12);
  kite(316,61,190,116)
 }else if(i===2){
  rect(ochre,380,0,132,288);rect(ink,447,49,50,139);
  child(412,155,-1);balcony(359,174,153);
  kite(293,91,393,142);
  // A second child waves across the yard.
  child(100,173,1);balcony(0,194,144);rect(blue,0,216,132,72)
 }else{
  // A contact print from the Betlemi darkroom. They kept the kite.
  for(let j=0;j<6;j++){
   const x=18+j*96;
   circle(ochre,x,258,54);rect(cream,x-8,198,16,8);
   rect(ink,x-5,195,10,6)
  }
  rect(ink,0,242,512,46);
  child(215,219,1);child(270,219,-1);kite(265,93,234,206);
  for(let j=0;j<20;j++)for(const y of [8,273])rect(cream,10+j*25,y,11,6)
 }
 const shade=a.createRadialGradient(256,132,96,256,132,286);
 shade.addColorStop(0,'#37161200');shade.addColorStop(1,'#1c1514aa');rect(shade,0,0,512,288);
 // Dust in the gate, fixed within each frame.
 for(let j=1;j<370;j++)rect(j%3?'#fff5c332':'#281c3433',(j*5419)%512,(j*j*23+j*7)%288,1+j%2,1)
}

function machine(){
 const {box,ring,add,finish}=goodsBatch(false),dark=0x242a30,rim=0x9b9279,body=0x406359;
 box(0,.78,0,.67,.065,.83,0x824d30);
 for(const x of [-.26,.26])for(const z of [-.33,.33])box(x,.39,z,.055,.78,.055,0x492922);
 box(0,.85,0,.37,.09,.59,dark);
 box(0,1.025,-.035,.34,.29,.52,body);
 for(let j=0;j<6;j++)box(0,.964+j*.026,-.3,.25,.013,.014,dark);
 for(const z of [-.21,.21]){
  box(0,1.24,z,.045,.23,.038,rim);
  ring(0,1.384,z,.192,.015,rim,0,Math.PI/2);
  ring(0,1.384,z,.117,.045,dark,0,Math.PI/2);
  for(let i=0;i<4;i++)box(0,1.384,z,.042,.017,.373,rim,i*Math.PI/4)
 }
 for(const [z,r,c] of [[.26,.085,dark],[.326,.097,rim],[.347,.077,0x203447]])
  add(new T.CylinderGeometry(r,r,z===.26?.12:.023,16),0,1.07,z,c,Math.PI/2);
 return finish()
}

function furnishings(g,court,projector,screen){
 const stand=new T.Mesh(machine(),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
 stand.name='Besiki · Projector';stand.position.copy(projector);stand.rotation.y=court.yaw+Math.PI/2;
 const sheet=new T.PlaneGeometry(3.52,1.98,32,5),v=sheet.attributes.position;
 for(let n=0;n<v.count;n++){
  const x=v.getX(n),y=v.getY(n);
  v.setXYZ(n,x,y-.05*(1-x*x/3.1),.024*Math.sin(x*13+y*.46))
 }
 sheet.computeVertexNormals();
 const white=new T.MeshStandardMaterial({color:0xdccbb0,roughness:1});
 const cloth=new T.Mesh(sheet,white);
 cloth.name='Besiki · Red Kite';cloth.position.copy(screen);cloth.rotation.y=court.yaw-Math.PI/2;
 const {box,finish}=goodsBatch(false);
 box(0,1,0,3.69,.037,.04,0x715339);
 for(const x of [-1.64,-.56,.56,1.64])box(x,1,.016,.044,.14,.064,0xb58552);
 // Hung from the gallery overhead.
 for(const x of [-1.68,1.68])box(x,1.23,-.13,.016,.53,.016,0x755f4b,.57);
 const pegs=new T.Mesh(finish(),stand.material);cloth.add(pegs);
 g.scene.add(stand,cloth);
 let canvas,lit;
 return {
  show(on){stand.visible=cloth.visible=on},
  slide(i){
   if(i<0){cloth.material=white;return}
   if(!lit){
    canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    lit=new T.MeshBasicMaterial({map,toneMapped:false})
   }
   paint(canvas.getContext('2d'),i);lit.map.needsUpdate=true;cloth.material=lit
  }
 }
}

export function installPictureShow(g){
 const c=g.city,p=g.player,court=g.world.uptown?.courtyards?.find(t=>t.id==='besiki');
 if(!court||!g.world.uptown.survey)return {};
 const projector=court.at(27,-2.44),screen=court.at(27,2.52,1.83);
 const lens=projector.clone().setY(projector.y+1.07);
 let hinted=false,gear,frame=-1,elapsed=0,slides=0,seen=false,near=false;
 const repaired=()=>c.progression.claimed(receipt);
 const local=()=>g.mission.id==='stairs'&&g.story.roaming&&c.territories.liberated('rustaveli');
 const quiet=()=>p.alive&&g.ai.alert==='calm'&&!c.occupation.wanted&&!c.life.alerted&&
  !c.chapters.running&&!c.activities?.summary?.()&&!c.extraction?.active&&!c.fatherRide?.active&&!g.metro?.active;
 const safe=()=>quiet()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.binoculars;
 function slide(i){
  if(i===frame)return;
  frame=i;gear?.slide(i)
 }
 function start(){
  elapsed=0;seen=true;slides=c.progression.claimed('side.film')?4:3;
  slide(0)
 }
 function leave(){
  near=seen=false;slide(-1);gear?.show(false)
 }
 function repair(){
  if(!near||!local()||!safe()||repaired())return;
  c.progression.award(receipt,{xp:40,rep:1,district:'rustaveli'});c.requestSave?.();
  if(dusk(c))start();
  g.ui.subtitle('Tako',dusk(c)?'It works. Look at the sheet behind you.':'The belt still fits. Come back after seven tonight.',4)
 }
 g.bus.on('reset',()=>{
  leave();
  const add=(id,text,enabled,onUse)=>p.addInteractable({kind:'errand',id,pos:projector,text,radius:2.2,hold:.8,once:false,
   enabled:()=>near&&local()&&safe()&&enabled(),onUse});
  add('besiki-repair','Refit the projector belt',()=>!repaired(),repair);
  add('besiki-replay','Replay Red Kite',()=>frame<0&&repaired()&&dusk(c),start)
 });
 function update(dt){
  if(dt<=0)return;
  const dist=p.pos.distanceToSquared(projector);
  if(dist>30**2||!local()){if(near)leave();return}
  if(!near){
   near=true;gear??=furnishings(g,court,projector,screen);gear.show(true)
  }
  if(!quiet()){slide(-1);seen=false;return}
  if(!hinted&&dist<7**2&&!repaired()&&safe()&&!p.promptText&&g.physics.lineOfSight(p.eye(),lens)){
   hinted=true;g.ui.toast('Besiki courtyard · The projector belt has slipped')
  }
  if(!dusk(c)){slide(-1);seen=false;return}
  if(frame<0){
   if(!seen&&dist<9**2&&safe()&&repaired())start();
   return
  }
  elapsed+=dt;
  const next=Math.floor(elapsed/5);
  slide(next<slides?next:-1)
 }
 return {update,get locations(){
  if(!local())return [];
  const label=repaired()?(dusk(c)?'Red Kite · Screening':'Red Kite · Return after 19:00'):'Besiki · Repair the projector';
  return [{x:projector.x,z:projector.z,label}]
 },get playing(){return frame>=0},get frame(){return frame},projector,screen}
}
