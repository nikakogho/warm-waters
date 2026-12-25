// Persisted player settings. Emits bus 'settings' whenever something changes.
const KEY='warm-water-settings',ALLOWED={sensitivity:[.2,3],fov:[60,100],volume:[0,1],musicVolume:[0,1]};
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
export function loadSettings(ctx){const s=read(),t=ctx.settings;t.musicVolume??=1;t.headBob??=true;
 for(const k in ALLOWED)if(Number.isFinite(s[k]))t[k]=Math.min(ALLOWED[k][1],Math.max(ALLOWED[k][0],s[k]));
 for(const k of['invertY','subtitles','headBob'])if(typeof s[k]==='boolean')t[k]=s[k];
 if(['low','medium','high'].includes(s.quality))t.quality=s.quality;
 return{lastDifficulty:s.lastDifficulty,save(extra){try{localStorage.setItem(KEY,JSON.stringify({...read(),...ctx.settings,...extra}))}catch{/* storage blocked: settings last for this visit */}},
  set(k,v){t[k]=v;this.save();ctx.bus.emit('settings',t)}}}
