import {replayPrefix,replaySlot} from '../core/replay-storage.js';
// Best results per mission and difficulty, and the replay goals (named in the mission's data, tested here), kept between visits. Unreadable or old data counts as none.
import {missions} from '../missions/index.js';import {moveOld,OLD_MISSION} from './saves.js';
const OLD='warm-water-results-1',RANKS='CBAS',DIFFS=['story','rebel','partisan'];
export const FLAGS=[['ghost','Never detected'],['noAlarm','No alarm'],['takedowns','Takedowns only']];
// goal id -> reached? s: stats, d: difficulty, g: the goal's own data
const TEST={ghost:s=>!s.detected,noAlarm:s=>!s.alarms,takedowns:s=>s.takedownsOnly,everyone:s=>s.captivesTotal>0&&s.captives>=s.captivesTotal&&s.intel>=s.intelTotal,
 fast:(s,d,g)=>s.time<g.under,papers:s=>s.intelTotal>0&&s.intel>=s.intelTotal,harmless:s=>!s.kills,oneMan:s=>!s.others,noFall:s=>!s.falls,partisan:(s,d)=>d==='partisan'};
const empty=()=>({v:1,best:{},goals:{}}),goalsOf=id=>missions.find(m=>m.id===id)?.goals||[];
export function createResults(ctx,{replayId,survey=true}={}){
 // The title can inspect a different layout without migrating legacy scores.
 const scope=replayId?replaySlot(replayId,survey):replayPrefix;
 const PREFIX=scope+'warm-water-results:';
 let D={};const cur=()=>replayId||ctx.replayId||ctx.mission.id;
 function load(id=cur()){if(D[id])return D[id];const d=D[id]=empty();let r=null;try{r=JSON.parse(localStorage.getItem(PREFIX+id))}catch{/* none */}if(r?.v!==1)return d;
  for(const q of DIFFS){const b=r.best?.[q];if(!b||!RANKS.includes(b.rank)||b.rank?.length!==1||!Number.isFinite(b.time))continue;d.best[q]={rank:b.rank,time:b.time};for(const[f]of FLAGS)d.best[q][f]=b[f]===true}
  for(const g of goalsOf(id))if(r.goals?.[g.id]===true)d.goals[g.id]=true;return d}
 const save=id=>{try{localStorage.setItem(PREFIX+id,JSON.stringify(D[id]))}catch{/* storage blocked: kept for this visit */}};
 const wipe=id=>{D[id]=empty();try{localStorage.removeItem(PREFIX+id)}catch{/* fine */}};
 const migrate=()=>{if(!scope)moveOld(OLD,PREFIX+OLD_MISSION,r=>r?.v===1?r:null);D={}};migrate();
 // id: a mission, default the current one
 return{get key(){return PREFIX+cur()},migrate,goals:id=>goalsOf(id||cur()),best:(d,id)=>load(id).best[d]||null,goal:(g,id)=>!!load(id).goals[g],
  get any(){return missions.some(m=>{const d=load(m.id);return Object.keys(d.best).length+Object.keys(d.goals).length>0})},
  // Called once when the mission is won. Returns what is new, for the result screen.
  record(diff,s){const id=cur(),d=load(),b=d.best[diff],now={ghost:!s.detected,noAlarm:!s.alarms,takedowns:!!s.takedownsOnly},out={rank:!b||RANKS.indexOf(s.rank)>RANKS.indexOf(b.rank),time:!b||s.time<b.time,goals:[]};
   const n=d.best[diff]={rank:out.rank?s.rank:b.rank,time:out.time?s.time:b.time};for(const[f]of FLAGS)n[f]=now[f]||!!b?.[f];
   for(const g of goalsOf(id))if(!d.goals[g.id]&&TEST[g.id]?.(s,diff,g)){d.goals[g.id]=true;out.goals.push(g.id)}save(id);return out},
  clear(all=false){for(const m of missions)if(all||m.id===cur())wipe(m.id)},
  reload(){D={}}}}
