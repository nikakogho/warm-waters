// Small DOM helpers. set*() compare with the last value so per-frame calls cost nothing when nothing changed.
export function h(tag,props,...kids){const e=document.createElement(tag);
 for(const k in props||{}){const v=props[k];if(v==null||v===false)continue;
  if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}
 for(const c of kids.flat(3))if(c!=null&&c!==false)e.append(c);return e}
export const ka=(t,c='')=>h('span',{class:'ka '+c,lang:'ka'},t);
export function text(e,v){if(e._t!==v){e._t=v;e.textContent=v}}
export function cls(e,name,on){on=!!on;const c=e._c||(e._c={});if(c[name]!==on){c[name]=on;e.classList.toggle(name,on)}}
export function xf(e,v){if(e._x!==v){e._x=v;e.style.transform=v}}
export function op(e,v){v=Math.round(v*50)/50;if(e._o!==v){e._o=v;e.style.opacity=v}}
export function attr(e,k,v){const c=e._a||(e._a={});if(c[k]!==v){c[k]=v;e.setAttribute(k,v)}}
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const wrap=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
export const rem=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)||16;
// Canvas that follows its CSS size at device resolution. Returns {c,g,w,h,s}; call fit() on resize.
export function surface(cl){const c=h('canvas',{class:cl,'aria-hidden':'true'}),o={c,g:c.getContext('2d'),w:0,h:0,s:1,
 fit(w,hh){o.s=Math.min(devicePixelRatio||1,2);o.w=w;o.h=hh;c.width=Math.round(w*o.s);c.height=Math.round(hh*o.s);c.style.width=w+'px';c.style.height=hh+'px'}};return o}
