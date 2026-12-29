// The three ways beside the avenue in the running game: W held down, the mouse turned to the next corner, both directions, one teleport to the first step only.
// node tools/gpu.mjs tools/test-side-routes.mjs [walk|look|all] [hour]     writes shots/side-routes/<route>-<n>.jpg (on the way) and views-<n>.jpg (chosen places)
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const [only,hour='13']=process.argv.slice(2);
const SPOTS=[   // name, standing at x z, looking at X Z, how far up, floor (or the ground)
 ['1 gate from the avenue',-487,-214,-487.5,-230,1],['1 gate from the far pavement',-497,-204,-487.5,-230,2],['1 in the yard',-486,-231.5,-493,-240,1],['1 passage mouth',-496.6,-238.7,-503,-237,0],['1 lane behind',-519,-241,-530,-238,.3],['1 from the garden',-545,-254,-534,-238,.5],
 ['2 stair street from the avenue',-612,-291,-627,-285.5,1.5],['2 along the pavement',-619.5,-298,-626,-286,1],['2 from the yard gate',-699,-344,-702,-330,1.5],['2 tower in the yard',-701.5,-319,-697,-314,2.5],['2 bridge',-633,-291,-635.2,-303,-.6,18.57],['2 roofs west',-667,-323.5,-690,-317,-.4,19.73],
 ['3 gate from the side street',-630,-378,-641,-375.7,.8],['3 tower in the yard',-647,-374,-662,-374,2.6],['3 roofs north',-709,-391,-711,-420,-.6,25.89],['3 down to the square',-697,-518,-740,-560,-1.5,30.23],['3 tower from the side street',-684,-536,-690,-522,3.5],['3 from the avenue',-735,-480,-717,-450,8]
];
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'side',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const {sheets,...r}=await p.evaluate(async([only,__spots,hour])=>{const g=__game;if(!g.ready)return {errors:[...g.errors,"not started"]};const V=(...a)=>new g.THREE.Vector3(...a),P=g.player,I=g.input,W=g.world,S=W.uptown.sideRoutes,out={walks:{}},sheets={};if(!S)return {errors:g.errors,missing:true};
 P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);g.city.weather.advance((hour-g.city.weather.hour+24)%24);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;if(!g.weapons.holstered)I.tap('holster');g.step(.4);
 const quiet=t=>{const q=g.render;g.render=()=>{};g.step(t,1/60);g.render=q};
 const sheet=(name,n)=>{const c=document.createElement('canvas');c.width=1920;c.height=Math.ceil(n/3)*360;const x=c.getContext('2d');let k=0;return {add(text){for(let i=0;i<9;i++){W.update(.016,.016);g.render(1/60)}x.drawImage(g.renderer.domElement,k%3*640,Math.floor(k/3)*360,640,360);x.fillStyle='#000a';x.fillRect(k%3*640,Math.floor(k/3)*360,260,20);x.fillStyle='#fff';x.font='14px sans-serif';x.fillText(text,k%3*640+5,Math.floor(k/3)*360+15);k++},save(){sheets[name]=c.toDataURL('image/jpeg',.88).split(',')[1]}}};
 const aim=(x,y,z)=>{const e=P.eye();P.yaw=Math.atan2(-(x-e.x),-(z-e.z));P.pitch=Math.atan2(y-e.y,Math.hypot(x-e.x,z-e.z))};
 if(only!=='look')for(const [id,path] of Object.entries(S.paths))for(const back of [false,true]){
  const way=back?path.slice().reverse():path,[x,z]=way[0],len=way.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-way[i][0],q[1]-way[i][1]),0),every=len/12;
  P.teleport(V(x,W.groundAt(x,z)+.05,z));quiet(.4);const pics=sheet(id+(back?'-back':'-there'),12);let gone=0,next=every*.3,t=0,stuck=null,high=P.pos.y,rescues=P._?.move?.rescues?.length??0,last=P.pos.clone();const health=P.health,top=[P.pos.y];
  I.set('forward',true);
  for(let i=1;i<way.length&&!stuck;i++){let left=700;while(Math.hypot(way[i][0]-P.pos.x,way[i][1]-P.pos.z)>.32){
   if(!left--){stuck={i,from:way[i-1],to:way[i],at:P.pos.toArray().map(v=>+v.toFixed(2)),mode:P.mode};break}
   const a=Math.atan2(-(way[i][0]-P.pos.x),-(way[i][1]-P.pos.z));P.yaw=a;P.pitch=-.06;quiet(1/60);t+=1/60;const d=last.distanceTo(P.pos);if(d>1.2){stuck={jumped:d,i,at:P.pos.toArray()};break}gone+=d;last.copy(P.pos);high=Math.max(high,P.pos.y);
   if(gone>=next){next+=every;I.set('forward',false);pics.add(id+' '+gone.toFixed(0)+' m  '+P.pos.x.toFixed(0)+', '+P.pos.z.toFixed(0));I.set('forward',true)}}top[i]=P.pos.y}
  I.set('forward',false);quiet(.3);pics.save();
  out.walks[id+(back?' back':'')]={stuck,metres:+gone.toFixed(1),seconds:+t.toFixed(1),up:+(high-W.groundAt(x,z)).toFixed(1),hurt:health-P.health,rescues:(P._?.move?.rescues?.length??0)-rescues,end:+Math.hypot(P.pos.x-way.at(-1)[0],P.pos.z-way.at(-1)[1]).toFixed(2)};
  // the game's own navigation climbs to the highest point (or the middle of the passage) from both ends
  if(!back){const H=(x,z)=>W.groundAt(x,z),flat=id==='yard',k=flat?5:way.reduce((b,q,i)=>top[i]>top[b]?i:b,0),mid=V(way[k][0],top[k],way[k][1]);
   (out.nav??={})[id]=[way[0],way.at(-1)].map(q=>{const L=g.nav.path(V(q[0],H(...q),q[1]),mid);return L&&L.length?+L.at(-1).distanceTo(mid).toFixed(1):null})}
 }
 if(only!=='walk'){const spots=__spots;const n=6;for(let i=0;i<spots.length;i+=n){const pics=sheet('views-'+(i/n+1),n);for(const [name,x,z,X,Z,up=0,y0] of spots.slice(i,i+n)){const y=y0??W.groundAt(x,z);P.teleport(V(x,y+.05,z));quiet(.25);aim(X,y+1.65+up,Z);g.step(.05);aim(X,y+1.65+up,Z);pics.add(name)}pics.save()}}
 return {...out,errors:g.errors,sheets}},[only,SPOTS,+hour]);
fs.mkdirSync('shots/side-routes',{recursive:true});for(const [k,v] of Object.entries(sheets||{}))fs.writeFileSync(`shots/side-routes/${k}.jpg`,Buffer.from(v,'base64'));
console.log(JSON.stringify(r,null,1));assert.deepEqual(r.errors,[]);assert.ok(!r.missing);
if(only!=='look')for(const [k,w] of Object.entries(r.walks)){assert.equal(w.stuck,null,k);assert.ok(w.end<.6&&w.hurt<=0&&!w.rescues,k)}if(only!=='look')for(const [k,v] of Object.entries(r.nav))assert.ok(v.every(d=>d!==null&&d<1.5),'soldiers cannot follow '+k);console.log('SIDE ROUTES OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,900));process.exitCode=1}finally{await close()}
