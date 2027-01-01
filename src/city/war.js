// The state of each district's war: what the army still has there, how strong that makes it, and when the district is free.
// Only receipts of the progression are kept ('war:<id>', 'fort:<id>', 'mission:<id>'), so nothing here can drift from a save.
// Everything that puts soldiers into the street asks holds() and density(); the main missions ask force().
import {picketRecon} from './picket-recon.js';
import {DISTRICTS,KINDS,BASE_ROLE,INFORMANTS,warPlaces} from './war-plan.js';

const REWARD={outpost:{xp:160,cash:45,rep:2,influence:8},supply:{xp:150,cash:80,rep:1,influence:6},tower:{xp:120,cash:30,rep:1,influence:6},
 lockup:{xp:180,cash:20,rep:4,influence:10},reserve:{xp:150,cash:40,rep:1,influence:6},informant:{xp:100,cash:0,rep:2,influence:6}};
const OLD={stairs:['stairs'],liberty:['winter',0],rustaveli:['rustaveli',1],vera:['vera',2],mast:['mast',3]};
const DENSE=1.5,THIN=.35,WON=.75;          // soldiers in the street: untouched, nothing left but the main mission, main mission done

// The live track runs under street lots. Only proximity hints and passive
// discoveries depend on this floor. Patrols and explicit intel still work.
export function onLineFloor(u,p){
 const line=u?.subsurface?.line;
 return !!line&&Math.abs(p.y-line.y)<=3&&line.inside(p.x,p.z)
}

