// What each file in assets/people is made of; read by mesh.mjs. at/uv/not/pick: see there. Townspeople: colour sheet = body picture left, head picture right (civil.py); hair cards have their own.
const Q={tl:[0,.5,.5,.5],tr:[.5,.5,.5,.5],bl:[0,0,.5,.5]},BODY=[0,0,.5,1],HEAD=[.5,0,.5,1],CARDS=[0,0,1,1];
// the soldier's face under his cap: Military_Male_05 without the cap triangles
const M5=[[0,0,1,.67],[0,.62,.112,1],[0,.73,.137,.9],[.12,.82,.2,1],[.2,.86,.33,1]],CAP=[[.0,.462,.157,.62],[.78,.565,1,.62],[.1,.67,.95,.77],[.112,.625,.3,.72],[.7,.625,.95,.77],[.3,.648,.345,.77],[.345,.657,.385,.77],[.385,.6625,.42,.77],[.655,.648,.7,.77],[.615,.657,.655,.77],[.58,.6625,.615,.77]];
// ---- shapes: move a vertex in rest pose. A few centimetres of difference make another man of the same face
const g=(x,s)=>Math.exp(-x*x/(2*s*s)),st=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const shaped=({jaw=1,cheek=0,nose=1,brow=0,sag=0,ears=1,neck=1})=>p=>{const y=p.y-1.565,ax=Math.abs(p.x),sx=Math.sign(p.x),front=st(.0,-.05,p.z);if(y<-.02){const k=st(1.46,1.50,p.y);p.x*=1+(neck-1)*k;p.z=.012+(p.z-.012)*(1+(neck-1)*k)}
 p.x*=1+(jaw-1)*st(.075,.015,y)*st(-.05,-.01,y);p.x+=sx*cheek*g(ax-.055,.02)*g(y-.055,.028)*front;const nz=g(p.x,.017)*g(y-.075,.022)*st(-.075,-.10,p.z);p.z-=(nose-1)*.05*nz;p.x*=1+(nose-1)*.8*nz;p.z-=brow*g(ax-.025,.02)*g(y-.122,.007)*front;
 if(sag){const k=g(ax-.045,.016)*g(y-.012,.022)*front;p.y-=sag*k;p.x+=sx*sag*.7*k}if(ax>.071&&y>.04&&y<.13&&ears!==1){p.y=1.565+.085+(y-.085)*ears;p.x+=sx*(ax-.071)*(ears-1)}};
