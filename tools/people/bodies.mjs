// What each file in assets/people is made of; read by mesh.mjs. at/uv/not: see there. The atlas layout must match tex.py.
const Q={tl:[0,.5,.5,.5],tr:[.5,.5,.5,.5],bl:[0,0,.5,.5],br:[.5,0,.5,.5]};
// ---- shared texture layout of the Rocketbox male bodies and heads (boxes in the source texture, y down)
const LEGS=[[0,0,.305,.45],[.7,0,1,.45]],TOP=[[.3,0,.7,.845],[.35,.84,.65,.92]],SLEEVE=[[0,.455,.3,.72],[0,.72,.25,.855],[.7,.455,1,.72],[.75,.72,1,.855]];
const BOOTS=[[.25,.725,.305,.86],[.695,.725,.75,.86],[.235,.86,.4,.94],[.213,.94,.4,1],[.6,.86,.765,.94],[.6,.94,.787,1]],HANDS=[[0,.855,.235,.94],[0,.94,.213,1],[.765,.855,1,.94],[.787,.94,1,1]];
const HEAD=[[0,0,1,.67],[0,.62,.112,1],[0,.73,.137,.9],[.12,.82,.2,1],[.2,.86,.33,1]],CAP=[[.0,.462,.157,.62],[.78,.565,1,.62],[.1,.67,.95,.77],[.112,.625,.3,.72],[.7,.625,.95,.77],[.3,.648,.345,.77],[.345,.657,.385,.77],[.385,.6625,.42,.77],[.655,.648,.7,.77],[.615,.657,.655,.77],[.58,.6625,.615,.77]];
// ---- shapes: move a vertex in rest pose. A few centimetres of difference make another man of the same face
const g=(x,s)=>Math.exp(-x*x/(2*s*s)),st=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const shaped=({jaw=1,cheek=0,nose=1,brow=0,sag=0,ears=1,neck=1})=>p=>{const y=p.y-1.565,ax=Math.abs(p.x),sx=Math.sign(p.x),front=st(.0,-.05,p.z);if(y<-.02){const k=st(1.46,1.50,p.y);p.x*=1+(neck-1)*k;p.z=.012+(p.z-.012)*(1+(neck-1)*k)}
 p.x*=1+(jaw-1)*st(.075,.015,y)*st(-.05,-.01,y);p.x+=sx*cheek*g(ax-.055,.02)*g(y-.055,.028)*front;const nz=g(p.x,.017)*g(y-.075,.022)*st(-.075,-.10,p.z);p.z-=(nose-1)*.05*nz;p.x*=1+(nose-1)*.8*nz;p.z-=brow*g(ax-.025,.02)*g(y-.122,.007)*front;
 if(sag){const k=g(ax-.045,.016)*g(y-.012,.022)*front;p.y-=sag*k;p.x+=sx*sag*.7*k}if(ax>.071&&y>.04&&y<.13&&ears!==1){p.y=1.565+.085+(y-.085)*ears;p.x+=sx*(ax-.071)*(ears-1)}};
