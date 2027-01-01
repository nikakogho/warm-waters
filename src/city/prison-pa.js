// A weathered PA horn on the front of the gate lintel, plus the intake booth
// intercom console that overrides it for a local yard muster distraction.
export const PA_LOCAL=[24.8,22.75];
export const PA_HORN=[0,30.33,4.52];
export const PA_HOLD=1.4;
export const PA_COOLDOWN=60;
export const PA_FOCUS=25;
export const PA_NOISE_RADIUS=38;

export function buildPrisonPA(G,u){
 for(const t of u.prisons){
  const p=t.at(...PA_HORN);
  G.scan?.put('yard_horn',p.x,p.y,p.z,t.yaw,1,{range:74,shadow:false})
 }
}

export function prisonPA(g,guards){
 const cooldown=new Map();
 const left=s=>Math.max(0,cooldown.get(s.id)||0);
 function trigger(s){
  if(s.state.complete||s.state.fuse||left(s)>0)return false;
  cooldown.set(s.id,PA_COOLDOWN);
  const gate=s.exit.clone(),horn=s.at(...PA_HORN);
  g.audio?.playAt?.('radio_on',s.pa,{volume:.8});
  g.audio?.playAt?.('siren_down',horn,{volume:.85,pitch:1.08,delay:.15});
  g.audio?.playAt?.('radio_off',s.pa,{volume:.75,delay:.9});
  g.ai?.noise?.(gate,PA_NOISE_RADIUS,'pa');
  guards.challenge(s,gate,3);
  guards.focusTowers?.(s,gate,PA_FOCUS);
  const msg='PA broadcast · Guards & tower snipers turning to main gate';
  g.ui?.toast?.(msg);
  g.ui?.subtitle?.('Yard PA',msg,4);
  return true
 }
 function attach(s,offer){
  s.pa=s.at(...PA_LOCAL);
  offer('pa','Trigger yard PA muster · Draw tower & patrol focus',PA_HOLD,item=>{
   if(s.state.complete)return false;
   if(s.state.fuse){item.deny='Yard power cut';return true}
   const wait=left(s);
   if(wait>0){item.deny='PA resetting · '+Math.ceil(wait)+' s';return true}
   return true
  },()=>trigger(s))
 }
 function update(dt){
  for(const [id,t] of cooldown){
   if(t-dt<=0)cooldown.delete(id);else cooldown.set(id,t-dt)
  }
 }
 return {attach,trigger,left,update,reset:()=>cooldown.clear()}
}
