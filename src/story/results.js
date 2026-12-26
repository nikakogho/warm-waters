// Best results per difficulty and the replay goals, kept between visits. Unreadable or old data counts as none.
const KEY='warm-water-results-1',RANKS='CBAS',DIFFS=['story','rebel','partisan'];
export const FLAGS=[['ghost','Never detected'],['noAlarm','No alarm'],['takedowns','Takedowns only']];
const FAST=12*60;
export const GOALS=[
 {id:'ghost',name:'Nobody saw a thing',text:'Finish without being detected.',ok:s=>!s.detected},
 {id:'noAlarm',name:'Quiet wires',text:'Finish with no alarm sounded.',ok:s=>!s.alarms},
 {id:'takedowns',name:'Up close',text:'Defeat every soldier with a takedown.',ok:s=>s.takedownsOnly},
 {id:'everyone',name:'Everyone home',text:'Free all captives and find all papers.',ok:s=>s.captivesTotal>0&&s.captives>=s.captivesTotal&&s.intel>=s.intelTotal},
 {id:'fast',name:'Before breakfast',text:`Finish in under ${FAST/60} minutes.`,ok:s=>s.time<FAST},
 {id:'partisan',name:'The hard way',text:'Finish on Partisan.',ok:(s,d)=>d==='partisan'}];
const empty=()=>({v:1,best:{},goals:{}});
export function createResults(){let D=null;
 function load(){if(D)return D;D=empty();let r=null;try{r=JSON.parse(localStorage.getItem(KEY))}catch{/* none */}if(r?.v!==1)return D;
  for(const d of DIFFS){const b=r.best?.[d];if(!b||!RANKS.includes(b.rank)||b.rank?.length!==1||!Number.isFinite(b.time))continue;D.best[d]={rank:b.rank,time:b.time};for(const[f]of FLAGS)D.best[d][f]=b[f]===true}
  for(const g of GOALS)if(r.goals?.[g.id]===true)D.goals[g.id]=true;return D}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch{/* storage blocked: kept for this visit */}};
 return{key:KEY,best:d=>load().best[d]||null,goal:id=>!!load().goals[id],get any(){const d=load();return Object.keys(d.best).length+Object.keys(d.goals).length>0},
  // Called once when the mission is won. Returns what is new, for the result screen.
  record(diff,s){const d=load(),b=d.best[diff],now={ghost:!s.detected,noAlarm:!s.alarms,takedowns:!!s.takedownsOnly},out={rank:!b||RANKS.indexOf(s.rank)>RANKS.indexOf(b.rank),time:!b||s.time<b.time,goals:[]};
   const n=d.best[diff]={rank:out.rank?s.rank:b.rank,time:out.time?s.time:b.time};for(const[f]of FLAGS)n[f]=now[f]||!!b?.[f];
   for(const g of GOALS)if(!d.goals[g.id]&&g.ok(s,diff)){d.goals[g.id]=true;out.goals.push(g.id)}save();return out},
  clear(){D=empty();try{localStorage.removeItem(KEY)}catch{/* fine */}},
  reload(){D=null}}}
