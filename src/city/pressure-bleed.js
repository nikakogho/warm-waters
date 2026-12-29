// Steam only obscures vision. Never put this on physics rays. A grazing
// sightline, a hand's-length encounter and the rooftops remain dangerous.
export function crossesCloud(a,b,vent,density){
 if(density<=.25)return false;
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
 const metres=dx*dx+dy*dy+dz*dz;
 if(metres<1.6**2)return false;
 const x=a.x-vent.x,y=a.y-vent.y-1.25,z=a.z-vent.z;
 const k=2.25;
 const length=dx*dx+k*dy*dy+dz*dz;
 const t=-(dx*x+k*dy*y+dz*z)/length;
 const r=3.3*Math.min(1,density*1.4);
 const chord=(r*r-x*x-k*y*y-z*z)/length+t*t;
 if(chord<=0)return false;
 const half=Math.sqrt(chord);
 const span=Math.min(1,t+half)-Math.max(0,t-half);
 return span>0&&span*span*metres*density*density>1.5**2
}

export function pressureBleed(g,base,vent,display){
 const p=g.player;
 let spent=false,age=0,density=0,sound;
 const available=()=>!spent&&g.mission.id==='baths'&&!g.story.roaming;
 function quiet(){
  sound?.stop(.4);sound=null;age=density=0;
  display(spent?0:1,0,0)
 }
 function open(){
  if(!available())return;
  spent=true;age=.001;
  g.audio?.playAt?.('impact_metal',base,{volume:.6,pitch:.72});
  p.makeNoise(7,'metal',base);
  g.city.requestSave();
  g.ui.toast('Pressure dropping · Shots pass through steam','warn')
 }
 g.bus.on('reset',()=>{
  quiet();
  p.addInteractable({kind:'valve',id:'south-bleed',pos:base,once:false,
   text:'Vent steam across the yard · One use',radius:2.1,hold:.75,
   enabled:()=>available()&&p.mode==='walk'&&p.grounded&&!p.handsBusy,onUse:open})
 });
 g.bus.on('state',({state})=>{if(['dead','menu','complete'].includes(state))quiet()});
 return {
  blocks:(a,b)=>density>0&&crossesCloud(a,b,vent,density),
  update(dt){
   if(!age)return;
   if(g.mission.id!=='baths'||g.story.roaming||age+dt>=9){quiet();return}
   const before=age;age+=dt;
   if(before<.5&&age>=.5){
    sound=g.audio?.playAt?.('steam',vent,{volume:3.5,pitch:1.15});
    p.makeNoise(16,'metal',vent)
   }
   density=Math.max(0,Math.min(1,(age-.5)/.85,(9-age)/2.3));
   display(Math.max(0,1-age/7),density,age)
  },
  snapshot:()=>spent,
  restore(value){spent=value===true;quiet()}
 }
}
