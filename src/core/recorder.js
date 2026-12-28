// F8 records the composited game (including HTML HUD) with the game mixer.
// No microphone, desktop capture, system loopback or external encoder.
export function installRecorder(ctx){
 const clips=window.desktop?.clips;
 if(!clips||ctx.recorder)return;
 let session=null,messageTimer;
 // Keep status readable over pause and end screens as well as in gameplay.
 const badge=document.createElement('div');
 Object.assign(badge.style,{position:'fixed',right:'1.5vw',bottom:'9vh',maxWidth:'80vw',overflowWrap:'anywhere',pointerEvents:'none',zIndex:'1000',padding:'7px 12px',background:'#140f0ee0',color:'#fff6dd',borderLeft:'3px solid #da6349',font:'600 14px system-ui'});
 badge.hidden=true;
 document.body.append(badge);
 function status(text,delay=0){
  clearTimeout(messageTimer);
  badge.textContent=text;
  badge.hidden=false;
  if(delay)messageTimer=setTimeout(()=>{badge.hidden=true},delay);
 }
 function announce(){ctx.bus.emit('recording',{recording:ctx.recorder.recording})}
 function stop(s){
  if(!s||s.stopping)return;
  s.stopping=true;
  clearTimeout(s.timer);
  status('Saving recording…');
  if(s.rec?.state==='recording')s.rec.stop();
  announce();
 }
 function fail(s,e){
  s.error=e;
  console.warn('Recording',e);
  stop(s);
 }
 async function finish(s){
  clearTimeout(s.timer);
  if(s.tap)s.volume.disconnect(s.tap);
  s.stream?.getTracks().forEach(track=>track.stop());
  await s.writes;
  let file=null;
  try{if(s.id)file=await clips.end(s.id)}
  catch(e){fail(s,e)}
  session=null;
  if(file&&!s.error){
   ctx.recorder.lastFile=file;
   status('Saved to '+file,7000);
  }else status(file?'Recording interrupted. Partial clip in Videos / Warm Water':'Could not save recording. Check Videos folder and free space.',6500);
  announce();
 }
 async function start(){
  if(!['paused','playing','intro'].includes(ctx.state))return status('Start a mission to record',3000);
  const s=session={queued:0,writes:Promise.resolve()};
  status('Starting recording…');
  try{
   s.stream=await navigator.mediaDevices.getDisplayMedia({
    video:{frameRate:{max:30},width:{max:1280},height:{max:720}},audio:false
   });
   const mix=ctx.audio.mixer;
   if(!mix)throw Error('Game mixer unavailable');
   s.volume=mix.volume;
   s.tap=mix.ac.createMediaStreamDestination();
   s.volume.connect(s.tap);
   s.stream.addTrack(s.tap.stream.getAudioTracks()[0]);
   const mimeType=['video/webm;codecs=vp8,opus','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));
   const rec=s.rec=new MediaRecorder(s.stream,{mimeType,videoBitsPerSecond:4200000,audioBitsPerSecond:128000});
   s.id=await clips.begin();
   if(s.stopping)return finish(s);
   rec.ondataavailable=({data})=>{
    if(!data.size||s.error)return;
    s.queued+=data.size;
    if(s.queued>32*1024*1024)return fail(s,Error('Disk is too slow'));
    s.writes=s.writes.then(async()=>{
     if(s.error)return;
     const limit=4*1024*1024;
     for(let i=0;i<data.size;i+=limit)
      await clips.append(s.id,await data.slice(i,i+limit).arrayBuffer());
     s.queued-=data.size;
    }).catch(e=>fail(s,e));
   };
   rec.onerror=e=>fail(s,e.error);
   rec.onstop=()=>finish(s);
   s.stream.getVideoTracks()[0].onended=()=>stop(s);
   rec.start(500);
   status('●  REC    F8 to stop');
   announce();
  }catch(e){fail(s,e);await finish(s)}
 }
 ctx.recorder={
  lastFile:null,
  get recording(){return !!session&&!session.stopping},
  get busy(){return !!session},
  toggle:()=>session?stop(session):start(),
  openFolder:()=>clips.folder().catch(()=>status('Could not open Videos / Warm Water',4500))
 };
 // Pause menus stop propagation at document capture. F8 must run on window capture first.
 addEventListener('keydown',e=>{
  if(e.code==='F8'&&!e.repeat){e.preventDefault();ctx.recorder.toggle()}
 },{capture:true});
 ctx.bus.on('state',({state})=>{
  const s=session;
  if(!s)return;
  if(state==='menu')stop(s);
  else if(state==='dead'||state==='complete')s.timer??=setTimeout(()=>stop(s),3000);
 });
 ctx.bus.on('reset',()=>stop(session));
 addEventListener('pagehide',()=>stop(session));
}
