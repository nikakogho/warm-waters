// node tools/compare-views.mjs reference final [--out=compare-name]
// Two --details runs automatically include close views of the portrait and
// shuttered facade. Default report remains shots/visual/compare.html.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const labels=process.argv.slice(2,4),option=process.argv[4]??'--out=compare';
assert.equal(labels.length,2);
assert.ok(process.argv.length<=5&&/^--out=[a-z0-9][a-z0-9_-]*$/i.test(option),'Expected --out=report-name');
const dir='shots/visual/';
const [a,b]=labels.map(l=>{
 assert.match(l,/^[a-z0-9_-]+$/i);
 return JSON.parse(readFileSync(dir+l+'/stats.json','utf8'))
});
for(const k of ['resolution','quality','renderScale'])assert.deepEqual(a[k],b[k],k);
const views=[
 ['street','Vehicles','Check the roof taper, glazing, wheels and grille. Look for contact shadows beneath the tires.'],
 ['neighbour','People','Look at the eyes, ears, hairline, fingers, shirt seams and overall stance.'],
 ['patrol','Weapons & HUD','Inspect the grip, the steel receiver and the negative space around the sights. Can you find ammo, health and the next objective?'],
 ['garden','Buildings','Check how windows and shutters meet the wall. Look for depth in the frame and a shadow under the sill.'],
 ['garden','Nature','Look at the shape of the canopy against the sky, the shrub edges and the grass at the walls.'],
 ['vista','City distance','Read the river and the distant blocks. Watch for repetition and floating or disconnected terrain.']
];
if(a.details&&b.details){
 // The garden remains the wider nature view. Use the oblique street shot
 // for the masonry and frame comparison when both sides have it.
 views.splice(3,1);
 views.unshift(
  ['window','Windows','Check the depth of the arched frames, the shadow under each sill and the alignment of shutters and glazing.'],
  ['portrait','Portrait','Check the hairline, eyebrows, skin tones and fabric folds close to the camera.']
 )
}
const panels=views.map(([id,name,note],i)=>{
 const [first,second]=[a,b].map(run=>run.scenes.find(s=>s.name===id));
 for(const k of ['position','rotation','fov','hud','adapter'])assert.deepEqual(first[k],second[k],id+' '+k);
 const [before,after]=labels.map(l=>{
  const src=l+'/'+id+'.png';
  assert.ok(readFileSync(dir+src).length>1000);return src
 });
 const stat=(label,value)=>'<div>'+label+'<strong>'+[first,second].map(s=>value(s)?.toLocaleString('en-US')??'—').join(' → ')+'</strong></div>';
 return `<article id="view${i}" ${i?'hidden':''}><h2>${name}</h2><p>${note}</p>
 <section><img src="${after}" alt="Updated ${name}"><img class="old" src="${before}" alt="Earlier ${name}"><i></i>
 <input aria-label="Reveal earlier view" type="range" min="0" max="100" value="50" oninput="this.parentNode.style.setProperty('--split',this.value+'%')">
 <b>Earlier</b><b>Updated</b></section>
 <footer>${stat('Draw calls',s=>s.calls)}${stat('Triangles',s=>s.triangles)}${stat('Dedicated GPU MiB',s=>s.processMiB?.dedicated)}${stat('Commit MiB',s=>s.processMiB?.commit)}${stat('CPU submit ms',s=>s.submitMs.median)}${stat('GPU batch ms/frame',s=>s.gpuBatchMsPerFrame)}</footer>
 <p><a href="${before}">Earlier PNG</a> &nbsp; <a href="${after}">Updated PNG</a></p></article>`
});
writeFileSync(dir+option.slice(6)+'.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Warm Water · Visual review</title><style>
*{box-sizing:border-box}body{background:#121718;color:#f2ebd9;font:16px/1.5 system-ui;margin:auto;width:min(1280px,96vw);padding:20px 0}
h1,h2{margin:0}p,footer,small{color:#b4c0bd}a{color:#f4ca80}button{font:inherit;border:1px solid #506360;border-radius:6px;padding:6px 13px;background:#20302e;color:inherit;cursor:pointer}button[aria-pressed=true]{background:#f4ca80;color:#172023}
nav,footer{display:flex;gap:8px;flex-wrap:wrap;margin:1rem 0}footer{justify-content:space-between;font-size:14px}
strong{color:white;display:block;font-variant-numeric:tabular-nums}section{position:relative;aspect-ratio:16/9;--split:50%;overflow:hidden}
img,input{width:100%;height:100%;position:absolute;inset:0;margin:0}input{opacity:0;cursor:ew-resize}section:focus-within{outline:2px solid #f4ca80}.old{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
i{position:absolute;left:var(--split);height:100%;border-left:2px solid white;box-shadow:0 0 5px #111}
b{pointer-events:none;position:absolute;top:6%;left:3%;background:#101514da;padding:3px 10px;border-radius:4px;font-size:13px}b+b{left:auto;right:3%}
</style><h1>Warm Water · Visual review</h1>
<small>${a.revision.slice(0,7)}${a.modified?.length?' + local edits':''} → ${b.revision.slice(0,7)}${b.modified?.length?' + local edits':''} · ${a.resolution.join(' × ')} · ${a.quality} · Drag across the image or focus it and use the arrow keys.</small>
<nav>${views.map((v,i)=>'<button aria-pressed="'+(!i)+'" onclick="show('+i+')">'+v[1]+'</button>').join('')}</nav>
${panels.join('')}
<small>Frozen scene samples. CPU submission excludes simulation and GPU completion. Memory is a process snapshot. Screenshots cannot evaluate animation or frame pacing.</small>
<script>function show(k){document.querySelectorAll('article').forEach((e,i)=>e.hidden=i!==k);document.querySelectorAll('button').forEach((e,i)=>e.setAttribute('aria-pressed',i===k))}</script></html>`)
