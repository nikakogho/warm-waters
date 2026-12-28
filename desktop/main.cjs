// Desktop shell: serves the game over an app:// scheme, full screen, on the discrete GPU.
const {app,BrowserWindow,protocol,net,ipcMain,Menu}=require('electron'),path=require('path'),{pathToFileURL}=require('url');
require('./journal.cjs')(app,ipcMain);
const root=path.join(__dirname,'..');
app.commandLine.appendSwitch('force_high_performance_gpu');app.commandLine.appendSwitch('ignore-gpu-blocklist');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
app.whenReady().then(()=>{Menu.setApplicationMenu(null);
 protocol.handle('app',async req=>{const f=path.normalize(path.join(root,decodeURIComponent(new URL(req.url).pathname)));if(!f.startsWith(root+path.sep))return new Response('',{status:403});if(new URL(req.url).pathname.startsWith('/assets/baked/')){try{await require('node:fs/promises').access(f)}catch(e){if(e.code==='ENOENT')return new Response(null,{status:204});throw e}}return net.fetch(pathToFileURL(f).toString())});
 const w=new BrowserWindow({show:!process.argv.includes('--ww-hidden'),width:1600,height:900,fullscreen:!process.argv.includes('--windowed'),backgroundColor:'#14100e',title:'Warm Water',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false}});
 require('./record.cjs')(w);
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith('app://'))e.preventDefault()});
 w.webContents.on('before-input-event',(e,i)=>{if(i.type!=='keyDown')return;if(i.key==='F11'||(i.alt&&i.key==='Enter')){w.setFullScreen(!w.isFullScreen());e.preventDefault()}if(i.key==='F12')w.webContents.toggleDevTools()});
 ipcMain.on('quit',()=>app.quit());ipcMain.on('fullscreen',(_,on)=>w.setFullScreen(!!on));const q=process.argv.find(a=>a.startsWith('--page=?'));w.loadURL('app://game/index.html'+(q?q.slice(7):''))});
app.on('window-all-closed',()=>app.quit());
