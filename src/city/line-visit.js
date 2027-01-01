// No shared consumable, pass number or completion flag.
export function lineVisit(g,line,watch,train,makeCount,makeMosaic){
 const {player:p,city}=g,count={},mosaic={};
 const jobs=[
  {id:'count',label:'The Count Is Wrong',s:count,job:makeCount(g,line,watch,train,count)},
  {id:'mosaic',label:'Hold Still',s:mosaic,job:makeMosaic(g,line,watch,train,mosaic)}
 ];
 const active=()=>!!city.underLine?.active&&!g.replayId;
 const foot=()=>active()&&p.alive&&p.grounded&&p.mode==='walk'&&!p.handsBusy&&!p.carrying;
 const done=o=>!!o.s.outcome||city.progression.claimed('line:'+o.id);
 let bound=[],recent;
 function clear(){
  for(const off of bound)off?.();
  bound=[]
 }
 function bind(){
  for(const o of jobs)for(const a of o.job.actions){
   const {id,pos,text,hold}=a,radius=a.radius??1.95;
   const enabled=()=>foot()&&!done(o)&&(!a.enabled||a.enabled());
   const off=p.addInteractable({kind:'lineJob',id,pos,text,hold,radius,once:false,girth:a.girth??.18,
    enabled(){
     if(!enabled())return false;
     this.deny=a.deny?.()||null;
     return true
    },
    onUse(){
     if(!enabled()||a.deny?.()||p.pos.distanceToSquared(pos)>(radius+.15)**2)return;
     recent=o;a.use();
     if(o.s.outcome)city.progression.award('line:'+o.id,{xp:140});
     city.requestSave?.()
    }});
   bound.push(off)
  }
 }
 const reset=g.bus.on('reset',clear);
 function update(dt){
  if(active()&&!bound.length)bind();
  if(!active()&&bound.length)clear();
  for(const {job} of jobs)job.update(dt)
 }
 function locations(){
  return jobs.map(({id,label,job})=>{
   const pos=job.target()?.pos||job.home;
   return {id:'line-'+id,label,x:pos.x,y:pos.y,z:pos.z,status:job.status(),summary:job.summary()}
  })
 }
 function target(){
  if(!active())return null;
  let best,nearest=Infinity;
  for(const o of jobs){
   if(done(o))continue;
   const t=o.job.target();
   if(!t?.pos)continue;
   let distance=p.pos.distanceTo(t.pos);
   if(o===recent||o.s.started||o.s.read)distance-=12;
   if(distance<nearest){
    nearest=distance;
    const {x,y,z}=t.pos;
    best={x,y,z,label:t.label,prompt:t.prompt}
   }
  }
  return best||null
 }
 return {count:jobs[0].job,mosaic:jobs[1].job,update,target,get locations(){return locations()},
  snapshot(){return Object.fromEntries(jobs.map(o=>[o.id,o.job.snapshot()]))},
  restore(data){recent=null;for(const o of jobs)o.job.restore(data?.[o.id])},
  dispose(){clear();reset?.();for(const o of jobs)o.job.dispose?.()}}
}
