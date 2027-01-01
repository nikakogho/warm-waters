const mix=(a,b,t)=>a+(b-a)*t;
// Cut into the sealed exterior in source coordinates. Each negative half-space
// releases its polygon to the shell. The intersection is saved as glazing.
export function clip(model,planes){
 const solid=[],glass=[];
 function cut(poly,k){
  if(poly.length<3)return;
  if(k===planes.length){glass.push(poly);return}
  const f=planes[k],s=poly.map(v=>f(...v.p));
  if(s.every(t=>t<=0)){solid.push(poly);return}
  if(s.every(t=>t>=0)){cut(poly,k+1);return}
  const a=[],b=[];
  for(let i=0;i<poly.length;i++){
   const j=(i+1)%poly.length;
   (s[i]>=0?a:b).push(poly[i]);
   if((s[i]>=0)!==(s[j]>=0)){
    const q={},t=s[i]/(s[i]-s[j]);
    for(const attr of ['p','t','n'])q[attr]=poly[i][attr].map((x,h)=>mix(x,poly[j][attr][h],t));
    a.push(q);b.push(q);
   }
  }
  if(b.length>2)solid.push(b);cut(a,k+1);
 }
 for(let i=0;i<model.index.length;i+=3){
  const poly=model.index.slice(i,i+3).map(k=>model.v[k]);
  if(planes.some(f=>poly.every(v=>f(...v.p)<0)))solid.push(poly);else cut(poly,0);
 }
 return [solid,glass].map(pack);
}
function pack(polys){
 const v=[],index=[],ids=new Map();
 function id(q){
  const key=[...q.p,...q.t,...q.n].map(x=>Math.round(x*1e6)).join();
  if(!ids.has(key)){ids.set(key,v.length);v.push(q)}
  return ids.get(key);
 }
 for(const p of polys)for(let i=1;i<p.length-1;i++){
  const a=[p[0],p[i],p[i+1]].map(id);
  if(new Set(a).size===3)index.push(...a)
 }
 return {v,index};
}
