// Tests use positioning to isolate the threshold, then open with E and walk through with normal input.
export async function run(g){
 const {world:W,physics:ph,player:P,ai,input,THREE}=g,homes=W.geo.homes,br=W.breakables;
 const result=[],log=(label,pass,data='')=>result.push((pass?'ok ':'FAIL ')+label+' '+JSON.stringify(data));
 const draw=g.render,update=ai.update;
 const step=n=>{for(let j=0;j<n;j++)g.step(.008,1/60)};
 try{
  g.render=()=>{};ai.update=()=>{};
  log('address count',homes.length===5,homes.length);
  for(const h of homes){
   const label=h.id+' '+h.name;
   const furniture=br.items.filter(i=>i.id.startsWith('house-'+h.id+'-')&&i.kind==='table');
   const panes=W.glass.list.filter(p=>p.part.startsWith('glass#'+h.id+'.'));
   log(label+' furnished and glazed',h.doors.length===h.expected&&furniture.length&&panes.length,[h.doors.length,furniture.length,panes.length]);
   for(const id of h.doors){
    const d=br.doors.get(id),n=new THREE.Vector3(-d.tz,0,d.tx);
    const p=d.pos.clone().addScaledVector(n,1.25);
    const hit=ph.raycast(p.clone().add(new THREE.Vector3(0,1.2,0)),new THREE.Vector3(0,-1,0),5);
    p.y=(hit?.point.y??p.y)+.05;
    P.teleport(p);P.yaw=d.base;P.pitch=-.17;step(25);
    const prompt=P.promptText;input.set('interact',true);step(22);input.clear();step(16);
    input.set('forward',true);step(61);input.clear();
    const depth=-P.pos.clone().sub(d.pos).dot(n);
    log(id+' walk in',depth>.48&&d.open&&!ph.parts.get(d.part).on,[prompt,d.open,depth.toFixed(1)]);
    br.hurt(d.item,200);log(id+' break',d.gone&&!d.g.visible);
   }
   const table=furniture[0];br.hurt(table,200);step(35);
   log(label+' broken table and falling crockery',!table.scan.visible&&!ph.parts.get(table.part).on&&br.items.filter(i=>i.on===table&&i.broken).length===4);
   W.glass.smash(panes[0].part,panes[0].pos);
   log(label+' pane',!ph.parts.get(panes[0].part).on);
  }
  const saved=W.snapshot();W.reset();W.restore(saved);
  log('persistent damage',saved.broken.gone.every(id=>br.items.find(i=>i.id===id)?.broken)&&W.glass.mark().length===saved.panes.length);
 }finally{g.render=draw;ai.update=update;input.clear();g.startMission('rebel',{skipIntro:true})}
 return result;
}
