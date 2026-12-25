// The score. All phrases are written for this game: drone or walking bass, parallel fifths, 1-4-5 chords, cadences closing to a unison or bare fifth.
// Degrees: 0 = D3, 7 = octave above. Chords are [top,middle,bass].
import {BRIGHT,CENTS} from './scale.js';
const n=(a,b,v)=>[a,b,v];
export const WARM=[n([4,0,0],3,'o'),n([5,3,0],2,'a'),n([4,2,0],1,'a'),n([3,1,-1],3,'o'),n([4,3,0],3,'e'),n([6,4,-1],2,'a'),n([5,3,-2],1,'a'),n([4,2,0],2,'o'),n([3,1,-1],1,'o'),n([2,0,-1],2,'u'),n([1,0,-1],1,'u'),n([0,0,0],3,'o')];
export const RIDGE=[n([7,4,0],3,'a'),n([8,4,1],1,'e'),n([7,4,0],2,'a'),n([6,3,-1],3,'o'),n([7,4,0],3,'a'),n([5,2,-2],2,'o'),n([6,3,-1],1,'a'),n([4,1,-3],3,'o'),n([3,1,-1],2,'u'),n([3,0,-1],1,'u'),n([4,0,0],3,'o')];
const HUSH=[n([4,3,0],4,'m'),n([4,2,0],2,'m'),n([3,1,-1],4,'u'),n([2,1,-1],2,'u'),n([1,0,-1],3,'m'),n([0,0,0],5,'m')];
const HUSH2=[n([null,0,0],3,'m'),n([null,2,0],3,'u'),n([4,3,0],4,'u'),n([3,1,-1],2,'u'),n([4,0,-3],3,'m'),n([4,0,0],5,'m')];
const SWELL=[[n([null,3,0],5,'m'),n([4,3,0],5,'u'),n([5,3,0],5,'u'),n([4,3,-1],5,'m')],[n([null,0,-1],5,'m'),n([3,1,-1],5,'u'),n([4,3,-1],5,'u'),n([4,3,0],5,'m')]];
// Combat calls: 5/8 split 3+2
const CALL=[[n([4,3,0],3,'e'),n([4,2,0],2,'a'),n([3,1,-1],5,'o'),n([4,3,0],3,'e'),n([6,4,-1],2,'a'),n([7,4,0],5,'a')],[n([7,4,0],3,'a'),n([8,5,1],2,'e'),n([7,4,0],3,'a'),n([6,3,-1],2,'o'),n([4,1,-3],3,'a'),n([3,1,-1],2,'e'),n([4,0,0],5,'o')]];
const FEAST=[n([4,2,0],3,'a'),n([5,3,1],1,'e'),n([4,2,0],2,'a'),n([6,4,-1],3,'o'),n([5,3,1],3,'a'),n([7,4,0],6,'a'),n([8,4,1],3,'e'),n([7,3,-1],3,'a'),n([4,1,-1],2,'o'),n([3,1,-1],1,'e'),n([4,0,0],6,'o')];
const FEAST2=[n([7,4,0],3,'a'),n([9,4,2],3,'a'),n([8,4,1],3,'e'),n([6,3,-1],3,'o'),n([7,3,0],2,'a'),n([5,3,1],1,'a'),n([4,2,-2],3,'o'),n([3,1,-1],3,'e'),n([0,0,0],3,'o')];
const strum=(m,t,c,v,mute,gap=.014)=>c.forEach((d,i)=>m.pluck(d,t+i*gap,v*(1-.1*i),mute));
const line=(m,t,b,ds,v,mute)=>ds.forEach((d,i)=>{if(d!=null)m.pluck(d,t+i*b,v*(i%3?.8:1),mute)});
const hits=(m,t,b,s,v=1)=>{for(let i=0;i<s.length;i++){const c=s[i];if(c==='D')m.drum('doli_dum',t+i*b,v);else if(c==='t')m.drum('doli_tek',t+i*b,v*.8);else if(c==='e')m.drum('doli_edge',t+i*b,v*.7);else if(c==='r'){m.drum('doli_tek',t+i*b,v*.5);m.drum('doli_tek',t+(i+.5)*b,v*.7)}}};
const CALM=[[0,null,4,3,null,2],[0,null,null,4,null,null],[-1,null,3,2,null,1],[0,null,null,null,null,null],[4,null,5,4,null,3],[2,null,null,0,null,null],[-3,null,1,0,null,-1],[0,null,4,null,null,null]];
const pick=a=>a[Math.random()*a.length|0];
// beat = seconds per unit, bar = units per bar, quick = may be entered on the next unit instead of the next bar
export const MOODS={
 menu:{beat:.88,bar:3,level:1,choir:3,play(m,n,t,b){const c=n%28;if(c===0)m.choir.sing(WARM,t,b,{lead:n>0,singers:3});if(c===12)m.choir.sing(RIDGE,t,b,{singers:3});
   if(c>=8&&c<12||c>=20||n>28&&c<8){const A=[[0,4,7,9,7,4],[-1,3,6,8,6,3],[0,3,4,7,4,3],[0,4,7,null,4,null]][c%4];line(m,t,b/2,A,.5)}
   if(c===20||c===24)m.choir.sing([n3(0,0,-7,12,'m')],t,b,{vel:.4,only:[1,2]});if(c%4===0&&c>=8)m.drum('drum_low',t,.35)}},
 calm:{beat:.364,bar:6,level:.62,choir:2,play(m,n,t,b){const c=n%26;if(c<8)line(m,t,b,CALM[c],c<2?.55:.62);if(c===9)m.choir.sing(n%52<26?HUSH:HUSH2,t,b*1.5,{vel:.62});if(c===14||c===18)line(m,t,b,CALM[6],.4);if(c>=16&&c<20)line(m,t,b,CALM[(c+3)%8].map(d=>d==null?null:d+7),.32);if(c===0||c===16)m.choir.sing([n3(null,null,0,18,'m')],t,b,{vel:.34,only:[2]})}},
 tense:{beat:.364,bar:5,level:.8,choir:2,quick:true,play(m,n,t,b){const c=n%16;m.drum('drum_low',t,c%4?.35:.6);if(c%2)m.drum('drum_low',t+3*b,.28);line(m,t,b,[[0,null,0,1,null],[0,null,0,-1,null],[0,null,0,3,null],[0,null,1,0,null]][c%4],.62,true);if(c>3)hits(m,t,b,c%4===3?'..eer':'..e.e',.5);
   if(c%8===0)m.choir.sing(SWELL[(n>>3)%2],t,b*2,{vel:.62});if(c===7||c===15)m.pluck(-7,t+3*b,.6)}},
 combat:{beat:.182,bar:5,level:1,choir:3,quick:true,play(m,n,t,b){const c=n%32,I=m.intensity;hits(m,t,b,c%8===7?'Drrrr':['D.tDt','D.tDt','DetDt','D.tDr'][c%4],1);hits(m,t,b/2,'..e.e..e.e',.55);if(!(c%2))m.drum('drum_low',t,.55);if(c%16===0)m.drum('drum_low',t+3*b,.6);
   const ch=[[0,4,7],[0,4,7],[-1,3,6],[0,3,4],[0,4,7],[3,7,10],[-1,3,6],[0,4,7]][c%8];strum(m,t,ch,.8);strum(m,t+3*b,ch.slice(1),.6,false);line(m,t,b,[null,ch[0],ch[0],null,ch[0]],.75,true);
   if(c===8||c===24&&I>.35)m.choir.sing(CALL[(n>>5)%2],t,b*(c===8?1.6:1.6),{vel:.95,singers:3});if(c===0||c===16)m.choir.sing([n3(null,-7,-7,40,'u')],t,b,{vel:.6,only:[2]});if(I>.6&&c%4===2)line(m,t,b,[7,8,7,6,4],.62)}},
 victory:{beat:.205,bar:6,level:1,choir:3,scale:BRIGHT,play(m,n,t,b){const c=n%32,k=n%64>=32;hits(m,t,b,c%8===7?'Dtrrrr':c%2?'D.tDtt':'D.t.Dt',n<2?.6:.85);if(!(c%2))m.drum('drum_low',t,.45);const ch=[[0,4,7],[-1,3,6],[1,3,5],[0,4,7]][(c>>1)%4];strum(m,t,ch,.75);line(m,t,b,[null,ch[1],ch[2],ch[1],ch[2]+2,ch[2]],.55);
   if(c===2)m.choir.sing(k?FEAST2:FEAST,t,b*2,{vel:.95,singers:3});if(c===16)m.choir.sing(k?FEAST:FEAST2,t,b*2,{vel:1,singers:3});
   // a leaping falsetto line over the held chord, in the spirit of a yodelled top part
   if(c===28||c===14)m.choir.sing([11,7,9,11,7,8,9,7,11,9,8,7].map((d,i)=>n3(d,null,null,1,i%2?'o':'i')),t,b,{vel:.42,only:[0]})}}
};
function n3(a,b,c,d,v){return[[a,b,c],d,v]}
