// Everything drawn: tilework, title lettering, icons and the loading-screen woodcut. All generated here, no assets.
export const C={ink:'#15110f',paper:'#f4ead8',tile:'#1c8f93',cobalt:'#1f3f86',red:'#d1402b',saffron:'#f0a92c',ice:'#d8eeea'};
const uri=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const poly=(n,r1,r2,cx,cy,rot=0)=>Array.from({length:n*2},(_,i)=>{const a=rot+i*Math.PI/n,r=i%2?r2:r1;return(cx+r*Math.cos(a)).toFixed(2)+','+(cy+r*Math.sin(a)).toFixed(2)}).join(' ');
// Star-and-cross tiling, as on the Chreli Abano facade.
function tile(ground,star,rim,heart){const S=48,st=(x,y)=>`<polygon points="${poly(8,24,18.4,x,y)}" fill="${rim}"/><polygon points="${poly(8,20.6,15.6,x,y)}" fill="${star}"/><polygon points="${poly(8,11,6.2,x,y,Math.PI/8)}" fill="${rim}"/><circle cx="${x}" cy="${y}" r="3.6" fill="${heart}"/>`;
 const d=`<polygon points="${poly(4,8,3.4,0,0)}" fill="${rim}"/>`;
 return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 48 48"><rect width="48" height="48" fill="${ground}"/>${st(24,24)}${[[0,0],[48,0],[0,48],[48,48]].map(([x,y])=>`<g transform="translate(${x} ${y})">${d}</g>`).join('')}</svg>`)}
export const starPoints=(r=10,c=12)=>poly(8,r,r*.68,c,c);
export function installTiles(){const s=document.documentElement.style;
 s.setProperty('--tile',tile(C.cobalt,C.tile,C.ice,C.saffron));s.setProperty('--tile-red',tile('#5a1712',C.red,C.paper,C.saffron));}

// --- Title lettering. Monoline strokes: x-height 0..100, stroke 20. Mkhedruli bowls and the Latin arches share one radius.
const BOWL='M10 36a26 26 0 0 1 52 0v28a26 26 0 0 1-52 0z';
const G={
 'თ':[122,BOWL+'M62 38a25 26 0 0 1 50 0v10q0 26-15 46'],
 'ბ':[72,BOWL+'M36 12q9-19-3-32q-11-12-12-28'],
 'ი':[72,'M21 99q-11-22-11-46v-17a26 26 0 0 1 52 0v17q0 24-11 46'],
 'ლ':[128,'M46 62V29a18 19 0 0 0-36 0v9c0 36 26 50 54 60q38 12 42 38M46 29a18 19 0 0 1 36 0v33M82 29a18 19 0 0 1 36 0v14q0 18-15 36M22 126q14-20 42-28'],
 'წ':[72,'M10 40v-56a18 19 0 0 1 36 0v9M46-13q3-19 23-22M10 36v28a26 26 0 0 0 52 0v-28a26 26 0 0 0-52 0'],
 'ყ':[72,'M62 0v106a26 26 0 0 1-52 0v-14M25 3q-15 15-15 36a24 25 0 0 0 25 25q15 0 27-9'],
 'ა':[72,'M23-10q1 15 19 25q20 11 20 37v12a26 26 0 0 1-52 0q0-14 4-28'],
 W:[116,'M10 0v63a24 27 0 0 0 48 0V12M58 63a24 27 0 0 0 48 0V0'],
 A:[76,'M10 100V56Q10 24 38 8Q66 24 66 56V100M10 70H66'],
 R:[74,'M10 100V10H36a25 25 0 0 1 0 50H10M38 58L64 100'],
 M:[116,'M10 100V37a24 27 0 0 1 48 0V88M58 37a24 27 0 0 1 48 0V100'],
 T:[72,'M0 10H72M36 10V100'],E:[64,'M64 10H10V90H64M10 50H54'],' ':[34,'']};
// Rippled water-line cuts in the lower part of the letters: the woodcut touch, and warm water rising.
function ripples(w,top,bottom){let d='';const n=6;for(let i=0;i<n;i++){const y=bottom-4-i*9.5,t=3.4-i*.52;let p=`M-20 ${y}`;for(let x=-20;x<w+20;x+=36)p+=`q9 -5 18 0t18 0`;d+=`<path d="${p}" stroke="#000" stroke-width="${t.toFixed(2)}" fill="none"/>`}return d}
let uid=0;
export function lettering(str,{ascent=0,descent=0,label=str,lang='en',gap=9}={}){if([...str].some(c=>!G[c]))return null;
 let x=0,p='';for(const c of str){const[w,d]=G[c];if(d)p+=`<path transform="translate(${x} 0)" d="${d}"/>`;x+=w+gap}x-=gap;const id='cut'+uid++;
 return`<svg class="lettering" role="img" lang="${lang}" aria-label="${label}" viewBox="0 ${-ascent} ${x} ${100+ascent+descent}"><mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="${-ascent-10}" width="${x+40}" height="${ascent+descent+130}"><rect x="-20" y="${-ascent-10}" width="${x+40}" height="${ascent+descent+130}" fill="#fff"/>${ripples(x,0,100)}</mask><g mask="url(#${id})" fill="none" stroke="currentColor" stroke-width="20" stroke-linejoin="miter" stroke-miterlimit="6">${p}</g></svg>`}

// --- Icons, 24 px grid, currentColor.
const I={
 bell:'<path d="M12 2a2 2 0 0 0-2 2C6.500 5 5 8 5 12v4l-2 3h18l-2-3v-4c0-4-1.500-7-5-8a2 2 0 0 0-2-2zM9 20a3 3 0 0 0 6 0z"/>',
 bellcut:'<path d="M12 2a2 2 0 0 0-2 2C6.500 5 5 8 5 12v4l-2 3h18l-2-3v-4c0-4-1.500-7-5-8a2 2 0 0 0-2-2zM9 20a3 3 0 0 0 6 0z" opacity=".45"/><path d="M3 4l18 16" stroke="currentColor" stroke-width="3"/>',
 medkit:'<path d="M3 7h5V4h8v3h5v13H3zM10 7h4V6h-4zm.5 3v2.500H8v3h2.500V18h3v-2.500H16v-3h-2.500V10z" fill-rule="evenodd"/>',
 rock:'<path d="M3 16l3-8 7-3 7 5 1 7-5 3H6z"/><path d="M8 10l4 3 5-2M12 13l-1 5" stroke="#15110f" stroke-width="1.400" fill="none"/>',
 grenade:'<path d="M9 7h5V4h5v2h-3v2.500a7 7 0 1 1-7 0z"/><circle cx="6" cy="5" r="2.200" fill="none" stroke="currentColor" stroke-width="1.600"/>',
 rifleman:'<path d="M3 13l12-5 6-1v3l-5 1-2 5h-3l1-4-6 2-2 3H2z"/>',
 heavy:'<path d="M12 2l9 3v6c0 6-4 9-9 11-5-2-9-5-9-11V5z"/>',
 sniper:'<path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" fill-rule="evenodd"/><path d="M12 1v7M12 16v7M1 12h7M16 12h7" stroke="currentColor" stroke-width="2"/>',
 officer:`<polygon points="${poly(5,11,4.6,12,12.5,-Math.PI/2)}"/>`,
 eye:'<path d="M1 12C5 5 19 5 23 12 19 19 5 19 1 12zm11-4.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z" fill-rule="evenodd"/>',
 grass:'<path d="M12 22C12 14 11 8 8 2c0 7 0 12 1 20zM15 22c-1-6 0-11 5-16-2 6-3 10-2 16zM6 22C6 16 4 12 1 9c1 5 1 9 2 13z"/>',
 lock:'<path d="M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0z" fill-rule="evenodd"/>',
 star:`<polygon points="${starPoints(11,12)}"/>`};
export const icon=(n,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${I[n]||I.rifleman}</svg>`;
// One health segment: a pointed bath-house arch.
export const ARCH='M1 30V13Q1 6 10 1Q19 6 19 13V30Z';
// Facade head: tile spandrels around a pointed arch. The opening is the panel's ink colour.
export const facadeHead=()=>`<svg class="arch" viewBox="0 0 480 104" preserveAspectRatio="none" aria-hidden="true"><path d="M0 104V100C0 46 132 46 240 4C348 46 480 46 480 100V104Z" fill="#15110f"/><path d="M0 105V100C0 46 132 46 240 4C348 46 480 46 480 100V105" fill="none" stroke="#f4ead8" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M12 104C12 58 136 58 240 18C344 58 468 58 468 104" fill="none" stroke="#f0a92c" stroke-width="1.500" vector-effect="non-scaling-stroke"/></svg>`;

const dome=(x,y,r,c,k)=>{const id='d'+uid++,ht=r*.92;let m='';for(let i=1;i<=6;i++){const e=r*i/6.6;m+=`<path d="M${x} ${y-ht}A${e} ${ht} 0 0 1 ${x+e} ${y}" fill="none" stroke="${k}" stroke-width="${(1.5+i*.75).toFixed(1)}"/>`}for(let i=1;i<6;i++)m+=`<path d="M${x-r} ${y-ht*i/6}q${r} ${r*.16} ${r*2} 0" fill="none" stroke="${k}" stroke-width="2.200"/>`;
  return`<clipPath id="${id}"><path d="M${x-r} ${y}A${r} ${ht} 0 0 1 ${x+r} ${y}Z"/></clipPath><path d="M${x-r-12} ${y+400}V${y}H${x-r}A${r} ${ht} 0 0 1 ${x+r} ${y}H${x+r+12}V${y+400}Z" fill="${c}" stroke="${C.ink}" stroke-width="6"/><g clip-path="url(#${id})">${m}</g><path d="M${x-r*.17} ${y-ht+4}v${-r*.2}h${r*.34}v${r*.2}z" fill="${C.paper}" stroke="${C.ink}" stroke-width="5"/><path d="M${x-r*.2} ${y-ht-r*.2}q${r*.2} ${-r*.18} ${r*.4} 0z" fill="${C.ink}"/>`};
// Panel foot: the bath roofs in outline, for the menu and pause panels.
export const domesArt=()=>`<svg viewBox="0 0 480 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g transform="translate(0 8)">${dome(66,118,50,'#7c2a1d',C.ink)+dome(414,116,54,'#7c2a1d',C.ink)+dome(158,136,66,C.red,C.ink)+dome(314,140,76,C.red,C.ink)}</g></svg>`;

// --- Loading poster: sun, Narikala, bath domes, river.
export function poster(){const W=1600,H=900;let s='';const ray=[];
 for(let i=0;i<44;i++){const a=i/44*Math.PI*2,b=.028+(i%2)*.018,r=i%2?1500:1500;ray.push(`M1090 400L${(1090+r*Math.cos(a-b)).toFixed(0)} ${(400+r*Math.sin(a-b)).toFixed(0)}L${(1090+r*Math.cos(a+b)).toFixed(0)} ${(400+r*Math.sin(a+b)).toFixed(0)}Z`)}
 s+=`<rect width="${W}" height="${H}" fill="#0f6b70"/><path d="${ray.join('')}" fill="#167d80"/><circle cx="1090" cy="400" r="196" fill="${C.saffron}"/><circle cx="1090" cy="400" r="214" fill="none" stroke="${C.saffron}" stroke-width="5"/>`;
 let cut='';for(let i=0;i<9;i++){const y=452+i*(9+i*1.6);let p=`M880 ${y}`;for(let k=0;k<7;k++)p+='q15 -8 30 0t30 0';cut+=`<path d="${p}" stroke-width="${2.5+i*.8}"/>`}s+=`<clipPath id="sun"><circle cx="1090" cy="400" r="198"/></clipPath><g clip-path="url(#sun)" stroke="#0f6b70" fill="none">${cut}</g>`;
 // fortress ridge
 const wall=(x0,y0,x1,y1)=>{const n=Math.round(Math.hypot(x1-x0,y1-y0)/22);let d=`M${x0} ${y0+200}V${y0}`;for(let i=0;i<n;i++){const X=x0+(x1-x0)*i/n,Y=y0+(y1-y0)*i/n,w=(x1-x0)/n;d+=`L${X} ${Y}V${Y-13}H${X+w*.55}V${Y}H${X+w}`}return d+`L${x1} ${y1+200}Z`};
 s+=`<g fill="#3b1a18"><path d="M0 520C160 380 300 330 470 330C640 330 760 450 920 560C1060 640 1300 640 1600 560V900H0Z"/><path d="${wall(60,410,300,318)}"/><path d="${wall(300,312,560,318)}"/><path d="M176 430V262h13v-12h13v12h15v-12h13v12h13v168zM470 420V250h13v-12h14v12h16v-12h14v12h13v170z"/></g>`;
 s+=`<g fill="${C.red}"><path d="M352 330V262h84v68z"/><path d="M372 264V214h44v50z"/><path d="M364 216L394 150L424 216Z"/></g><path d="M394 150V126M386 134h16M382 262v-34M394 262v-34M406 262v-34M366 330v-46M422 330v-46" stroke="#3b1a18" stroke-width="4"/>`;
 let hill='';for(let i=0;i<22;i++){const x=30+i*42,y=560+Math.sin(i*1.7)*26;hill+=`M${x} ${y}q40 ${30+i%5*8} 34 ${70+i%4*14}`}s+=`<path d="${hill}" stroke="#6d2c22" stroke-width="4" fill="none"/>`;
 // domes, back to front
 s+=dome(980,650,74,'#b0452f',C.ink)+dome(1180,640,86,'#b0452f',C.ink)+dome(1420,650,96,'#b0452f',C.ink)+dome(1060,740,120,C.red,C.ink)+dome(1330,750,142,C.red,C.ink)+dome(1580,750,110,C.red,C.ink);
 let st='';for(const[x,y,k]of[[1060,590,1],[1330,570,1.2],[980,545,.7]])st+=`<path transform="translate(${x} ${y}) scale(${k})" d="M-6 10c-30-34 22-54-4-92c-14-22 8-44 22-52c-10 26 16 42 4 74c-8 24 6 44-6 70z"/>`;s+=`<g fill="${C.paper}">${st}</g>`;
 s+=`<path d="M0 900V690C260 640 520 700 760 770S1260 850 1600 800V900Z" fill="${C.ink}"/>`;
 let wv='';for(let i=0;i<5;i++)wv+=`<path d="M${420+i*150} ${806+i*17}q30-10 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0" fill="none" stroke="#1c8f93" stroke-width="${4-i*.4}"/>`;s+=wv;
 return`<svg class="poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`}
