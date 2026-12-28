const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktop',{
 quit:()=>ipcRenderer.send('quit'),fullscreen:on=>ipcRenderer.send('fullscreen',on),platform:process.platform,
 journal:data=>ipcRenderer.send('play:log',data),
 clips:{
  begin:()=>ipcRenderer.invoke('clip:begin'),
  append:(id,data)=>ipcRenderer.invoke('clip:append',id,data),
  end:id=>ipcRenderer.invoke('clip:end',id),
  folder:()=>ipcRenderer.invoke('clip:folder')
 }
});
