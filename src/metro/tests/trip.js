// Run in an isolated, held Stairs or Last Dispatch session. Returns the transfer
// request instead of navigating. Test snapshots across navigation separately.
export function run(g){
 const M=g.metro,P=g.player,I=g.input,trip=g.travel,out=[];
 const expect=(label,v,info='')=>out.push((v?'ok ':'FAIL ')+label+' '+info);
 if(!M)return ['FAIL load stairs or rustaveli'];
 const tick=(s)=>g.step(s,1/60);
 let request;
 try{
  g.startMission('rebel',{skipIntro:true});tick(1.5);
  const target=M.pos;
  P.yaw=Math.atan2(P.pos.x-target.x,P.pos.z-target.z);P.pitch=0;
  I.set('forward',true);
  for(let i=0;i<300&&P.pos.distanceTo(target)>2.55;i++)tick(.016);
  I.clear();tick(.4);
  expect('walk to sign',P.promptText?.includes('metro'),P.promptText);
  expect('safe to travel',g.canTravel());
  const enter=()=>{I.set('interact',true);tick(.81);I.clear()};
  enter();expect('enter platform',M.phase==='approach',M.phase);
  if(!M.active)return out;
  I.tap('reload');tick(.16);
  expect('cancel before boarding',!M.active);
  enter();tick(6.2);expect('doors open',M.phase==='wait',M.phase);
  const now=g.time;
  I.tap('interact');tick(4);expect('on train',M.phase==='ride',M.phase);
  tick(14.5);expect('doors reopen',M.phase==='arrived',M.phase);
  expect('mission clock frozen',g.time===now);
  g.travel=(id,via)=>{request=[id,via];return false};
  I.tap('interact');tick(3);
  const dest=g.mission.id==='stairs'?'rustaveli':'stairs';
  expect('correct direction',request?.join(':')===dest+':metro',request);
  expect('playable after navigation failure',!M.active&&g.state==='playing');
  return out;
 }finally{I.clear();g.travel=trip;g.startMission('rebel',{skipIntro:true})}
}
