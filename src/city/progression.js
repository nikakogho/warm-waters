import {escapeNotice} from './escape-routes.js';
import {characterSheet} from './progression-sheet.js';

export const DISTRICTS={baths:'Abanotubani',stairs:'Sololaki',liberty:'Liberty Square',rustaveli:'Rustaveli',vera:'Vera Park',mast:'Mtatsminda'};
export const TREES=[
 ['Ghost','Leave no trace',[
  ['soft','Soft soles','Footsteps carry 25% less distance.'],
  ['roll','Breakfall','Land half as loudly. Take 20% less damage from falls.'],
  ['wire','Quick hands','Open cages and cut alarm wires 30% faster.'],
  ['vanish','Lose the tail','Heat fades 20% faster while hidden.']
 ]],
 ['Fighter','Stay in the fight',[
  ['medic','First aid','A bandage restores 80 health instead of 65.'],
  ['brace','Shoulder stock','Reduce horizontal and vertical recoil by 15%.'],
  ['bag','Trauma bag','Carry two extra bandages.'],
  ['cover','Last stand','Take 15% less damage at 25 health or below.']
 ]],
 ['Partisan','Build the network',[
  ['bargain','Local prices','Get 15% off at shops.'],
  ['runner','Courier','Earn 20% more cash on paid jobs.'],
  ['steel','Reinforced chassis','Your vehicle takes 20% less hull damage while driving.'],
  ['network','Neighbourhood ties','Gain twice as much district influence from your work.']
 ]]
];
export const SKILLS=TREES.flatMap(([tree,,rows])=>rows.map(([id,name,description],i)=>({id,name,description,tree,cost:i+1,requires:rows[i-1]?.[0]})));
const cap=(n,max)=>Math.min(max,Math.max(0,Number.isSafeInteger(n)?n:0));
export const threshold=level=>(level-1)*(160+7*(level-2));
const maximum=threshold(30);
const starting=()=>Object.fromEntries(Object.keys(DISTRICTS).map(id=>[id,0]));
export function ledger(changed=()=>{}){
 let xp=0,cash=125,rep=0,paidGrants=0,earned=new Set(),skills=new Set(),influence=starting();
 const level=()=>{let n=1;while(n<30&&xp>=threshold(n+1))n++;return n};
 const points=()=>level()-1-SKILLS.reduce((a,q)=>a+(skills.has(q.id)?q.cost:0),0);
 const canLearn=q=>!!q&&!skills.has(q.id)&&(!q.requires||skills.has(q.requires))&&points()>=q.cost;
 return {
  get xp(){return xp},get level(){return level()},get cash(){return cash},get rep(){return rep},get points(){return points()},
  get influence(){return {...influence}},has:id=>skills.has(id),claimed:id=>earned.has(id),
  canLearn:id=>canLearn(SKILLS.find(q=>q.id===id)),
  learn(id){
   if(!this.canLearn(id))return false;
   skills.add(id);changed({skill:id});return true
  },
  award(id,reward={}){
   if(typeof id!=='string'||!id||id.length>160||earned.has(id))return false;
   const before=level(),old=cash,was=xp,local=reward.district;
   earned.add(id);xp=cap(xp+cap(reward.xp,maximum),maximum);
   cash=Math.min(Number.MAX_SAFE_INTEGER,cash+Math.round(cap(reward.cash,100000)*(skills.has('runner')?1.2:1)));
   const gain=cap(reward.rep,100);
   rep=cap(rep+gain-cap(reward.repCost,100),100);
   // Recovering lost trust must never pay another grant for the same tier.
   const tiers=Math.max(paidGrants,Math.floor(rep/25)),grant=(tiers-paidGrants)*75;
   paidGrants=tiers;
   cash=Math.min(Number.MAX_SAFE_INTEGER,cash+grant);
   if(Object.hasOwn(DISTRICTS,local))influence[local]=Math.min(100,influence[local]+cap(reward.influence??gain*2,100)*(skills.has('network')?2:1));
   changed({id,grant,xp:xp-was,cash:cash-old,level:level()>before?level():0});return true
  },
  spend(amount){
   if(!Number.isSafeInteger(amount)||amount<=0||amount>cash)return false;
   cash-=amount;changed({cash:-amount});return true
  },
  credit(amount){
   if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(cash+amount))return false;
   cash+=amount;changed({cash:amount});return true
  },
  snapshot:()=>({xp,cash,rep,paidGrants,skills:[...skills],earned:[...earned],influence:{...influence}}),
  restore(s){
   xp=cap(s?.xp,maximum);rep=cap(s?.rep,100);cash=cap(s?.cash??125,Number.MAX_SAFE_INTEGER);
   paidGrants=Math.max(Math.floor(rep/25),cap(s?.paidGrants,4));
   influence=starting();for(const d in influence)influence[d]=cap(s?.influence?.[d],100);
   earned=new Set(Array.isArray(s?.earned)?s.earned.filter(k=>typeof k==='string'&&k.length<=160):[]);
   skills=new Set();
   if(Array.isArray(s?.skills))for(const id of s.skills)if(this.canLearn(id))skills.add(id)
  }
 }
}
export function installProgression(g){
 const P=g.player,B=g.bus;
 let dirty=-1,visit=1,notice=5;
 const data=ledger(change=>{
  dirty=.5;
  if(change.skill){apply();g.audio?.play?.('ui_confirm')}
  if(change.grant)g.ui?.toast?.('Resistance grant · ₾'+change.grant,'good');
  if(change.level)g.ui?.toast?.('Level '+change.level+'   ·   [I]  Spend skill points','good');
  display?.refresh(change);B.emit('progress:change',change)
 });
 const display=typeof document!=='undefined'?characterSheet(g,data,{DISTRICTS,TREES,SKILLS,threshold}):null;
 const has=data.has;
 // Work on campaign instances only. Other modes keep their own action timing.
 const noise=P.makeNoise,hit=P.damage,recoil=P.addRecoil,heal=P.heal;
 P.makeNoise=(r,k,...a)=>noise(r*(k==='step'&&has('soft')?.75:k==='land'&&has('roll')?.5:1),k,...a);
 P.damage=(n,i)=>hit(n*(i?.type==='fall'&&has('roll')?.8:1)*(P.health<=25&&has('cover')?.85:1),i);
 P.addRecoil=(p,y)=>recoil(p*(has('brace')?.85:1),y*(has('brace')?.85:1));
 P.heal=n=>heal(n===65&&P.healing>0&&has('medic')?80:n);
 const fleet=g.vehicles;
 if(fleet){
  const damage=fleet.damage.bind(fleet);
  fleet.damage=(k,n,...args)=>damage(k,n*(has('steel')&&fleet.mine===k ? .8 : 1),...args)
 }
 const holds=new WeakMap(),capacity=P.maxMedkits;
 function apply(){
  P.maxMedkits=capacity+(has('bag')?2:0);
  for(const i of P._?.interact?.list||[])if(i.kind==='alarm'||i.kind==='cage'){
   if(!holds.has(i))holds.set(i,i.hold);
   i.hold=holds.get(i)/(has('wire')?1.3:1)
  }
 }
 B.on('reset',apply);
 const award=data.award;
 const local=(id,xp,cash=0,rep=0)=>award(g.mission.id+':'+id,{xp,cash,rep,district:g.mission.id});
 B.on('enemy:killed',({enemy,stealth,surrendered,by})=>{
  if(by==='player'&&!surrendered&&enemy?.id&&!enemy.reinf&&!enemy.script)local('guard:'+enemy.id,stealth?35:15)
 });
 B.on('enemy:tied',({enemy})=>{
  if(enemy?.id&&!enemy.reinf&&!enemy.script)local('guard:'+enemy.id,45,0,1)
 });
 B.on('alarm:disabled',({id})=>local('alarm:'+id,40,0,1));
 B.on('captive:freed',({id})=>{if(local('rescue:'+id,100,40,3))escapeNotice(g,id)});
 B.on('intel:found',({id})=>local('intel:'+id,50,15,1));
 B.on('power:cut',()=>award('generator',{xp:90,rep:1,district:'stairs'}));
 B.on('city:cameraOff',()=>award('camera',{xp:40,rep:1,district:'rustaveli'}));
 B.on('city:convoyDown',({id,by})=>{if(id&&by==='player')award('convoy:'+id,{xp:125,cash:50,rep:2,district:'rustaveli'})});
 B.on('city:relay',({station,complete})=>award('relay:'+station,{xp:complete?320:110,cash:complete?170:35,rep:complete?5:2,district:['liberty','rustaveli','vera','mast'][station]}));
 B.on('city:home',({complete})=>{if(complete)award('home',{xp:300,cash:110,rep:5,district:'liberty'})});
 B.on('city:complete',({mission})=>award('mission:'+mission,{xp:g.stats.detected?750:1050,cash:210,rep:6,district:mission,influence:45}));
 const restore=data.restore.bind(data);
 data.restore=s=>{restore(s);apply();display?.refresh()};
 Object.defineProperty(data,'open',{get:()=>g.state==='skills'});
 data.update=dt=>{
  if(dt<=0||g.state!=='playing')return;
  display?.tick(dt);
  if(notice>0&&(notice-=dt)<=0)display?.hint();
  if(dirty>=0&&(dirty-=dt)<=0)dirty=g.city.save()?-1:5;
  if((visit-=dt)>0)return;
  visit=1;
  for(const [district,[x,z]] of Object.entries(g.world.uptown?.locations||{}))
   if(Object.hasOwn(DISTRICTS,district)&&Math.hypot(x-P.pos.x,z-P.pos.z)<28)award('discover:'+district,{xp:25,district,influence:2})
 };
 return data
}
