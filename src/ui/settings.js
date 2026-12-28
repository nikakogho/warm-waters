// Persisted player settings. Emits bus 'settings' whenever something changes.
// Only options the player touched are stored, so defaults (and the automatic quality step-down) never overwrite a choice.
const KEY='warm-water-settings-2',RANGE={sensitivity:[.2,3],fov:[60,100],volume:[0,1],musicVolume:[0,1],renderScale:[.5,1]},FLAGS=['invertY','subtitles','headBob','showFps','skiComfort','skiMouse','struggleHold','guide'];
export const QUALITIES=[['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']];
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
export function loadSettings(ctx){const s=read(),t=ctx.settings;t.musicVolume??=1;t.headBob??=true;t.renderScale??=1;t.showFps??=false;t.struggleHold??=false;t.guide??=true;if(window.desktop)t.quality='ultra';
 for(const k in RANGE)if(Number.isFinite(s[k]))t[k]=Math.min(RANGE[k][1],Math.max(RANGE[k][0],s[k]));
 for(const k of FLAGS)if(typeof s[k]==='boolean')t[k]=s[k];
 if(QUALITIES.some(q=>q[0]===s.quality))t.quality=s.quality;
 // The desktop app opens full screen; only undo that if the player asked for a window last time.
 if(window.desktop&&s.fullscreen===false)window.desktop.fullscreen?.(false);
 const keep=o=>{Object.assign(s,o);try{localStorage.setItem(KEY,JSON.stringify(s))}catch{/* storage blocked: settings last for this visit */}};
 return{lastDifficulty:s.lastDifficulty,save:keep,set(k,v){t[k]=v;keep({[k]:v});ctx.bus.emit('settings',t)},
  // F11 can change this behind our back, so ask the window rather than remember.
  get fullscreen(){return!!document.fullscreenElement||(!!window.desktop&&innerWidth>=screen.width-4&&innerHeight>=screen.height-4)},
  setFullscreen(on){if(window.desktop){window.desktop.fullscreen?.(on);keep({fullscreen:on})}else if(on)document.documentElement.requestFullscreen?.()?.catch?.(()=>{});else if(document.fullscreenElement)document.exitFullscreen()}}}