const face=(name,at,shape,morph,paint)=>({name,mat:'head',at,uv:HEAD,not:CAP,shape:shaped(shape),morph,paint});
// hair on the face, measured in the head texture: s = distance from the middle line. The hair picture itself comes from the side of the head
const FACE=[[.28,.24,.72,.56]],stache=(x,y)=>{const s=Math.abs(x-.5),c=.381+.10*Math.max(0,s-.03),h=.0140-.09*Math.max(0,s-.045);return h<=0?0:st(h*1.35,h*.45,Math.abs(y-c))*st(.075,.058,s)};
const beard=(x,y)=>{const s=Math.abs(x-.5),top=s<.065?.424:.424-.45*(s-.065)-.35*Math.max(0,s-.14),lip=Math.hypot((x-.5)/.062,(y-.409)/.021);return st(top-.006,top+.012,y)*st(.535,.505,y-.08*s+.6*Math.max(0,s-.12))*st(.212,.190,s)*st(.95,1.2,lip)};
const full=(x,y)=>{const s=Math.abs(x-.5);return Math.max(beard(x,y),stache(x,y),st(.016,.007,Math.abs(s-.070))*st(.366,.380,y)*st(.47,.45,y))};
const onFace=(f,name,mask,th,keep,split)=>({...f,name:f.name+name,uv:FACE,not:null,paint:null,keep,shell:{mask,th,split,box:FACE[0],to:[.06,.17,.30,.34]}});
const S={plain:{},youth:{jaw:.92,cheek:-.005,nose:.95,neck:.90},broad:{jaw:1.07,cheek:.004,nose:1.10,brow:.002,neck:1.05},elder:{jaw:.98,cheek:-.003,nose:1.18,sag:.004,brow:.0015,ears:1.10},stout:{jaw:1.10,cheek:.007,nose:1.14,sag:.006,ears:1.06,neck:1.10},worn:{jaw:.93,cheek:-.007,nose:1.12,sag:.002,brow:.003,ears:1.08,neck:.94}};
const OLD={AU_11_NasolabialDeepener:.35},puffed=p=>{shaped(S.elder)(p);const d=g(p.x-.033,.013)*g(p.y-1.668,.010)*st(-.05,-.07,p.z);p.z-=.0095*d};
// beaten: one eye shut and dark. bruise: a cheekbone
const eyeP=p=>{const d=Math.min(1,1.25*g(p.x-.034,.015)*g(p.y-1.664,.012)*st(-.03,-.06,p.z));return[1-.50*d,1-.72*d,1-.50*d]},bruise=p=>{const d=g(p.x+.050,.013)*g(p.y-1.640,.011)*st(-.02,-.05,p.z);return[1-.38*d,1-.55*d,1-.34*d]};
const F={plain:face('plain',Q.tr,S.plain),youth:face('youth',Q.tr,S.youth,{AK_03_BrowInnerUp:.25}),broad:face('broad',Q.tr,S.broad),elder:face('elder',Q.br,S.elder,OLD),beaten:{...face('beaten',Q.br,S.elder,{...OLD,AK_10_EyeBlinkRight:.96},eyeP),shape:puffed},stout:face('stout',Q.br,S.stout,{...OLD,AK_44_MouthSmileLeft:.18,AK_45_MouthSmileRight:.18}),worn:face('worn',Q.br,S.worn,{...OLD,AK_01_BrowDownLeft:.2,AK_02_BrowDownRight:.2},bruise)};
// thick curly hair: the scalp pushed out in lumps
const lump=(p,f)=>Math.sin(p.x*f+1.3*Math.sin(p.y*f*.7))*Math.sin(p.y*f+1.1*Math.sin(p.z*f*.8))*Math.sin(p.z*f+p.x*f*.6),mop={...F.youth,name:'mop',uv:[[0,0,1,.46]],not:null,keep:1.3,shell:{split:1,box:[0,0,1,1],to:(x,y)=>[x<.5?x*.70:1-(1-x)*.70,.03+y*.75],mask:(x,y)=>{const s=Math.abs(x-.5);return st(.43,.36,y+.10*(s<.2?0:s-.2))*(s<.14?st(.135,.115,y):s<.20?st(.20,.15,y-.9*(s-.14)):s<.30?st(.33,.29,y):1)},th:(x,y,p)=>.014+.010*lump(p,170)}};
// sleeve below the elbow -> bare forearm
const forearm=p=>{const s=Math.sign(p.x),t=st(1.10,1.06,p.y);if(!t)return;const cx=.19*s,cz=.008,y=p.y,r=y>1.0?.041+.003*g(y-1.06,.03):.041+(.029-.041)*st(1.0,.90,y),x=p.x-cx,z=p.z-cz,l=Math.hypot(x,z)||1,k=1+(Math.min(1,r*(1+.10*Math.abs(z)/l)/l)-1)*t;p.x=cx+x*k;p.z=cz+z*k};
export const BODIES={
 rifleman:{src:'Military_Male_01_facial.fbx',parts:[{name:'body',mat:'body',at:Q.tl},{name:'head',mat:'head',at:Q.tr},{name:'helmet',mat:'helmet',at:Q.bl},{name:'equipment',mat:'equipment',at:[.5,.25,.5,.25]}]},
 // Townsmen. The plain man under Military_Male_05 without his cap: body tl jacket / bl shirt with bare forearms (same shape), head tr young / br old.
 man:{src:'Military_Male_05_facial.fbx',blink:true,lods:[1,.42,.13],parts:[
  {name:'top',mat:'body',at:Q.tl,uv:TOP},{name:'sleeves',mat:'body',at:Q.tl,uv:SLEEVE},{name:'legs',mat:'body',at:Q.tl,uv:LEGS},{name:'boots',mat:'body',at:Q.tl,uv:BOOTS,keep:.7},{name:'hands',mat:'body',at:Q.tl,uv:HANDS},
  {name:'shirt',mat:'body',at:Q.bl,uv:TOP},{name:'rolled',mat:'body',at:Q.bl,uv:SLEEVE,shape:forearm},{name:'slacks',mat:'body',at:Q.bl,uv:LEGS},{name:'shoes',mat:'body',at:Q.bl,uv:BOOTS,keep:.7},
  ...Object.values(F),mop,onFace(F.broad,'Beard',full,.0085,1,1),...['elder','beaten','stout','worn'].map(n=>onFace(F[n],'Stache',stache,.0072,.5,2))]},
};
