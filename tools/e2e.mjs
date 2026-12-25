// Real clicks and keys through the menu with the live loop. node tools/e2e.mjs [url]
import {createRequire} from 'module';import {spawn} from 'child_process';const {chromium}=createRequire(import.meta.url)('playwright');
let sv,url=process.argv[2];if(!url){sv=spawn('python3',['-m','http.server','8123','-b','127.0.0.1'],{cwd:import.meta.dirname+'/..',stdio:'ignore'});await new Promise(r=>setTimeout(r,800));url='http://127.0.0.1:8123/index.html'}
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:640,height:360}});
p.on('pageerror',e=>console.log('[pageerror]',e.message));p.on('console',m=>m.type()==='error'&&console.log('[error]',m.text().slice(0,300)));p.on('response',r=>r.status()>=400&&console.log(r.status(),r.url()));
const st=()=>p.evaluate(()=>({s:__game.state,pos:__game.player.pos.toArray().map(v=>+v.toFixed(1)),q:__game.settings.quality,lock:__game.input.locked,err:__game.errors}));
const wait=s=>p.waitForFunction(s=>window.__game?.state===s,s,{timeout:60000});
try{const t=Date.now();await p.goto(url);await wait('menu');await p.evaluate(()=>{__game.settings.quality='low'});console.log('menu after',Date.now()-t,'ms');await p.getByText('Start the mission').first().click();await p.waitForTimeout(600);await p.getByText('Rebel',{exact:true}).first().click();await p.waitForTimeout(800);
 if((await st()).s==='menu'){console.log('buttons:',await p.locator('button:visible').allInnerTexts())}
 await wait('intro');console.log('intro ok');for(let i=0;i<40&&(await st()).s==='intro';i++){await p.keyboard.press('Enter');await p.waitForTimeout(700)}await wait('playing');console.log('playing',JSON.stringify(await st()));
 await p.keyboard.down('KeyW');await p.waitForTimeout(6000);await p.keyboard.up('KeyW');console.log('walked',JSON.stringify(await st()));await p.keyboard.press('KeyP');await p.waitForTimeout(800);console.log('paused',(await st()).s)}catch(e){console.log('FAIL',e.message.slice(0,400),JSON.stringify(await st().catch(()=>0)))}
await b.close();sv?.kill();process.exit(0)
