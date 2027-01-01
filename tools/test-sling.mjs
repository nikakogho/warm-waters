import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir='shots/benchmark/sling';
mkdirSync(dir,{recursive:true});
for(const mode of process.argv.slice(2).length?process.argv.slice(2):['full','compact']){
 const {p,close}=await open({page:'?mission=baths&city=1&hold=1&auto=1&survey='+Number(mode==='full'),tag:'sling',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
  const r=await p.evaluate(async()=>{
   const g=window.__game,{city:c,player:P,input:I,THREE:T}=g,{B,LINEN_GRIP}=await import('/src/actors/bones.js');
   const shots={},res=c.residents,w=res.people.find(q=>q.id==='w6'),k=res.people.find(q=>q.id==='n1');
   if(!w||!k)throw Error('Missing route '+[!!w,!!k]);
   const step=(t=1/30)=>g.step(t,1/30),draw=g.render;
   const look=(v,h=1.23)=>{const d=v.clone();d.y+=h;d.sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
   const shot=async key=>{
    for(let i=0;i<9;i++){draw.call(g,1/60);await new Promise(ok=>setTimeout(ok,45))}
    draw.call(g,1/60);shots[key]=g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
   };
   step(.4);g.render=()=>{};
   try{
    c.weather.restore({time:12});if(!g.weapons.holstered)I.tap('holster');step(.55);
    P.teleport(k.pos.clone().add(new T.Vector3(-1.65,.14,.18)));step(.4);look(k.pos);step(.3);
    const before=P.medkits,prompt=P.promptText,from=P.pos.toArray();
    await shot('donation');I.tap('interact');step(.25);
    const result={before,after:P.medkits,prompt,from,nurse:k.pos.toArray(),patient:w.pos.toArray(),errors:g.errors,shots};
    if(!res.snapshot().bandagePending)return result;
    let maxStep=0,previous=w.pos.clone(),seen=0;
    const gap=[];
    for(let i=0;i<680;i++){
     const ctr=k.pos.clone().lerp(w.pos,.5);look(ctr);step();
     maxStep=Math.max(maxStep,previous.distanceTo(w.pos));previous.copy(w.pos);
     const cloth=w.actor?.root.getObjectByName('Ketevan sling');
     if(!seen&&i===25)await shot('approach');
     if(!cloth?.visible)continue;
     seen++;
     if(seen===24||seen===62)await shot('bind'+seen);
     if(seen>=8&&seen<=48){
      const {rig,root,scale}=k.actor;
      const hand=new T.Vector3(...LINEN_GRIP).applyQuaternion(new T.Quaternion().fromArray(rig.Q,B.handL*4))
       .add(new T.Vector3().fromArray(rig.X,B.handL*3)).multiplyScalar(scale);
      gap.push(root.localToWorld(hand).distanceTo(cloth.children[0].getWorldPosition(new T.Vector3())))
     }
     if(!res.snapshot().bandagePending&&w.d>2){look(w.pos);step(.05);await shot('leaving');break}
    }
    const leaving=w.d;
    let turned=false,returned=false;
    for(let i=0;i<900;i++){
     step();maxStep=Math.max(maxStep,previous.distanceTo(w.pos));previous.copy(w.pos);
     if(w.d>w.track.length-.1)turned=true;
     if(turned&&w.dir<0&&w.d<1.4){
      look(w.pos);step(.04);await shot('return');
      returned=!!w.actor.root.getObjectByName('Ketevan sling')?.visible;
      break
     }
    }
    return {...result,maxStep,gap:Math.max(...gap),samples:gap.length,leaving,returned,pending:!!res.snapshot().bandagePending,paid:res.snapshot().helped.includes('n1')}
   }finally{g.render=draw}
  });
  for(const [k,v] of Object.entries(r.shots))writeFileSync(dir+'/'+mode+'-'+k+'.jpg',Buffer.from(v,'base64'));
  delete r.shots;console.log(mode,r);writeFileSync(dir+'/'+mode+'.json',JSON.stringify(r,null,2));
  assert.deepEqual(r.errors,[]);assert.equal(r.before-r.after,1);assert.ok(r.returned&&r.paid&&!r.pending&&r.leaving>2&&r.maxStep<.16);
  assert.ok(r.samples===41&&r.gap<.15)
 }finally{await close()}
}
