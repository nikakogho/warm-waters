const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktop',{quit:()=>ipcRenderer.send('quit'),fullscreen:on=>ipcRenderer.send('fullscreen',on),platform:process.platform});