export function installWar(g){
 const u=g.world.uptown;
 const claimed=k=>!!g.city.progression?.claimed?.(k);
 function legacyVictories(){
  const ids=[];
  for(const [d,[mission,relay]] of Object.entries(OLD)){
   if((claimed('mission:'+mission)||claimed('fort:'+DISTRICTS[d].base))&&(relay===undefined||claimed('relay:'+relay)))ids.push(d)
  }
  return ids
 }
 if(!u?.survey){
  // Compact has no war sites, but still writes a complete campaign save.
  // Convert legacy victories once, before new progress can look grandfathered.
  let archive={v:1,kept:[],locks:{},seen:[]};
  return {active:false,snapshot:()=>archive,restore(s){
   archive=s?.v?s:{v:1,kept:legacyVictories(),locks:{},seen:[]}
  }}
 }
 const places=u.war||(u.along&&u.lines?warPlaces(u):[]);
 const targets=[...Object.entries(DISTRICTS).map(([district,d])=>{const f=u.forts?.find(f=>f.id===d.base);return {id:d.base,kind:'base',district,x:f?.x,z:f?.z,label:'Base'}}),...places,...INFORMANTS.map(q=>({...q}))];
 const byId=new Map(targets.map(t=>[t.id,t])),of=Object.fromEntries(Object.keys(DISTRICTS).map(d=>[d,targets.filter(t=>t.district===d)]));
 let kept=new Set(),locks={},seen=new Set(),look=0;              // districts freed under the earlier rule stay free; a mission under way keeps its force
 const done=id=>{const t=byId.get(id);return !!t&&claimed((t.kind==='base'?'fort:':'war:')+id)};
 const main=d=>claimed('mission:'+DISTRICTS[d].main);
 const free=d=>d==='baths'||!!of[d]&&(kept.has(d)||main(d)&&of[d].every(t=>!KINDS[t.kind].required||done(t.id)));
 // how much of the army's grip is left, 1 to 0, without the main mission
 function left(d){
  if(!of[d]||free(d))return 0;
  let all=0,now=0;for(const t of of[d]){const w=KINDS[t.kind].weight;all+=w;if(!done(t.id))now+=w}
  return now/all
 }
 const chapterOf=id=>Object.keys(DISTRICTS).find(d=>DISTRICTS[d].main===id);
 const api={
  active:true,scan:picketRecon(g),targets,free,left,done,main,get:id=>byId.get(id),list:d=>of[d]||[],
  // soldiers in the street against the planned number
  density(d){if(!of[d])return 0;if(free(d))return 0;return (THIN+(DENSE-THIN)*left(d))*(main(d)?WON:1)},
  // The army still has a place of this kind here. Where it never had one, that service comes from the next district until this one is free
  works(kind,d){
   if(!of[d]||free(d))return false;
   if(kind==='tower'&&g.city.subsurfaceHijack?.blackoutActive?.(d))return false;
   const list=of[d].filter(t=>t.kind===kind||t.kind==='base'&&BASE_ROLE[t.id]===kind);
   return !list.length||list.some(t=>!done(t.id))
  },
  // A piece of street is the army's as long as the outpost nearest to it stands
  holds(q,d){
   if(!of[d]||free(d))return false;
   let best=null,m=1e18;for(const t of of[d])if(t.kind==='outpost'){const l=(t.x-q.x)**2+(t.z-q.z)**2;if(l<m){m=l;best=t}}
   return !best||!done(best.id)
  },
  // Soldiers of the main mission against the authored number: 2 with everything standing, 1 when all is dealt with.
  // Fixed when the mission begins (lock), so that a save or a visit outside does not change who is in there
  // A hosted replay uses its authored posts, even with an old 2x replay lock.
  // The surrounding occupation and the selected difficulty still apply.
  force(chapter){
   if(g.replayId===chapter)return 1;
   const d=chapterOf(chapter);return locks[chapter]??(d?1+left(d):1)
  },
  lock(chapter){locks[chapter]=api.force(chapter);return locks[chapter]},
  unlock(chapter){delete locks[chapter]},
  take(id){
   const t=byId.get(id);if(!t||t.kind==='base'||done(id))return false;
   const {kind,district,label}=t;
   g.city.progression.award('war:'+id,{district,...REWARD[kind]});
   g.bus.emit('city:target',{id,kind,district,label,left:left(district)});
   g.ui?.toast?.(label+' · '+KINDS[kind].gain,'good');g.city.requestSave?.();return true
  },
  // What is on his map: base and outposts always, the rest once he has been near it or a neighbour has told him
  known:id=>{const t=byId.get(id);return !!t&&(!!KINDS[t.kind].required||seen.has(id)||done(id))},
  know(id){if(byId.has(id))seen.add(id)},
  reveal(d){for(const t of of[d]||[])seen.add(t.id);g.city.requestSave?.()},
  update(dt){
   if((look-=dt)>0)return;look=1;const p=g.player?.pos;if(!p||onLineFloor(u,p))return;
   for(const t of targets)if(t.kind!=='informant'&&!seen.has(t.id)&&(t.x-p.x)**2+(t.z-p.z)**2<95**2){
    seen.add(t.id);if(!KINDS[t.kind].required&&!done(t.id)&&!free(t.district))g.ui?.toast?.(t.label+' · Marked on the map')}
  },
  progress(d){
   const list=of[d]||[],n=k=>{const a=list.filter(t=>t.kind===k);return {all:a.length,done:a.filter(t=>done(t.id)).length}};
   // Keep changing street strength separate from the force committed to a chapter.
   const remaining=left(d),lockedForce=locks[DISTRICTS[d].main];
   return {free:free(d),main:main(d),left:remaining,lockedForce,kinds:Object.fromEntries(Object.keys(KINDS).map(k=>[k,n(k)]).filter(([,v])=>v.all))}
  },
  // tests: the whole war of a district at once
  win(d){for(const t of of[d])g.city.progression.award((t.kind==='base'?'fort:':'war:')+t.id,{});g.city.progression.award('mission:'+DISTRICTS[d].main,{})},
  snapshot:()=>({v:1,kept:[...kept],locks:{...locks},seen:[...seen]}),
  restore(s){
   locks={};kept=new Set();seen=new Set((s?.seen||[]).filter(id=>byId.has(id)));
   if(s?.v){for(const d of s.kept||[])if(of[d])kept.add(d);for(const [k,v] of Object.entries(s.locks||{}))if(chapterOf(k)&&v>=1&&v<=2)locks[k]=v;return}
   // a save from before this rule: what was won stays won
   kept=new Set(legacyVictories())
  }
 };
 return api
}
