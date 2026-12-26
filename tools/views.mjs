// node tools/views.mjs <prefix> [--views a,b] [--quality ultra] [--q "gi=0"]: real-GPU screenshots of fixed views and cutscene shots -> shots/<prefix>-<view>.png
import {_electron} from 'playwright';import fs from 'fs';import os from 'os';import path from 'path';
const A={};process.argv.slice(3).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});const pre=process.argv[2]||'v',root=path.resolve(import.meta.dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-v-'));fs.mkdirSync(root+'/shots',{recursive:true});
const F=[-10.5,-.9,-9.5],V={overlook:'spawn',sqE:[...F,9.5,-.9,-9.5],sqW:[...F,-30.5,-.9,-9.5],sqN:[...F,-10.5,-.9,-29.5],sqS:[...F,-10.5,-.9,10.5],channel:[-8.5,-4.7,-24.5,-6.5,-4.7,-23.5]},C=['river','domes','cage','church','supra','balconies'];
const app=await _electron.launch({cwd:root,args:['.','--windowed','--user-data-dir='+dir]});
try{const p=await app.firstWindow();const seen=new Set;p.on('console',m=>{const t=m.text().slice(0,1800);if((m.type()==='error'||m.type()==='warning'&&/cine|material|prop|FEEDBACK|INVALID/i.test(t))&&!seen.has(t)){seen.add(t);console.log('['+m.type()+']',t)}});p.on('pageerror',e=>console.log('[pageerror]',e.stack));
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));if(A.q)await p.goto('app://game/index.html?'+A.q);await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const js=c=>p.evaluate(`(async()=>{const g=window.__game,THREE=g.THREE;${c}})()`);
 await js(`g.hold=true;g.settings.quality='${A.quality||'ultra'}';g.startMission('story',{skipIntro:true});g.player.godMode=true;g.ai.update=()=>{};const s=document.createElement('style');s.textContent='body>*:not(canvas){display:none!important}';document.head.append(s);g.weapons.setHidden?.(false)`);
 const want=A.views?.split(',');
 for(const k in V)if(!want||want.includes(k)){const v=V[k];await js(v==='spawn'?`const s=g.world.markers.playerSpawn;g.player.teleport(s.pos.clone());g.player.yaw=s.yaw||0;g.player.pitch=-.08;g.step(.1)`:`const v=${JSON.stringify(v)},P=g.player;P.teleport(new THREE.Vector3(v[0],v[1],v[2]));g.step(.2);const e=P.eye();P.yaw=Math.atan2(-(v[3]-e.x),-(v[5]-e.z));P.pitch=-.06;g.step(.1)`);
  await js(`for(let i=0;i<90;i++)g.render(.033)`);await p.screenshot({path:`${root}/shots/${pre}-${k}.png`})}
 for(const k of C)if(!want||want.includes(k)){await js(`g.setState('menu');g.step(.1);g.cine.frame('${k}',.5);for(let i=0;i<90;i++)g.render(.033)`);await p.screenshot({path:`${root}/shots/${pre}-${k}.png`})}
 console.log('errors',await js('return g.errors'))}catch(e){console.log('FAIL',e.stack)}await app.close();try{fs.rmSync(dir,{recursive:true,force:true})}catch{}
