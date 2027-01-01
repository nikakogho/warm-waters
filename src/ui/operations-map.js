import {KINDS,DISTRICTS} from '../city/war-plan.js';
import {HINT} from '../city/depot-plan.js';
// A second reading of the live campaign, with no parallel ownership or timer state.
const effects={
 depot:'Stops new truck loads. Troops already aboard keep moving.',
 radio:'Delays the military response to a pursuit.',
 barracks:'Cuts the number of replacements per stop in half.',
 prison:'Capture to share intelligence with all districts.',
 fuel:'Slows military traffic throughout the city.'
};
const HOW={
 outpost:'Scout the red phone with B. Clear the post and change the flag.',informant:'Talk alone, gun away.'
};
// Repeat only what was already heard on the line. A dispatch is historical,
// not a live estimate of survivors or a new discovery on the map.
function outpostHint(city,id){
 const posts=city.warOutposts;
 if(!posts)return HOW.outpost;
 const state=posts.state?.(id);
 const sent=posts.posts?.find(f=>f.id===id)?.men?.some(m=>m.now&&m.now!==id&&city.war.known(m.now));
 const line=state?.muted?'Line cut. ':state?.called?'Call made. ':'';
 if(!sent&&!line)return HOW.outpost;
 return (sent?'Sent backup. ':'')+line+(line?'Clear the post and change the flag.':'Scout the red phone with B.')
}
const NAMES={outpost:'Outpost',supply:'Supply dump',tower:'Signal mast',lockup:'Lockup',reserve:'Reserve post',informant:'Informant'};
export function operations(city,active=true,here=''){
 const out=[],war=city.war?.active?city.war:null;
 for(const s of city.forts?.sites||[]){
  const {x,z,id,label,district,captured,sabotaged}=s;
  if(!Number.isFinite(x)||!Number.isFinite(z))continue;
  const summary=!active?'Complete The Stairs to begin operations.':
   id==='prison'&&captured?'Couriers shared intelligence from the prison records across the city.':
   ((id!=='prison'&&!sabotaged&&!captured)?'Sabotage · ':'')+effects[id];
  const status=captured?'Captured':sabotaged?'Disabled':'Occupied';
  const count=city.forts.codes;
  let order='';
  if(active&&!captured&&s.remaining>0&&!s.musterUsed){
   if(count>0)order=' · '+count+' duty code'+(count>1?'s':'')+' · Scout blue phone with B';
   else if(city.guestbook?.coat==='worn')order=' · Blue phone · Spend coat to divert one sentry';
  }
  out.push({x,z,label,district,site:id,kind:'Base',status,
   color:captured?'#7ee5bf':sabotaged?'#ffcd73':'#ff9583',
   mark:captured?'✓':sabotaged?'×':'⚑',summary:(war&&active?'Base · ':'')+summary+order})
 }
 // The other places of each district's war (war.js), as far as the player knows them
 if(war&&active)for(const t of war.targets){
  if(t.kind==='base'||!Number.isFinite(t.x)||!war.known(t.id))continue;
  const over=war.done(t.id)||war.free(t.district);
  if(over&&t.kind==='informant')continue;
  out.push({x:t.x,z:t.z,label:t.label,district:t.district,site:t.id,kind:NAMES[t.kind],status:over?'Dealt with':NAMES[t.kind]+(KINDS[t.kind].required?' · Needed to free the district':' · Optional'),
   color:over?'#7ee5bf':KINDS[t.kind].required?'#ff9583':'#ffcd73',mark:over?'✓':KINDS[t.kind].mark,summary:over?KINDS[t.kind].gain:(t.kind==='outpost'?outpostHint(city,t.id):HOW[t.kind]||HINT[t.kind]+'.')+' '+KINDS[t.kind].gain})
 }
 for(const p of city.resistance?.locations||[]){
  const {x,z,label,district,id,summary}=p;
  if(!Number.isFinite(x)||!Number.isFinite(z))continue;
  out.push({x,z,label:id.startsWith('jam-')?'Jam · '+label:label,district,summary,incident:id,kind:'Incident',status:'Live report',color:'#7dddef',mark:'!'})
 }
 // one war after the other, his own district first; reports stay at the end
 if(war){const order=[here,...Object.keys(DISTRICTS)];out.sort((a,b)=>(a.incident?1:0)-(b.incident?1:0)||(a.incident?0:order.indexOf(a.district)-order.indexOf(b.district)))}
 return out
}

// Work only from visible operations. Prefer a remaining liberation target,
// then a known optional detour. Distance is a tie-breaker within each tier.
export function localOperation(ops,district,player,war){
 if(!war?.active||!district||war.free(district))return -1;
 let best=-1,priority=0,nearest=Infinity;
 for(let i=0;i<ops.length;i++){
  const p=ops[i];
  if(!p.site||p.district!==district||war.done(p.site))continue;
  const t=war.get(p.site);
  if(!t)continue;
  const rank=KINDS[t.kind].required?2:1,d=(p.x-player.x)**2+(p.z-player.z)**2;
  if(rank>priority||rank===priority&&d<nearest){best=i;nearest=d;priority=rank}
 }
 return best
}

// Labels use deterministic lanes. Reserve room for the selected report
// first and stagger a temporary event at the same site as a permanent flag.
export function fieldLabels(g,points,selected,view,k,u,w,h,font,hit){
 const marked=p=>p.site?selected?.site===p.site:selected?.incident===p.incident;
 const taken=[];
 g.save();g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
 g.font='bold '+.82*u+'px '+font;
 for(const p of points.slice().sort((a,b)=>Number(marked(b))-Number(marked(a)))){
  const x=(p.x-view.x)*k,y=(p.z-view.z)*k;
  if(Math.abs(x)>w/2||Math.abs(y)>h/2)continue;
  // with every district's places on the map, names only where he is looking
  if(!marked(p)&&!p.incident&&points.length>12&&selected?.district&&p.district!==selected.district)continue;
  const active=marked(p),width=Math.min(w*.37,g.measureText(p.label).width+1.55*u);
  const side=x<0?-1:1;
  let cx,cy;
  find:for(const dy of [0,-2,2,-4,4,-6,6])for(const sign of [side,-side]){
   const a=x+sign*(width/2+2*u),b=y+dy*u;
   if(Math.abs(a)+width/2>w/2-u||Math.abs(b)>h/2-u)continue;
   if(taken.some(([tx,ty,tw])=>Math.abs(a-tx)<(tw+width)/2+u*.4&&Math.abs(b-ty)<1.92*u))continue;
   cx=a;cy=b;break find
  }
  if(cx==null)continue;
  hit?.(p,cx,cy,width,1.56*u);
  taken.push([cx,cy,width]);
  g.strokeStyle=active?'#fff4dc':p.color;g.lineWidth=u*(active?.15:.08);
  g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.stroke();
  g.beginPath();g.roundRect(cx-width/2,cy-.78*u,width,1.56*u,u*.22);
  g.fillStyle=active?'#f5edd8':'#101f23';g.fill();g.stroke();
  g.fillStyle=active?'#141c21':p.color;g.fillText(p.label,cx,cy,width-.6*u)
 }
 g.restore()
}
