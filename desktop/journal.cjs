const fs=require('node:fs'),path=require('node:path');
module.exports=(app,ipcMain)=>{
 // Always relative to this profile, including isolated developer runs. One rolling file.
 let busy=false,pending=null;
 ipcMain.on('play:log',async(e,data)=>{
  if(!e.senderFrame?.url.startsWith('app://game/')||typeof data!=='string'||data.length>1800000)return;
  pending=data;if(busy)return;busy=true;
  const dest=path.join(app.getPath('userData'),'play-log.json');
  try{while(pending!==null){
   const s=pending;pending=null;JSON.parse(s);
   await fs.promises.writeFile(dest+'.tmp',s);
   await fs.promises.rename(dest+'.tmp',dest);
  }}catch(err){console.warn('Local play log:',err.message)}finally{busy=false}
 });
};