const face=(name,shape,morph,paint,o={})=>({name,mat:'head',at:HEAD,shape:shape&&(typeof shape==='function'?shape:shaped(shape)),morph,paint,...o});
// hair on the face, measured in the head texture: s = distance from the middle line. The hair picture itself comes from the side of the head
const FACE=[[.28,.24,.72,.56]],stache=(x,y)=>{const s=Math.abs(x-.5),c=.381+.10*Math.max(0,s-.03),h=.0140-.09*Math.max(0,s-.045);return h<=0?0:st(h*1.35,h*.45,Math.abs(y-c))*st(.075,.058,s)};
const beard=(x,y)=>{const s=Math.abs(x-.5),top=s<.065?.424:.424-.45*(s-.065)-.35*Math.max(0,s-.14),lip=Math.hypot((x-.5)/.062,(y-.409)/.021);return st(top-.006,top+.012,y)*st(.535,.505,y-.08*s+.6*Math.max(0,s-.12))*st(.212,.190,s)*st(.95,1.2,lip)};
const full=(x,y)=>{const s=Math.abs(x-.5);return Math.max(beard(x,y),stache(x,y),st(.016,.007,Math.abs(s-.070))*st(.366,.380,y)*st(.47,.45,y))};
const onFace=(f,name,mask,th,keep,split,to)=>({...f,name,uv:FACE,not:null,paint:null,keep,shell:{mask,th,split,box:FACE[0],to}});
const OLD={AU_11_NasolabialDeepener:.35},ELDER={nose:1.10,sag:.003,ears:1.08},eye=p=>g(p.x-.033,.013)*g(p.y-1.668,.010)*st(-.05,-.07,p.z);
// beaten: one eye shut, swollen and dark. bruise: a cheekbone
const puffed=p=>{shaped(ELDER)(p);p.z-=.0095*eye(p)},eyeP=p=>{const d=Math.min(1,1.25*g(p.x-.034,.015)*g(p.y-1.664,.012)*st(-.03,-.06,p.z));return[1-.50*d,1-.72*d,1-.50*d]},bruise=p=>{const d=g(p.x+.050,.013)*g(p.y-1.640,.011)*st(-.02,-.05,p.z);return[1-.38*d,1-.55*d,1-.34*d]};
const elder=face('elder',ELDER,OLD),beaten=face('beaten',puffed,{...OLD,AK_10_EyeBlinkRight:.96},eyeP),WORN={jaw:.95,cheek:-.006,nose:1.12,sag:.002,brow:.002,neck:.95},worn=face('worn',WORN,{...OLD,AK_01_BrowDownLeft:.2,AK_02_BrowDownRight:.2},bruise),old=face('old',{jaw:1.04,cheek:.004,nose:1.14,sag:.004,ears:1.08},OLD);
// sleeve below the elbow -> bare forearm, wearing the skin of the neck (measured round the arm)
const SLEEVES=[[0,.43,.30,.845],[.70,.43,1,.845]],forearm=p=>{const s=Math.sign(p.x),cx=.19*s,cz=.008,y=p.y,r=y>1.0?.041+.003*g(y-1.06,.03):.041+(.029-.041)*st(1.0,.90,y),x=p.x-cx,z=p.z-cz,l=Math.hypot(x,z)||1,k=Math.min(1.15,r*(1+.10*Math.abs(z)/l)/l);p.x=cx+x*k;p.z=cz+z*k};
const arm=p=>{const s=Math.sign(p.x),a=Math.abs(Math.atan2(p.z-.008,(p.x-.19*s)*s));return[.30+a*.12,.66-(p.y-.88)*.42]};
// a woman's trousers or skirt with shoes, so that a long skirt from the kit can take their place
const LOW=(x,y,p)=>p.y<.55||(y>.52&&(x<.335||x>.675)),low=(o={})=>({name:'lower',mat:'body',at:BODY,pick:LOW,...o}),up=(o={})=>({name:'upper',mat:'body',at:BODY,pick:(x,y,p)=>!LOW(x,y,p),...o});
const TAIL=(x,y)=>y>.62&&x>.215&&Math.hypot(x-.263,y-.935)>.105&&(y>.86||x<.28||x>.72)&&!(y<.80&&x>.28&&x<.72),short=()=>up({name:'short',pick:(x,y,p)=>!LOW(x,y,p)&&(p.y>.90||Math.abs(p.x)>.12&&(x<.335||x>.665))}),cards={name:'hair',mat:'opacity',at:CARDS,keep:2};
const set=(src,parts,o={})=>({src:src+'_facial.fbx',blink:true,lods:[1,.42,.13],parts,...o}),whole={name:'body',mat:'body',at:BODY};
// ---- officers (officers.py paints them): `mix` moves the face towards another man's, the way the pictures are grafted
const ell=(x,y)=>1-st(.75,1.05,Math.hypot((x-.5)/.185,(y-.335)/.175)),mixed=(src,k)=>[src+'_facial.fbx',(x,y)=>x<.36&&y>.6?0:k*ell(x,y)],man5={uv:M5,not:CAP},own=(name,sh,mo,mix,o={})=>face(name,sh,mo,null,{at:CARDS,mix,...o}),goatee=(x,y)=>{const s=Math.abs(x-.5);return Math.max(stache(x,y),beard(x,y)*st(.105,.075,s),st(.018,.008,Math.abs(s-.066))*st(.372,.386,y)*st(.47,.45,y))};
const HANDS=(x,y,p)=>Math.abs(p.x)>.14&&p.y<.93&&y>.80&&(x<.25||x>.75),LEGS=(x,y)=>y<.44&&(x<.305||x>.695),hands=(name,paint)=>({name,mat:'body',at:CARDS,pick:(x,y,p)=>HANDS(x,y,p)&&y>.845,paint});
const lyutov=own('head',{jaw:1.10,cheek:.004,nose:1.06,brow:.003,neck:1.04},{AU_11_NasolabialDeepener:.3,AK_01_BrowDownLeft:.25,AK_02_BrowDownRight:.25},mixed('Military_Male_05',.8)),ostrovoy=own('head',{jaw:1.09,cheek:.005,nose:.95},{},mixed('Male_Adult_03',.8));
const vazha=own('head',{...WORN,jaw:1.0,nose:1.14},{...OLD,AK_01_BrowDownLeft:.2,AK_02_BrowDownRight:.2},mixed('Gardener_Male_01',.7),{paint:bruise});
export const BODIES={
 vazha:set('Male_Adult_03',[vazha,{...onFace(vazha,'stache',stache,.0078,.5,2,[.04,.10,.22,.30]),mix:vazha.mix}]),
 officer:set('Male_Adult_03',[{name:'body',mat:'body',at:CARDS,pick:(x,y,p)=>!LEGS(x,y)&&!(HANDS(x,y,p)&&y>.845)&&(p.y>.985||Math.abs(p.x)>.14&&p.y>.6&&(x<.29||x>.71))},{name:'legs',mat:'body',at:CARDS,pick:(x,y,p)=>LEGS(x,y)&&p.y>.33},hands('hands'),hands('gloves',()=>[.20,.17,.15])]),
 belsky:set('Male_Adult_14',[own('head',{jaw:.93,cheek:-.004,nose:1.05,sag:.003},{AU_11_NasolabialDeepener:.3},mixed('Military_Male_01',.55))]),
 lyutov:set('Male_Adult_03',[lyutov,{...onFace(lyutov,'goatee',goatee,.0055,.6,2,[.04,.10,.22,.30]),mix:lyutov.mix}]),
 vetrov:set('Military_Male_05',[own('head',{jaw:.90,cheek:-.007,nose:1.10,neck:.95,ears:1.08},{},mixed('Male_Adult_06',.6),man5)]),
 ostrovoy:set('Male_Adult_14',[ostrovoy,{...onFace(ostrovoy,'stache',stache,.0045,.5,2,[.05,.20,.20,.36]),mix:ostrovoy.mix}]),
 sedov:set('Military_Male_05',[own('head',{jaw:1.04,cheek:.002,nose:1.12,sag:.003},{AU_11_NasolabialDeepener:.3},mixed('Male_Adult_14',.8),man5)]),
 lieutenant:set('Military_Male_05',[own('head',{jaw:.99,cheek:.002},{},mixed('Military_Male_01',.6),man5)]),
 kruchin:set('Military_Male_05',[own('head',{jaw:1.13,cheek:.004,nose:1.12,brow:.004,neck:1.06},{AK_01_BrowDownLeft:.35,AK_02_BrowDownRight:.35},mixed('Gardener_Male_01',.6),man5),{name:'cap',mat:'head',at:CARDS,uv:[...CAP,[.17,.67,1,1]],pick:(x,y,p)=>p.y>1.66}]),
 nco:set('Military_Male_01',[{name:'body',mat:'body',at:Q.tl},{name:'equipment',mat:'equipment',at:[.5,.25,.5,.25]}]),
 rifleman:{src:'Military_Male_01_facial.fbx',parts:[{name:'body',mat:'body',at:Q.tl},{name:'head',mat:'head',at:Q.tr},{name:'helmet',mat:'helmet',at:Q.bl},{name:'equipment',mat:'equipment',at:[.5,.25,.5,.25]}]},
 man:set('Military_Male_05',[face('head',{jaw:.97,nose:1.03},{},null,{uv:M5,not:CAP})]),
 otar:set('Male_Adult_03',[whole,elder,beaten,onFace(elder,'elderStache',stache,.0072,.5,2,[.04,.10,.22,.30]),onFace(beaten,'beatenStache',stache,.0072,.5,2,[.04,.10,.22,.30]),cards]),
 luka:set('Male_Adult_06',[whole,face('head',{jaw:.97,cheek:-.003}),cards]),
 gia:set('Male_Adult_14',[{...whole,name:'trunk',not:SLEEVES},{...whole,name:'sleeves',uv:SLEEVES},{...whole,name:'rolled',uv:SLEEVES,pick:(x,y,p)=>p.y>1.075},{...whole,name:'forearm',at:HEAD,uv:SLEEVES,pick:(x,y,p)=>p.y<=1.095,shape:forearm,to:arm},
  face('head'),worn,old,...[worn,old].map(f=>onFace(f,f.name+'Stache',stache,.0072,.5,2,[.05,.20,.20,.36]))]),
 gela:set('Gardener_Male_01',[whole,face('head'),cards]),
 boy:set('Male_Child_01',[whole,face('head')]),
 nanuli:set('Female_Adult_09',[up(),short(),low(),face('head',{cheek:-.002,nose:1.06,sag:.002},{AU_11_NasolabialDeepener:.3}),cards]),
 zaira:set('Female_Adult_02',[up({pick:(x,y,p)=>!LOW(x,y,p)&&y<.87}),face('head',{jaw:1.05,cheek:.003},{},null,{pick:(x,y)=>!TAIL(x,y)}),face('tail',null,{},null,{pick:TAIL}),cards]),
 maro:set('Business_Female_03',[up(),low(),face('head',{nose:1.03}),cards]),
 eteri:set('Business_Female_02',[short(),face('head',{cheek:-.002,sag:.002},{AU_11_NasolabialDeepener:.3}),cards]),
 tako:set('Female_Adult_07',[whole,face('head'),cards]),
};
