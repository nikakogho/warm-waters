// Side benches in base-lab.js. The trays face the central aisle.
// Purchasing gauze costs more than the shop pays for a spare dressing.
const COST=18,COOL=120,REACH=1.9;
export function installBaseSterilizer(g){
 const {city:c,player:p}=g;
 let left=0;
 const roaming=()=>g.state==='playing'&&!g.replayId&&g.mission?.id==='stairs'&&g.story?.roaming&&
  !c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active&&p.alive&&c.prototypes?.has('vera');
 const quiet=()=>g.ai.alert==='calm'&&!c.life?.alerted&&!c.occupation?.wanted&&!c.occupation?.inspection?.active;
 function bench(site,side){
  const pos=site.at(side*19.25,-42,.1);
  const usable=()=>site.captured&&roaming()&&quiet()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&
   !p.carrying&&!p.blocked&&!p.healing&&!g.vehicles?.mine&&p.medkits<p.maxMedkits&&
   p.pos.distanceToSquared(pos)<=REACH**2;
  p.addInteractable({id:'sterilizer-'+site.id+'-'+side,kind:'base',pos,once:false,radius:REACH,hold:3,
   text:'Pack field dressing · Gauze and tape ₾'+COST,
   enabled(){
    if(!usable())return false;
    this.deny=left>0?'Sterilizer cooling · '+Math.ceil(left)+' s':c.progression.cash<COST?'Need ₾'+COST+' for gauze and tape':null;
    return true
   },
   onUse(){
    if(left>0||!usable()||!c.progression.spend(COST))return;
    left=COOL;p.medkits++;
    g.audio?.play?.('pickup');g.ui?.toast?.('Dressing packed · '+p.medkits+' / '+p.maxMedkits,'good');
    c.requestSave?.()
   }
  })
 }
 if(g.world?.uptown?.survey&&!g.replayId)g.bus.on('reset',()=>{
  for(const site of c.bases?.sites||[])for(const side of [-1,1])bench(site,side)
 });
 return {
  update(dt){if(left>0&&dt>0&&Number.isFinite(dt)&&roaming())left=Math.max(0,left-dt)},
  get cooldown(){return left},snapshot:()=>({left}),
  restore(s){left=Number.isFinite(s?.left)?Math.max(0,Math.min(COOL,s.left)):0}
 }
}
