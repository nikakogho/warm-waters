import {BoxGeometry,Mesh,MeshStandardMaterial} from 'three';
import {siteGuards} from './site-guards.js';
import {yawTo} from '../ai/types.js';
import {intercept} from './relay.js';

const receipt='station:departure';
export function stationDetail(s){
 function post(id,type,...points){
  const patrol=points.map(([x,z])=>s.at(x,z));
  return {id:'departure-'+id,type,pos:patrol[0],yaw:yawTo(...patrol),patrol}
 }
 return [post('intake','rifleman',[-5.5,16],[-5.5,-17]),
  post('hall','officer',[0,-16],[0,12],[-5.5,12],[0,12]),
  post('platform','rifleman',[6,-17],[6,17])]
}

// Two physically separate ways of spending the only carbon copy.
// A forged closure stops routine checks here. It never clears a pursuit.
export function installShelter(g){
 const {city:c,bus,player:p}=g,u=g.world.uptown,s=u?.survey&&u.subsurface?.station;
 if(!s||g.replayId){
  let archive;
  return {locations:[],target:()=>null,restricted:()=>false,update(){},snapshot:()=>archive,restore(q){archive=q}}
 }
 const desk=s.at(-9.25,-12),ledger=s.at(-12.65,3),radio=s.at(-9,19.8);
 let copied=false,choice='';
 const closure=()=>choice==='closure';
 const done=()=>!!choice||c.progression.claimed(receipt);
 const on=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const floor=q=>Math.abs(q.y-s.y)<2.4;
 const here=()=>floor(p.pos)&&s.inside(p.pos.x,p.pos.z);
 const free=()=>on()&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 const guards=siteGuards(g,[s],()=>false,()=>bus.emit('city:fortAlarm',{id:s.id,district:'liberty',pos:desk.clone()}),()=>false,{
  detail:stationDetail,
  assign(m,e){e.stationGuard=s.id;if(e.type==='officer')e.radioed=true},
  permitted:()=>closure()&&g.weapons?.holstered===true,
  message:()=>'Station patrol calling for backup'
 });
 let sheet;
 function page(){
  if(sheet)sheet.visible=!copied;
 }
 if(g.scene){
  sheet=new Mesh(new BoxGeometry(.42,.025,.32),new MeshStandardMaterial({color:0x477da3}));
  sheet.position.copy(s.at(-9.25,-12,.917));sheet.rotation.y=.18;
  sheet.receiveShadow=true;g.scene.add(sheet)
 }
 function finish(option){
  choice=option;
  if(closure())g.ui?.toast?.('Evacuation marked complete · holster for passage once pursuit ends','good');
  else{
   const marks=intercept(c);
   guards.challenge(s,s.at(10,-14),3);
   g.audio?.playAt?.('radio_on',radio,{volume:.65});
   g.audio?.playAt?.('vox_alert',radio,{delay:.2,pitch:1.08});
   g.audio?.playAt?.('radio_off',radio,{delay:1.2});
   g.ui?.toast?.('False departure · north gate called'+(marks.length?' · M: '+marks.join(' · '):' · no new targets'),'good')
  }
  c.progression.award(receipt,{xp:140})
 }
 function offer(id,pos,hold,text,act){
  function denial(){
   if(id!=='desk'&&!copied)return 'Take the blue copy from the northwest desk';
   if(id==='ledger'&&s.men.some(m=>{
    const e=guards.man(m.id).enemy;
    return e?.alive&&!e.yielded&&!e.held&&!e.disarmed&&['combat','alarm','search','investigate','suspicious'].includes(e.state)
   }))return 'Lose the station patrol before filing the list';
   return null
  }
  function ready(){
   return !done()&&here()&&p.alive&&p.mode==='walk'&&p.grounded&&!p.carrying&&!g.vehicles?.mine&&free()&&(id!=='desk'||!copied)
  }
  p.addInteractable({id:'departure-'+id,pos,kind:'departure',girth:id==='radio'?.12:0,radius:1.8,once:false,hold,text,
   enabled(){
    if(!ready())return false;
    this.deny=denial();
    return true
   },
   onUse(){
    if(!ready()||p.pos.distanceToSquared(pos)>2.3**2||denial())return;
    act();c.requestSave?.()
   }
  })
 }
 bus.on('reset',()=>{
  offer('desk',desk,1.3,'Take the carbon copy of the passenger list',()=>{
   copied=true;page();
   g.ui?.subtitle?.('Dispatcher’s note','One copy. File everyone as departed at the bunk shelf to end checks, or call a false departure down south for patrol routes.',7)
  });
  offer('ledger',ledger,2.2,'Close the register · permanent holstered passage',()=>finish('closure'));
  offer('radio',radio,2.5,'Call a decoy train · draw patrol north and map targets',()=>finish('decoy'))
 });
 function target(){
  if(!here()||!free()||done())return null;
  const south=copied&&p.pos.z>s.z+10;
  const {x,z}=!copied?desk:south?radio:ledger;
  return {x,y:s.y,z,label:!copied?'Take the blue list · northwest desk':south?'Decoy call here or close the register by the bunks':'Close register here or call decoy at south intercom'}
 }
 return {guards,update:dt=>guards.update(dt,on()),target,restricted:(id,q)=>floor(q)&&guards.restricted(id,q),
  get locations(){
   return on()?[{id:s.id,district:'liberty',x:s.x,z:s.z,label:'Last Departure · Liberty Square shelter',
    status:done()?closure()?'Checks ended':'Decoy called':copied?'Passenger list taken':'Army inspection',
    summary:done()?closure()?'Holster to pass the station patrol once pursuit ends.':'The decoy call went out. Future checks remain in force.':
     'Steal the blue list from the northwest desk. Use it once at the bunk shelf for holstered passage or call a decoy from the south intercom to lure patrols north and mark targets.'}]:[]
  },
  snapshot:()=>({choice,copied,guards:guards.snapshot()}),
  restore(q){
   choice=['closure','decoy'].includes(q?.choice)?q.choice:'';
   copied=done()||q?.copied===true;page();guards.restore(q?.guards)
  }
 }
}
