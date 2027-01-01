// Empty Shift. A tethered pail of offcuts hangs outside the public lift.
// It can hit the pavement only once before someone downstairs reels it in.
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {Group} from 'three';

const blue=0x167a88,cream=0xffe3a0,iron=0x394144;
const ease=t=>t*t*(3-2*t);
export function pailRig(g,site,art,place){
 const {s,deck}=site,p=g.player,base=deck[0].y;
 const street=s.at(3.76,3.72),ground=q=>q.setY(g.world.uptown.ground(q.x,q.z));
 ground(street);
 const buttons=[ground(s.at(1.9,4.65)),s.at(7.25,-1.5,s.roof-s.y)];
 const height=deck[1].y-base,low=street.y-base,park=3.2;
 const bucket=new Group(),rope=new Group(),fixed=new Batch({chunk:0}),pail=new Batch({chunk:0});
 bucket.name='Scrap pail';rope.name='Pail cable';
 for(const [i,q] of buttons.entries()){
  const x=i?2.65:-2.7,y=q.y-base,z=i?-3.51:1.82,d=i?-1:1;
  fixed.box(x,y,z,.12,1.55,.12,L.metalWorn,iron);
  fixed.box(x,y+.73,z,.48,.73,.28,L.paint,blue,{skip:''});
  fixed.box(x,y+1.23,z+d*.15,.34,.1,.056,L.paint,cream,{em:.55});
  fixed.beam([x,y+.88,z],[x,y+1.09,z+d*.32],.055,.058,L.metal,iron);
  fixed.box(x,y+1.06,z+d*.32,.29,.08,.075,L.paint,0xec5137);
  for(const j of [-1,1])fixed.beam([x,y+1.23,z+d*.186],[x+j*.11,y+1.33,z+d*.186],.04,.04,L.paint,cream,{em:.5})
 }
 const cable=new Batch({chunk:0}),jib=new Batch({chunk:0});
 jib.beam([-1.06,2.18,.82],[-.84,2.18,1.27],.09,.09,L.metal,iron);
 cable.box(0,0,0,.024,1,.024,L.metal,iron);
 pail.lathe(0,0,0,[[0,0],[.185,0],[.238,.42],[.215,.42],[.17,.09],[0,.09]],14,L.metalWorn,blue);
 pail.cyl(0,.39,0,.243,.04,14,L.metal,cream,{cap:false});
 for(const d of [-1,1])pail.beam([d*.23,.36,0],[0,.64,0],.026,.026,L.metal,iron);
 for(let k=-2;k<=2;k++)pail.box(k*.064,.09,Math.sin(k)*.075,.048,.39+.05*Math.cos(5*k),.105,L.metalWorn,0xc59264);
 for(const [batch,parent] of [[pail,bucket],[jib,art.cage],[cable,rope],[fixed,art.root]])
  for(const mesh of batch.build(null,g.world.materials))parent.add(mesh);
 art.root.add(bucket,rope);
 let cycle=null,spent=false;
 function hang(y){
  bucket.position.set(-.84,y,1.27);
  rope.position.set(-.84,y+.64,1.27);
  rope.scale.y=art.cage.position.y+2.18-y-.64
 }
 const ready=()=>hang(spent?low:art.cage.position.y+.64);
 function reset(){spent=false;cycle=null;ready()}
 function start(){
  if(cycle)return;
  cycle={t:0,from:art.cage.position.y,rewind:spent};
  g.audio?.playAt?.('impact_metal',p.pos,{volume:.26,pitch:1.3})
 }
 function update(dt){
  if(!cycle){ready();return false}
  const {from,rewind}=cycle,t=cycle.t+=dt;
  if(rewind){
   const k=ease(Math.min(t/1.6,1));
   place(base+from+(park-from)*k);
   hang(low+(park+.64-low)*k);
   if(t>=1.6){spent=false;cycle=null}
   return true
  }
  const wind=.6+(height-from)/7,run=wind+.38,release=run+(height-park)/8;
  if(t<release){
   place(base+(t<wind?from+(height-from)*ease(t/wind):
    height-(height-park)*ease(Math.max(0,(t-run)/(release-run)))));
   ready();return true
  }
  place(base+park);
  const y=park+.64-4.905*(t-release)**2;
  hang(Math.max(low,y));
  if(y<=low){
   spent=true;cycle=null;
   g.audio?.playAt?.('impact_metal',street,{volume:1,pitch:.74});
   // Same distraction as a thrown rock. The perception system chooses
   // listeners, checks cover and leaves alerted soldiers on their orders.
   p.makeNoise(32,'rock',street)
  }
  return true
 }
 function register(targets,riding){
  buttons.forEach((pos,i)=>targets.push(p.addInteractable({
   id:'hoist-pail-'+i,kind:'hoist',pos,radius:1.16,hold:.75,once:false,
   text:'Send empty hoist to distract guards below',
   enabled(){
    this.text=spent?'Reel in the scrap pail':'Send empty hoist to distract guards below';
    return !cycle&&!riding()&&(!spent||!i)&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.sliding
   },
   onUse(){if(!riding()&&(!spent||!i))start()}
  })))
 }
 return {register,reset,update,ready,get busy(){return !!cycle},get spent(){return spent}}
}
