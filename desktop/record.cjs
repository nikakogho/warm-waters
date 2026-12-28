// Recording never accepts a path or a desktop source from the renderer.
// Stream chunks directly to the user's Videos folder, even for long sessions.
const {app,ipcMain,shell}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
module.exports=function attachRecorder(window){
 const page=window.webContents;
 const game=frame=>!page.isDestroyed()&&frame&&frame===page.mainFrame&&frame.url.startsWith('app://game/');
 page.session.setDisplayMediaRequestHandler((req,accept)=>{
  if(game(req.frame)&&req.userGesture&&req.videoRequested&&!req.audioRequested)
   return accept({video:req.frame});
  accept(null);
 });
 const directory=()=>path.join(app.getPath('videos'),'Warm Water');
 let active=null;
 // Serialise chunk writes with shutdown, including unexpected page reloads.
 let pending=Promise.resolve();
 function enqueue(task){
  const next=pending.then(task);
  pending=next.catch(()=>{});
  return next;
 }
 function receive(command,action){
  ipcMain.handle('clip:'+command,(event,...args)=>enqueue(()=>{
   if(!game(event.senderFrame))throw Error('Unknown recorder');
   return action(...args);
  }));
 }
 async function finish(){
  const clip=active;
  active=null;
  if(!clip)return;
  await clip.file.close();
  if(!clip.bytes)await fs.unlink(clip.target);
  return clip.bytes?clip.target:null;
 }
 receive('begin',async()=>{
  if(active)throw Error('Recording already open');
  const folder=directory(),id=randomUUID();
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const target=path.join(folder,'Warm Water '+stamp+' '+id.slice(0,6)+'.webm');
  await fs.mkdir(folder,{recursive:true});
  active={id,target,file:await fs.open(target,'wx'),bytes:0};
  return id;
 });
 receive('append',async(id,data)=>{
  if(!active||active.id!==id)throw Error('Recording closed');
  if(!(data instanceof ArrayBuffer)||data.byteLength>4*1024*1024)throw Error('Invalid video chunk');
  await active.file.writeFile(new Uint8Array(data));
  active.bytes+=data.byteLength;
 });
 receive('end',id=>active?.id===id?finish():null);
 receive('folder',async()=>{
  const folder=directory();
  await fs.mkdir(folder,{recursive:true});
  const problem=await shell.openPath(folder);
  if(problem)throw Error(problem);
 });
 const cleanup=()=>enqueue(finish).catch(e=>console.warn('Closing clip',e));
 page.on('did-navigate',cleanup);
 page.on('render-process-gone',cleanup);
 page.on('destroyed',cleanup);
};
