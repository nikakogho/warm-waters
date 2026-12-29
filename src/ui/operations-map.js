// A second reading of the live campaign, with no parallel ownership or timer state.
const effects={
 depot:'Stops new truck loads. Troops already aboard keep moving.',
 radio:'Delays the military response to a pursuit.',
 barracks:'Cuts the number of replacements per stop in half.',
 prison:'Capture to share intelligence with all districts.',
 fuel:'Slows military traffic throughout the city.'
};
export function operations(city,active=true){
 const out=[];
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
  out.push({x,z,label,district,site:id,kind:'Outpost',status,
   color:captured?'#7ee5bf':sabotaged?'#ffcd73':'#ff9583',
   mark:captured?'✓':sabotaged?'×':'⚑',summary:summary+order})
 }
 for(const p of city.resistance?.locations||[]){
  const {x,z,label,district,id,summary}=p;
  if(!Number.isFinite(x)||!Number.isFinite(z))continue;
  out.push({x,z,label:id.startsWith('jam-')?'Jam · '+label:label,district,summary,incident:id,kind:'Incident',status:'Live report',color:'#7dddef',mark:'!'})
 }
 return out
}

// Labels use deterministic lanes. Reserve room for the selected report
// first and stagger a temporary event at the same site as a permanent flag.
export function fieldLabels(g,points,selected,view,k,u,w,h,font){
 const marked=p=>p.site?selected?.site===p.site:selected?.incident===p.incident;
 const taken=[];
 g.save();g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
 g.font='bold '+.82*u+'px '+font;
 for(const p of points.slice().sort((a,b)=>Number(marked(b))-Number(marked(a)))){
  const x=(p.x-view.x)*k,y=(p.z-view.z)*k;
  if(Math.abs(x)>w/2||Math.abs(y)>h/2)continue;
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
  taken.push([cx,cy,width]);
  g.strokeStyle=active?'#fff4dc':p.color;g.lineWidth=u*(active?.15:.08);
  g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.stroke();
  g.beginPath();g.roundRect(cx-width/2,cy-.78*u,width,1.56*u,u*.22);
  g.fillStyle=active?'#f5edd8':'#101f23';g.fill();g.stroke();
  g.fillStyle=active?'#141c21':p.color;g.fillText(p.label,cx,cy,width-.6*u)
 }
 g.restore()
}
