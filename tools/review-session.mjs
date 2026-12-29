/** Run after test-play-session.mjs. All output stays in ignored shots/session. */
import {readFileSync,writeFileSync} from 'node:fs';
const out='shots/session/';
const runs=['cautious','aggressive'].map(s=>JSON.parse(readFileSync(out+s+'.json','utf8')));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pair=fn=>'<section>'+runs.map(r=>'<article>'+fn(r)+'</article>').join('')+'</section>';
const stages=['spawn','orientation','scouting','cable','descent','crossing','landing','burst','lane','cage','cage-holding','cage-after','wire','wire-holding','wire-after','outcome','stop'];
let html=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Abanotubani · Two approaches</title>
<style>body{background:#101b22;color:#fff5dc;font:16px/1.45 system-ui;margin:4vw auto;width:94%;max-width:1550px}section{display:grid;grid-template-columns:1fr 1fr;gap:2vw}article{min-width:0}img{width:100%}h2,b{color:#ffd88c}h2{text-transform:capitalize;border-top:1px solid #54636c;padding-top:20px}summary{cursor:pointer}small{color:#bacdd4}@media(max-width:720px){section{grid-template-columns:1fr}}</style>
<h1>Abanotubani · Two approaches</h1>Full-scale campaign · Rebel · Scripted controls, simulation time. Select an image for full size.`;
html+=pair(r=>'<h2>'+esc(r.style)+'</h2>'+esc(r.version||'Unversioned run')+' · '+r.end.hp+' HP · '+esc(r.end.alert)+'<p>'+esc(r.problems.join(' / ')||'Rescue and wire cut confirmed')+'</p><details><summary>Events</summary>'+r.events.map(e=>esc(e.join(' · '))).join('<br>')+'</details>');
for(const stage of stages){
 if(!runs.some(r=>r.clips.some(c=>c.label===stage)))continue;
 html+='<h2>'+stage.replaceAll('-',' ')+'</h2>'+pair(r=>{
  const c=r.clips.find(q=>q.label===stage);
  if(!c)return '<small>No frame at this stage</small>';
  const src=esc(r.style)+'-'+stage+'.jpg';
  return '<b>'+esc(r.style)+'</b> · '+c.at+' s · '+c.hp+' HP · '+esc(c.alert)+' · '+c.tags+' tags<a href="'+src+'"><img loading="lazy" src="'+src+'" alt="'+stage+'"></a>'+esc(c.prompt||'')
 });
}
writeFileSync(out+'review.html',html);
