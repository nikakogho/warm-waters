// Character recipes. Each returns {build(kit), scale, gun, voice...}. Geometry is cached by key + LOD.
import {S,shade,mix} from './kit.js';import * as Bd from './body.js';import * as H from './head.js';import * as G from './gear.js';import {gun} from './guns.js';
const SKIN=[0xcf9772,0xc48a63,0xd8a480,0xb97f58,0xcb9068],HAIRC=[0x2a1d16,0x1c1411,0x4a3222,0x6b4a2c,0x2e2521];
const KIT={jacket:0x6e7364,trouser:0x616656,vest:0x363b30,helm:0x5a604f,boot:0x2f2721,glove:0x2f2d27,arm:0x8c3a1e};
const soldierBase=(k,d,v,o={})=>{const J=o.jacket||KIT.jacket,P=o.trouser||KIT.trouser;k.dirt=o.dirt??.85;Bd.legs(k,d,{c:P,s:S.camo,loose:o.loose??1.10,end:.18,tuck:true,cargo:1.06,fold:.0045});k.dirt*=.6;Bd.boots(k,{c:o.boot||KIT.boot,h:o.bootH||.25,thin:false,bulk:o.bulk||1,laces:0x37322a});k.dirt*=.8;Bd.torso(k,d,{c:J,s:S.camo,hem:o.hem??.87,pad:.014,fold:.0046});Bd.arms(k,d,{c:J,s:S.camo,loose:o.sleeve??1.10,fold:.0036,glove:o.glove||KIT.glove,gloveAccent:0x1c1c19,gloveTips:o.tips,armband:o.arm===0?null:KIT.arm,elbow:o.elbow,pocket:o.pocket??1.07,skin:SKIN[v%5]})};
// hats and scarves are cut for the coded head and neck: the imported skull is deeper, its collar wider
export const onHead=(k,fn,w=1.07)=>k.at(K(0,1.70*(1-1.04),.010,0,0,0,w,1.04,w+.06),fn),onNeck=(k,fn,w=1.17)=>k.at(K(0,.012,.012,0,0,0,w,1,w+.05),fn);
const bandages=k=>k.both(s=>{const F=s>0?9:16;k.loft([[.965,.0385,.044],[.935,.036,.043],[.905,.0315,.040],[.885,.029,.040],[.862,.0285,.044],[.835,.0275,.0485],[.812,.026,.050],[.800,.021,.045]].map(([y,rx,rz],i)=>({y,rx,rz,x:.19,z:.008-(y<.89?.004:0),n:2.3,ao:i===0||i===7?.6:1})),{seg:22,dy:.007,c:0xe6ddca,s:S.cloth,cap0:false,cap1:false,wf:(x,y)=>{const t=Math.max(0,Math.min(1,(.915-y)/.05));return[[F,1-t],[F+1,t]]},f:(q,t)=>{const a=.0011*Math.sin(q[1]*420+t*1.0)+.0006*Math.sin(q[1]*900-2*t);return[.19+(q[0]-.19)*(1+a*24),q[1],q[2]*(1+a*10)]}})});
const T={
 // four riflemen, one kit: bare face with ballistic glasses / balaclava / open face / scarf and sealed goggles
 rifleman(v){const i=v%4,d={sh:1.09,ch:1.06,limb:1.03};return{variants:4,gun:'rifle',scale:[1,1.02,.985,1.01][i],body:'rifleman',skin:i%2?0:1,
  // on the imported body only these are still built in code
  extras(k){k.dirt=.4;if(i===0||i===3)G.pack(k,{c:0x3b3e31,w:.24,h:.27,d:.09,z:.212});else if(i===1)G.pack(k,{c:0x3a3a2c,w:.28,h:.36,d:.13,z:.235,roll:0x4e4b36});k.dirt=0;gun(k,'rifle',{furn:0x34382e})},build(k){soldierBase(k,d,v,{elbow:i===1||i===3?0x31352b:null});const sk=SKIN[v%5],VC=[KIT.vest,0x3d3d30,0x343a31,0x3b3a2f][i];
  G.belt(k,d,{pad:.022,h:.050,s:S.molle,c:0x33352c,buckle:0x23241f});G.carrier(k,d,{c:VC,mags:i%2?'flap':'open',admin:i!==2,med:i===0?0x5a5440:shade(VC,.95)});if(i!==2)G.kneepads(k);
  G.pouch(k,d,.965,118,.030,.12,.13,.05,0x4d4f40,{bone:0,s:S.canvas});G.pouch(k,d,.97,-62,.030,.075,.10,.045,0x45483b,{bone:0,s:S.canvas});if(i===1||i===3)k.bone(0,()=>G.onBody(k,d,.955,-125,.062,()=>{k.loft([{y:-.075,rx:.045,rz:.034},{y:.055,rx:.047,rz:.036},{y:.085,rx:.020,rz:.018},{y:.105,rx:.020,rz:.018}],{seg:16,dy:.03,c:0x55583f,s:S.canvas,round0:.012})}));if(i===0||i===3)G.holster(k,0x26271f);
  G.strapOn(k,d,[[1.12,72,.058],[1.22,38,.066],[1.33,8,.062],[1.40,-22,.046],[1.448,-62,.030],[1.43,-120,.030],[1.36,-150,.050]],{c:0x35362b,r:.016,flat:.22});
  k.dirt=.25;H.head(k,{skin:sk,ears:i===2,stub:[.85,0,.5,.4][i],nose:[1,1,1.12,.95][i],jaw:[1.05,1.02,1.05,1][i],browC:HAIRC[v%5],browT:1.15,lips:i===1?0:.8});if(i===0||i===2)H.hair(k,{c:HAIRC[v%5],front:.17,cap:true});
  const SC=[0x5b5a46,0x2f3129,0x54553f,0x7a6f52][i];if(i===1)H.balaclava(k,{c:SC});G.gaiter(k,{c:i===1?0x4a4b3b:SC,s:i===1?S.knit:S.cloth,up:i===3});if(i===0||i===1)G.headset(k);if(i===0)G.eyepro(k,{c:0x17150e});if(i===3)G.eyepro(k,{sealed:true,c:0x1d140c});
  k.dirt=.4;G.helmet(k,{c:KIT.helm,goggles:i===1});if(i===0||i===3)G.pack(k,{c:0x525646,w:.24,h:.27,d:.09,z:.212});else G.pack(k,{c:0x54533f,w:.28,h:.36,d:.13,z:.235,roll:0x6e6a4b});k.dirt=0;gun(k,'rifle',{furn:0x34382e})}}},
 heavy(v){const d={sh:1.12,ch:1.14,wa:1.2,hi:1.1,limb:1.13};return{variants:1,gun:'mg',scale:1.07,build(k){soldierBase(k,d,1,{jacket:0x585d4d,trouser:0x585d4d,loose:1.14,hem:.86,glove:0x26251f,boot:KIT.boot,bootH:.27,bulk:1.16,arm:0,pocket:null});k.dirt=.45;G.heavyArmour(k,d,{c:0x4e5444,c2:0x3d4237});G.belt(k,d,{pad:.03,h:.06});for(const a of[-70,-100,70,100])G.pouch(k,d,.95,a,.034,.085,.13,.06,0x474b3d,{bone:0,s:S.canvas});
  H.head(k,{skin:SKIN[1],mask:0x1e201b});G.gaiter(k,{c:0x2c2e26,s:S.knit,up:false});G.helmet(k,{c:0x474c3f,goggles:false,strap:false,big:1.07,cover:false});G.visor(k,{c:0x40453a});k.dirt=0;
  k.bone(15,()=>k.loft([{y:1.225,rx:.071,rz:.077,x:-.215,z:.008},{y:1.23,rx:.079,rz:.085,x:-.215,z:.008},{y:1.30,rx:.081,rz:.087,x:-.215,z:.008},{y:1.305,rx:.071,rz:.077,x:-.215,z:.008}].map(r=>({...r,sharp:true})),{seg:18,c:KIT.arm,s:S.cloth,cap0:false,cap1:false}));gun(k,'mg',{furn:0x2f332a})}}},
 sniper(v){const d={sh:1.0,ch:.98,wa:.96,limb:.97};return{variants:1,gun:'long',scale:1.0,build(k){soldierBase(k,d,2,{jacket:0x63664b,trouser:0x62644a,boot:0x3a3224,glove:0x3a3a2c,tips:true});G.kneepads(k,0x3c3c2c);G.belt(k,d,{});for(const a of[-45,45])G.pouch(k,d,.97,a,.02,.07,.10,.045,0x4c5238,{bone:0});k.dirt=.3;H.head(k,{skin:SKIN[2],ears:false,lips:0,browC:HAIRC[2]});H.balaclava(k,{c:0x3c4230});G.gaiter(k,{c:0x55573c,up:false});G.hood(k,d,{});k.dirt=0;gun(k,'long',{})}}},
 officer(v){const d={sh:1.0,ch:1.0,wa:.98};const bel=v===9,kru=v===7,lap=kru?0x55595e:0x5e6455;return{variants:1,towel:bel||v===8,gun:'pistol',scale:1.0,build(k){const coat=kru?0x73777c:0x737968;k.dirt=.3;Bd.legs(k,d,{c:0x494d41,s:S.wool,loose:1,end:.20,tuck:true});Bd.boots(k,{c:0x16110e,h:.40,thin:false,laces:null,s:[.28,0,.05,0]});Bd.torso(k,d,{c:coat,s:S.wool,pad:.02,hem:.96,collar:null,fold:.0022});G.belt(k,d,{c:0x3a2618,pad:.028,s:S.leather,y:1.03,h:.05,buckle:0xb08d4f});Bd.skirt(k,d,{c:coat,s:S.wool,top:1.03,bottom:.44,flare:.10,pad:.022,split:true});
  Bd.arms(k,d,{c:coat,s:S.wool,loose:1.08,glove:0x2a1c13,armband:KIT.arm,cuffC:0x4e5344});G.crossStrap(k,d);G.holster(k);
  // shirt, tie, lapels, shoulder boards (plain)
  k.bone(2,()=>{G.onBody(k,d,1.425,0,.006,()=>k.box(.08,.10,.03,{c:0xd9d2be,s:S.cloth,b:.01}),.35);G.onBody(k,d,1.41,0,.022,()=>k.box(.026,.13,.012,{c:0x3b3f33,s:S.cloth,b:.005,taper:.8}),.35)});
  k.both(()=>k.bone(2,()=>{k.tube([[.060,1.485,-.035,.018],[.066,1.44,-.092,.024],[.046,1.36,-.142,.026],[.012,1.265,-.150,.008]],{c:lap,s:S.wool,seg:8,flat:.3,up:[0,0,1]})}));k.loft([{y:1.445,rx:.085,rf:.050,rb:.082,z:.018,ao:.7},{y:1.485,rx:.074,rf:.045,rb:.076,z:.018},{y:1.52,rx:.068,rf:.036,rb:.070,z:.018,sharp:true},{y:1.48,rx:.058,rf:.030,rb:.06,z:.018,ao:.4}],{seg:20,c:lap,s:S.wool,cap0:false,cap1:false,wf:()=>[[2,.8],[3,.2]]});
  k.loft([{y:1.46,rx:.062,rf:.054,rb:.064,z:.014},{y:1.507,rx:.0565,rf:.052,rb:.060,z:.014,sharp:true},{y:1.48,rx:.052,rf:.046,rb:.054,z:.014,ao:.5}],{seg:16,c:0xd9d2be,s:S.cloth,cap0:false,cap1:false,wf:()=>[[2,.4],[3,.6]]});
  k.both(sd=>k.bone([[sd>0?7:14,.6],[2,.4]],()=>k.at(K(.135,1.478,.006,0,0,-.30),()=>k.box(.10,.010,.05,{c:0x4d5245,s:S.wool,b:.004}))));
  H.head(k,kru?{skin:0xc99a78,old:.3,jaw:1.1,stub:.6,nose:1.15,browC:0x2e2521,browT:1.4}:{skin:0xd3a07c,old:.7,jaw:.97,stub:.08,nose:1.1,browC:0x6a5a4a,browT:.9});H.hair(k,{c:0x5a4a3c,grey:.45,front:.18,cap:true});G.peakedCap(k,{c:kru?0x62666b:0x6b7161,band:KIT.arm});if(bel)G.glasses(k);if(bel||v===8)G.towel(k);k.dirt=0;kru?gun(k,'rifle',{furn:0x34382e}):gun(k,'pistol')}}},
 // ---- neighbours -------------------------------------------------------------------------------------------
 civilian(v){const i=v%6;return[
  {scale:.985,build(k){const d={sh:1,belly:.035,wa:1.08};Bd.legs(k,d,{c:0x4b4a52,s:S.wool,cuff:1});Bd.boots(k,{c:0x3a2618,h:.14,laces:null,slip:true});Bd.torso(k,d,{c:0xd8d3c2,collar:'shirt',pad:.010});Bd.arms(k,d,{c:0xd8d3c2,end:1.10,roll:true,skin:SKIN[1]});G.waistcoat(k,d,{c:0x6a4630});H.head(k,{skin:SKIN[1],old:1,nose:1.25,browC:0x9a948a,browT:1.4});H.hair(k,{grey:.8,front:.18,cap:true});H.beard(k,{full:false,grey:.75,big:1.4});G.flatCap(k,0x5a5348)}},
  {scale:.935,build(k){const d={fem:1,sh:.90,ch:.93,wa:.92,hi:1.02,limb:.88};Bd.legs(k,d,{c:0x2b2a30,s:S.wool,end:.10});Bd.boots(k,{c:0x4a2a1c,h:.20});Bd.torso(k,d,{c:0x2f6f78,s:S.knit,collar:'roll',hem:.945,pad:.02});Bd.skirt(k,d,{c:0x8a3b3a,s:S.wool,top:1.01,bottom:.36,flare:.12,pad:.003});Bd.arms(k,d,{c:0x2f6f78,s:S.knit,skin:SKIN[2]});H.head(k,{skin:SKIN[2],fem:1,lips:1.1,nose:.9,browC:0x2a1d16});H.hair(k,{style:'tail',c:0x3a2318,front:.165})}},
  {scale:.90,build(k){const d={fem:.8,sh:.93,ch:1.05,wa:1.22,hi:1.14,belly:.03,limb:.95};Bd.legs(k,d,{c:0x3a3338,s:S.wool,end:.10});Bd.boots(k,{c:0x2a2020,h:.14,slip:true});Bd.torso(k,d,{c:0x6b4a78,s:S.knit,hem:.925,collar:'roll',pad:.022});Bd.skirt(k,d,{c:0x35405e,s:S.wool,top:1.0,bottom:.24,flare:.10,pad:.003});Bd.arms(k,d,{c:0x6b4a78,s:S.knit,skin:SKIN[4],loose:1.06});H.head(k,{skin:SKIN[4],fem:1,old:1,nose:1.1,lips:.8,browC:0x7a7068,browT:.9});G.headscarf(k,{c:0x2c7f7c,c2:0x5a9a92})}},
  {scale:1.0,build(k){const d={sh:1.0,wa:.95};Bd.legs(k,d,{c:0x3f5a7a,cuff:1});Bd.boots(k,{c:0xd8d0c0,sole:0x8a4a34,h:.13,laces:0x8a4a34,s:S.cloth});Bd.torso(k,d,{c:0xc98a2e,s:S.knit,collar:'roll',pad:.016,blouse:.01});Bd.arms(k,d,{c:0xc98a2e,s:S.knit,loose:1.1,skin:SKIN[0]});H.head(k,{skin:SKIN[0],stub:.35,browC:0x1c1411});H.hair(k,{style:'fringe',c:0x1d1512})}},
  {scale:.95,build(k){const d={fem:1,sh:.90,ch:.94,wa:.93,hi:1.04,limb:.88};Bd.legs(k,d,{c:0x4a3a2c,end:.10});Bd.boots(k,{c:0x2a1c16,h:.26});Bd.torso(k,d,{c:0xb8543a,s:S.wool,pad:.022,hem:.95,collar:'stand',zip:0x5a2a1c});Bd.skirt(k,d,{c:0xb8543a,s:S.wool,top:1.02,bottom:.55,flare:.07,pad:.024,split:true});G.belt(k,d,{pad:.030,c:0x5a2a1c,buckle:null,y:1.05});Bd.arms(k,d,{c:0xb8543a,s:S.wool,loose:1.1,skin:SKIN[3]});H.head(k,{skin:SKIN[3],fem:1,lips:1.1,browC:0x14100e});H.hair(k,{style:'long',c:0x17110f,front:.165});G.scarf(k,{c:0xe0cda0,tail:0})}},
  {scale:1.01,build(k){const d={sh:1.03,belly:.05,wa:1.16,ch:1.04};Bd.legs(k,d,{c:0x5a4c3a});Bd.boots(k,{c:0x3a2a1c,h:.16});Bd.torso(k,d,{c:0x3e6b52,collar:'shirt',hem:.88});Bd.arms(k,d,{c:0x3e6b52,end:1.12,roll:true,skin:SKIN[1]});G.apron(k,d,{c:0x9a5a36,bottom:.56});H.head(k,{skin:SKIN[1],browT:1.4,browC:0x1c1411});H.hair(k,{c:0x1c1411});H.beard(k,{c:0x1c1411})}}][i]},
 captive(v){return[T.named_otar,T.named_luka,T.named_zaira][v%3]()},
 rebel(v){const i=v%3;return[
  {gun:'carbine',gunOpt:{wood:0x7a4524},scale:1.0,build(k){const d={sh:1.02};Bd.legs(k,d,{c:0x3a4a63,cuff:1});Bd.boots(k,{c:0x5a3a22,h:.22});Bd.torso(k,d,{c:0x5a3422,s:S.leather,pad:.022,hem:.93,collar:'stand',zip:0xa89a7a,fold:.005,blouse:.012});Bd.arms(k,d,{c:0x5a3422,s:S.leather,loose:1.1,fold:.005,skin:SKIN[1]});G.belt(k,d,{pad:.026});G.pouch(k,d,1.0,40,.03,.08,.10,.045,0x6a5a3c,{bone:0});G.scarf(k,{c:0xf0e6d2});H.head(k,{skin:SKIN[1],browC:0x1c1411,browT:1.2});H.hair(k,{c:0x1c1411,cap:true});H.beard(k,{c:0x1c1411});G.beanie(k,0x8a2c26);gun(k,'carbine',{wood:0x7a4524})}},
  {gun:'carbine',scale:.95,build(k){const d={fem:1,sh:.91,ch:.94,wa:.93,limb:.9};Bd.legs(k,d,{c:0x6a5a40});Bd.boots(k,{c:0x3a281c,h:.24});Bd.torso(k,d,{c:0x2f5a4c,pad:.020,hem:.90,zip:0xa89a7a});Bd.arms(k,d,{c:0x2f5a4c,loose:1.06,glove:0x4a3424,gloveTips:true,skin:SKIN[2]});G.belt(k,d,{pad:.024});G.strapBag(k,d,{c:0x7a6a48,big:.8});H.head(k,{skin:SKIN[2],fem:1,browC:0x4a2a1a});H.hair(k,{style:'tail',c:0x5a2f1c,front:.165});G.scarf(k,{c:0x9c2a2a,chunky:1.05});gun(k,'carbine',{wood:0x7a4524})}},
  {gun:'carbine',scale:1.0,build(k){const d={sh:1.0,belly:.03,wa:1.08};Bd.legs(k,d,{c:0x4a4640,s:S.wool});Bd.boots(k,{c:0x3a2618,h:.2});Bd.torso(k,d,{c:0x9a8a66,collar:'shirt',pad:.012});Bd.arms(k,d,{c:0x9a8a66,end:1.1,roll:true,skin:SKIN[3]});G.waistcoat(k,d,{c:0x3d4a5a});G.crossStrap(k,d,0x5a3a22);H.head(k,{skin:SKIN[3],old:.8,browC:0x8a847a,browT:1.3});H.hair(k,{grey:.7,front:.175,cap:true});H.beard(k,{grey:.75});G.flatCap(k,0x3f3a34);gun(k,'carbine',{wood:0x7a4524})}}][i]},
 // ---- story cast -------------------------------------------------------------------------------------------
 named_tako(){return{gun:'carbine',scale:.95,build(k){const d={fem:.9,sh:.94,ch:.96,wa:.93,hi:1,limb:.92},J=0x35505e;Bd.legs(k,d,{c:0x6a5c46});Bd.boots(k,{c:0x4a3020,h:.24});Bd.torso(k,d,{c:J,pad:.020,hem:.90,collar:'shirt',zip:0xb79a63,inner:0xd8cdb8});Bd.arms(k,d,{c:J,loose:1.06,glove:0x4a3527,gloveAccent:0x2b2520,gloveTips:true,skin:0xc68e6c});k.bone(2,()=>k.both(()=>G.onBody(k,d,1.31,38,.022,()=>{k.box(.075,.085,.010,{c:shade(J,1.12),s:S.cloth,b:.004});k.at(K(0,.030,-.005),()=>k.box(.08,.028,.010,{c:shade(J,.9),s:S.cloth,b:.003}))})));G.belt(k,d,{pad:.024,c:0x3a2618,s:S.leather});G.strapBag(k,d,{c:0xa08a5c,strap:0x5b4a30});H.head(k,{skin:0xcb9472,fem:1.25,jaw:.95,lips:1.15,nose:.92,browC:0x1c1310,browT:1.1});H.hair(k,{style:'bun',c:0x1f1512,front:.165});G.scarf(k,{c:0xb04428,chunky:1.04});gun(k,'carbine',{wood:0x7a4524})}}},
 named_otarwell(){return T.named_otar(0)},
 // Vera Park: both hands bandaged
 named_otarhands(){return T.named_otar(2)},
 named_otar(hurt=1){return{scale:.985,build(k){const d={sh:1.04,ch:1.02,wa:1.02,belly:.012};Bd.legs(k,d,{c:0x55504a,s:S.wool});Bd.boots(k,{c:0x3a2a1e,h:.13,slip:true});Bd.torso(k,d,{c:0xe0d8c6,collar:'shirt',pad:.012,hem:.93});Bd.arms(k,d,{c:0xe0d8c6,end:1.13,roll:true,skin:SKIN[1],loose:1.1});G.braces(k,d);G.belt(k,d,{c:0x3a2618,s:S.leather});H.head(k,{skin:SKIN[1],old:1,swollen:hurt,nose:1.2,browC:0xa09a90,browT:1.5});H.hair(k,{grey:.85,front:.188,th:.008});H.beard(k,{full:false,grey:.85,big:1.75});if(hurt===2)bandages(k)}}},
 named_luka(){return{scale:1.0,build(k){const d={sh:.92,ch:.88,wa:.86,hi:.9,limb:.82};Bd.legs(k,d,{c:0x3c4c66,loose:1.05,cuff:1});Bd.boots(k,{c:0xb9b2a4,sole:0xe0dccf,h:.13,s:S.cloth,laces:0xeeeeee});Bd.torso(k,{sh:1,ch:1.03,wa:1.05},{c:0x3f7a5e,s:S.knit,pad:.026,hem:.84,collar:'roll',blouse:.014,fold:.006});Bd.arms(k,{sh:1,limb:.98},{c:0x3f7a5e,s:S.knit,loose:1.18,fold:.006,end:.89,skin:SKIN[2]});H.head(k,{skin:SKIN[2],jaw:.93,stub:.0,cheek:-.6,browC:0x4a2f1e});H.hair(k,{style:'curly',c:0x4a2c1a,front:.16})}}},
 named_zaira(){return{scale:.925,build(k){const d={fem:.9,sh:.97,ch:1.08,wa:1.25,hi:1.16,belly:.035,limb:1.0};Bd.legs(k,d,{c:0x2f2c33,s:S.wool});Bd.boots(k,{c:0x2a1f1a,h:.14,slip:true});Bd.torso(k,d,{c:0x3b5f8a,pad:.014,collar:'shirt',hem:.96});Bd.skirt(k,d,{c:0x3b5f8a,top:1.02,bottom:.30,flare:.085,pad:.016});Bd.arms(k,d,{c:0x3b5f8a,end:1.12,roll:true,skin:0xd09a78});G.apron(k,d,{c:0xe9e2d2,bottom:.40,flare:.078});H.head(k,{skin:0xd09a78,fem:1,old:.6,lips:1,browC:0x4a3a30,browT:1.1});G.headscarf(k,{c:0xa8322a,c2:0xb85a48})}}},
 named_nanuli(){return{scale:.89,build(k){const d={fem:.7,sh:.9,ch:.98,wa:1.12,hi:1.06,limb:.88};Bd.legs(k,d,{c:0x3a3338,s:S.wool});Bd.boots(k,{c:0x5a2a2a,h:.12,slip:true});Bd.torso(k,d,{c:0x7a3350,s:S.knit,pad:.022,hem:.925});Bd.skirt(k,d,{c:0x4a4a58,s:S.wool,top:1.0,bottom:.26,flare:.09,pad:.003});Bd.arms(k,d,{c:0x7a3350,s:S.knit,skin:SKIN[2]});H.head(k,{skin:SKIN[2],fem:1,old:1.2,browC:0xb0aaa2});H.hair(k,{style:'bun',grey:.95,front:.172});G.glasses(k,0x8a5a2a);G.scarf(k,{c:0xd9c48a,tail:0})}}},
 named_belsky(){return T.officer(9)},named_petya(){return T.rifleman(2)},named_kruchin(){return{...T.officer(7),gun:'rifle'}}};
import {M as K} from './kit.js';import {B} from './bones.js';
T.hero=()=>T.named_tako();
const splint=k=>{k.bone(22,()=>{for(const s of[-1,1])k.tube([[.095+s*.062,.56,.0,.009],[.095+s*.058,.10,.0,.009]],{c:0xb7bdbf,seg:6});for(const y of[.18,.32,.46])k.loft([{y:y-.022,rx:.068,rz:.066,x:.095,z:0},{y:y+.022,rx:.070,rz:.068,x:.095,z:0}],{seg:14,c:0xe0d8c6,s:S.cloth,cap0:false,cap1:false})})};
// Gela, 58, second driver of the bus in the winter mission: parka, wool cap, a ski pole bound to his broken right shin
T.named_gela=()=>({scale:1.0,build(k){const d={sh:1.04,belly:.045,wa:1.14,ch:1.06};Bd.legs(k,d,{c:0x3d4048,s:S.wool,loose:1.06});Bd.boots(k,{c:0x3a2618,h:.20});Bd.torso(k,d,{c:0x7a3d28,pad:.034,hem:.86,collar:'stand',zip:0xb79a63,fold:.006,blouse:.012});Bd.arms(k,d,{c:0x7a3d28,loose:1.20,fold:.006,skin:0xc48a63});G.scarf(k,{c:0x8f8a78,chunky:1.05});H.head(k,{skin:0xc98c68,old:.85,nose:1.2,browC:0x8a847a,browT:1.35,stub:.5});H.hair(k,{grey:.8,front:.175,cap:true});H.beard(k,{full:false,grey:.8,big:1.45});G.beanie(k,0x2f3d46);
 splint(k)}});
// ---- the rest of the winter mission. Lyutov (invented): a white sheepskin to the knees, a white hat, no visible rank
T.named_lyutov=()=>({gun:'pistol',scale:1.05,build(k){const d={sh:1.12,ch:1.16,wa:1.24,belly:.05,limb:1.05},W=0xe4dccb,F=0xf2ece0;Bd.legs(k,d,{c:0x2c2f33,s:S.wool,end:.20,tuck:true});Bd.boots(k,{c:0x14100d,h:.42,thin:false,laces:null,s:[.28,0,.05,0]});Bd.torso(k,d,{c:W,s:S.wool,pad:.045,hem:.96,collar:null,fold:.004});Bd.skirt(k,d,{c:W,s:S.wool,top:1.03,bottom:.46,flare:.13,pad:.046,split:true});G.belt(k,d,{c:0x3a2618,pad:.058,s:S.leather,y:1.05,h:.055,buckle:0xb08d4f});Bd.arms(k,d,{c:W,s:S.wool,loose:1.30,glove:0x1c1512,cuffC:F});G.scarf(k,{c:F,chunky:1.55,tail:0});G.holster(k);
 H.head(k,{skin:0xd9a184,old:.6,jaw:1.08,nose:1.08,lips:1.05,browC:0x8a7a66,browT:1.2});H.hair(k,{c:0x7a6a58,grey:.6,front:.18,cap:true});H.beard(k,{full:false,grey:.55,big:1.7});G.beanie(k,F);gun(k,'pistol')}});
// his own escort: plain grey greatcoats
T.named_section=()=>({gun:'rifle',scale:1.02,build(k){const d={sh:1.08,ch:1.04,wa:1.04},C=0x595d63;k.dirt=.2;Bd.legs(k,d,{c:0x33363a,s:S.wool,end:.20,tuck:true});Bd.boots(k,{c:0x16110e,h:.36,thin:false,laces:null});Bd.torso(k,d,{c:C,s:S.wool,pad:.026,hem:.96,collar:'stand',fold:.0026});Bd.skirt(k,d,{c:C,s:S.wool,top:1.03,bottom:.40,flare:.11,pad:.028,split:true});G.belt(k,d,{c:0x241a14,pad:.036,s:S.leather,y:1.04,h:.05,buckle:0x8a8a84});G.crossStrap(k,d,0x241a14);Bd.arms(k,d,{c:C,s:S.wool,loose:1.12,glove:0x1a1512});
 H.head(k,{skin:SKIN[4],jaw:1.06,ears:false,browC:0x2e2521,browT:1.1});G.gaiter(k,{c:0x2c2f33,s:S.knit,up:true});G.beanie(k,0x3c4046);gun(k,'rifle',{furn:0x2a2624})}});
// Vazha, 61, lift mechanic: orange work jacket, moustache, a bruise on one cheek
T.named_vazha=()=>({scale:.98,build(k){const d={sh:1.06,ch:1.04,wa:1.1,belly:.03},J=0xb8622a;Bd.legs(k,d,{c:0x3a4048,s:S.canvas,loose:1.1});Bd.boots(k,{c:0x2c2018,h:.22});Bd.torso(k,d,{c:J,s:S.canvas,pad:.034,hem:.87,collar:'stand',zip:0x8a8478,fold:.005,blouse:.01});Bd.arms(k,d,{c:J,s:S.canvas,loose:1.18,fold:.005,glove:0x5a4028});G.scarf(k,{c:0x3f5a4a,tail:0});H.head(k,{skin:0xbf8860,old:1,nose:1.25,browC:0x9a948a,browT:1.45,stub:.4});H.hair(k,{grey:.85,front:.178,cap:true});H.beard(k,{full:false,grey:.8,big:1.8});G.flatCap(k,0x3a3a38);}});
// Maro, 44, drives the bus
T.named_maro=()=>({scale:.94,build(k){const d={fem:.9,sh:.96,ch:1.0,wa:1.05,hi:1.04,limb:.94},J=0x3b5a78;Bd.legs(k,d,{c:0x3a3a40});Bd.boots(k,{c:0x3a261a,h:.22});Bd.torso(k,d,{c:J,pad:.028,hem:.89,collar:'stand',zip:0xa8a090,fold:.004});Bd.arms(k,d,{c:J,loose:1.14,skin:SKIN[1]});G.scarf(k,{c:0xc08a3a,tail:0});H.head(k,{skin:SKIN[1],fem:1,old:.5,browC:0x1c1411,lips:1});H.hair(k,{style:'tail',c:0x241814,grey:.2,front:.165})}});
// Eteri, 66, geography teacher
T.named_eteri=()=>({scale:.90,build(k){const d={fem:.8,sh:.91,ch:.98,wa:1.08,hi:1.05,limb:.9},J=0x4c5a48;Bd.legs(k,d,{c:0x2f2c33,s:S.wool});Bd.boots(k,{c:0x2a2020,h:.18});Bd.torso(k,d,{c:J,s:S.wool,pad:.026,hem:.95,collar:'stand'});Bd.skirt(k,d,{c:J,s:S.wool,top:1.02,bottom:.34,flare:.09,pad:.028,split:true});Bd.arms(k,d,{c:J,s:S.wool,loose:1.1,glove:0x6a5a4a});H.head(k,{skin:SKIN[2],fem:1,old:1.2,browC:0xaaa49a});H.hair(k,{style:'bun',grey:.95,front:.17});G.glasses(k,0x2a241f);G.scarf(k,{c:0x8a3a44,chunky:1.1})}});
export const NAMED=['boy','gia','tako','otarwell','otarhands','otar','luka','zaira','nanuli','belsky','sedov','vetrov','ostrovoy','kruchin','petya','gela','lyutov','section','vazha','maro','eteri'];
// Gia, 55, the lineman under Vera Park; the boy with the bicycle
T.shield=()=>({gun:'pistol',shield:true,scale:1.03,build(k){const d={sh:1.06,ch:1.08,wa:1.04};Bd.legs(k,d,{c:0x2b3036,s:S.canvas});Bd.boots(k,{c:0x161412,h:.24});Bd.torso(k,d,{c:0x343a40,pad:.024,hem:.90,collar:'stand'});Bd.arms(k,d,{c:0x343a40,glove:0x1c1e20});H.head(k,{skin:SKIN[2],jaw:1.05});G.helmet(k,0x262b30);shieldPlate(k);gun(k,'pistol')}});
T.named_gia=()=>({...T.civilian(0),scale:1.0});T.named_sedov=T.named_vetrov=T.named_ostrovoy=()=>T.officer(0);T.named_boy=()=>({...T.named_luka(),scale:.8});
// ---- the same people on imported bodies (people.js, tools/people): what each wears of which set, and what the kit adds. Everything above is the stand-in when the files are missing.
const P=(set,parts,tint)=>({set,parts,tint}),SHIRT={T:Bd.SHIRT},FEM={T:Bd.FEM};
// long skirt, stockings and flat boots for the older women
const long=(k,c,{bottom=.26,s=S.wool,top=1.02,flare=.05,pad=.014,hose=0x2f2c33,shoe=0x2a1f1a}={})=>{const d={fem:.8,hi:.86,limb:.86};Bd.legs(k,d,{c:hose,s:S.wool});Bd.boots(k,{c:shoe,h:.16,slip:true});Bd.skirt(k,FEM,{c,s,top,bottom,flare,pad,wf:Bd.lapW})};
const cuffs=(k,c)=>k.both(s=>k.bone(s>0?B.foreR:B.foreL,()=>k.loft([[1.062,.047,.052],[1.066,.053,.058],[1.085,.056,.061],[1.105,.055,.060],[1.110,.048,.053]].map(([y,rx,rz],i)=>({y,rx,rz,x:.19,z:.008,ao:i%4?1:.6})),{seg:20,dy:.008,c,s:S.cloth,cap0:false,cap1:false})));
const otar=hurt=>({body:[P('gia',['trunk','rolled','forearm'],{top:0xd4c8af,legs:0x55504a,skin:0xf1f2ee}),P('otar',hurt?['beaten','beatenStache','hair']:['elder','elderStache','hair'],{hair:0x948d81,skin:0xf5f6f1})],extras(k){cuffs(k,0xc3b59e);G.braces(k,SHIRT,0x5c3827,true);if(!hurt)G.wristwatch(k);if(hurt===2)bandages(k)}});
const NANULI=[P('nanuli',['short','head','hair'],{top:0x7a3350,hair:0xb4afa8})],TAKO=()=>({body:P('tako',null,{top:0x35505e,legs:0x6a5c46,hair:0x231813}),extras(k){onNeck(k,()=>G.scarf(k,{c:0xb04428,chunky:1.04}),1.06);G.strapBag(k,FEM,{c:0xa08a5c,strap:0x5b4a30});gun(k,'carbine',{wood:0x7a4524})}});
// ---- officers: a jacket turned into the service tunic, what makes the silhouette (coat skirts, boots, peaked cap) is built round it, measured on it
const TUNIC={T:[[.84,.205,.168,.142,0],[.92,.203,.170,.141,0],[1,.196,.169,.139,0],[1.08,.191,.163,.129,0],[1.16,.187,.157,.123,0],[1.25,.189,.154,.129,0],[1.33,.190,.139,.139,0],[1.39,.192,.129,.129,0],[1.43,.182,.096,.128,0],[1.462,.165,.094,.108,0],[1.487,.12,.08,.095,0]]};
const COAT=0x737968,armband=(k,rx=.058,rz=.066)=>k.bone(B.armL,()=>k.loft([[1.225,.93],[1.231,1],[1.294,1.01],[1.30,.94]].map(([y,q])=>({y,rx:rx*q,rz:rz*q,x:-.19,z:.012,sharp:true})),{seg:22,c:KIT.arm,s:S.cloth,cap0:false,cap1:false}));
const boards=(k,c=0x4d5245)=>k.both(sd=>k.bone([[sd>0?B.clavR:B.clavL,.6],[B.chest,.4]],()=>k.at(K(.142,1.500,.012,0,0,-.27),()=>{k.box(.105,.009,.050,{c,s:S.wool,b:.004});k.at(K(-.040,.007,0),()=>k.box(.012,.006,.012,{c:0xb08d4f,s:S.metal,b:.003}))})));
const coat=(k,c=COAT,{flare=.10,bottom=.44,pad=.020,cap=c,band=KIT.arm,peaked=true}={})=>{k.dirt=.22;Bd.boots(k,{c:0x16110e,h:.42,thin:false,laces:null});Bd.skirt(k,TUNIC,{c:shade(c,.86),s:S.wool,top:1.02,bottom,flare,pad,split:true});G.belt(k,TUNIC,{c:0x3a2618,pad:.012,s:S.leather,y:1.025,h:.05,buckle:0xb08d4f});
 G.strapOn(k,TUNIC,[[1.03,-72],[1.12,-48],[1.24,-8],[1.35,28],[1.43,58],[1.462,92],[1.42,130],[1.33,158],[1.20,188],[1.10,222],[1.03,248]],{c:0x3a2618,s:S.leather,r:.014,flat:.28,pad:.010});G.holster(k);if(peaked)onHead(k,()=>G.peakedCap(k,{c:cap,band}),1.12)};
// the soldier's neck ends inside his own collar: this closes it behind an open one
const nape=(k,c)=>k.loft([[1.465,.012],[1.50,.013],[1.54,.014],[1.59,.018]].map(([y,z])=>({y,rx:.0585,rf:.050,rb:.0545,z})),{seg:20,dy:.02,c,s:S.skin,cap0:false,cap1:false,wf:(x,y)=>[[B.neck,1]]});
const TAU=Math.PI*2,tuft=(a,b)=>{const v=Math.sin((a%44)*127.1+b*311.7)*43758.5;return v-Math.floor(v)-.5},fleece=(q,t)=>{const i=Math.round(((t%TAU)+TAU)%TAU*44/TAU),j=Math.round(q[1]*70),a=.0085*tuft(i,j)+.0045*Math.sin(t*3+q[1]*40),l=Math.hypot(q[0],q[2])||1;return[q[0]+q[0]/l*a,q[1]+.004*tuft(i,j+500),q[2]+q[2]/l*a]};
const furCollar=(k,c)=>k.loft([{y:1.415,rx:.158,rf:.108,rb:.146,z:0,ao:.7},{y:1.435,rx:.164,rf:.116,rb:.152,z:0},{y:1.475,rx:.150,rf:.108,rb:.142,z:.002},{y:1.515,rx:.116,rf:.096,rb:.120,z:.006},{y:1.540,rx:.094,rf:.082,rb:.102,z:.010},{y:1.530,rx:.076,rf:.066,rb:.084,z:.012,ao:.6},{y:1.49,rx:.070,rf:.060,rb:.078,z:.012,ao:.4}],{seg:44,dy:.012,c,s:S.wool,cap0:false,cap1:false,wf:(x,y)=>{const t=Math.max(0,Math.min(1,(y-1.44)/.10));return[[B.chest,1-.6*t],[B.neck,.6*t]]},f:fleece});
const furHat=(k,c)=>k.bone(B.head,()=>k.at(K(0,1.692,.010,-.10,0,0),()=>k.loft([{y:.012,rx:.090,rf:.106,rb:.108,ao:.5},{y:0,rx:.098,rf:.113,rb:.116,ao:.8},{y:.012,rx:.106,rf:.121,rb:.124},{y:.07,rx:.108,rf:.121,rb:.125},{y:.135,rx:.106,rf:.117,rb:.122},{y:.158,rx:.096,rf:.106,rb:.110},{y:.164,rx:.070,rf:.078,rb:.082}],{seg:44,dy:.012,c,s:S.wool,cap0:false,round1:.006,f:fleece})));
const officer=(head,parts,{neck,hair,skin,bare=true,c=COAT,cap=0x6b7161,more}={})=>()=>({body:[P('officer',['body','legs',bare?'hands':'gloves'],{top:c,legs:0x494d41}),P(head,parts,{hair,skin})],extras(k){coat(k,c,{cap});armband(k);boards(k);more?.(k);k.dirt=0;if(neck)nape(k,neck);gun(k,'pistol')}});
const BELSKY=officer('belsky',['head'],{hair:0x7d746a,more:k=>{onHead(k,()=>G.glasses(k),1.04);G.towel(k)}});
// The street group shares a wine-red neckerchief, not uniforms. Use only
// bodies already loaded for the city. Keep the coded fallback and carbine rig.
// A bias-cut strip tucked into the collar. Its low edge falls to one
// side in front. Keep the small folds shallow under the cheek and stock.
const neckerchief=k=>k.loft([
 [1.452,.094,.092,.087,.62],[1.459,.097,.099,.091,1],
 [1.474,.094,.097,.087,.90],[1.479,.096,.098,.085,1],
 [1.497,.090,.090,.081,.85],[1.510,.088,.089,.079,1],
 [1.524,.079,.075,.072,.94],[1.520,.059,.059,.058,.55]
].map(([y,rx,rf,rb,ao])=>({y,rx,rf,rb,z:.006,ao})),{
 seg:30,c:0x93373b,s:S.cloth,cap0:false,cap1:false,
 wf:()=>[[B.chest,.55],[B.neck,.45]],
 f:([x,y,z],t)=>{
  const drop=Math.max(0,-z-.012)*Math.max(0,1.53-y)*4;
  const ripple=.002*Math.sin(5*t+93*y)+.0015*Math.sin(9*t-38*y);
  return [x+ripple,y-drop+.012*Math.sin(t+.52)+.004*Math.sin(3*t+60*y),z+ripple-drop*.68]
 }
});
const resistance=(body,gear,neck=1.13)=>()=>({body,extras(k){
 gear(k);
 onNeck(k,()=>neckerchief(k),neck);
 gun(k,'carbine',{wood:0x7a4524})
}});
// Torso profile measured on rifleman.bin (`body` quadrant without loose pouches), for heavy armour and sniper cloak.
const SOLDIER={T:[[.84,.190,.165,.120,0],[.92,.198,.182,.118,0],[1,.208,.168,.138,0],[1.08,.204,.168,.154,0],[1.16,.194,.160,.202,0],[1.25,.196,.154,.248,0],[1.33,.188,.150,.252,0],[1.39,.192,.158,.214,0],[1.43,.204,.150,.190,0],[1.462,.206,.116,.168,0],[1.487,.192,.112,.150,0]]};
// Detachable heavy armor pieces: authored in rest space, mounted live to chest/head bones and launched on destruction.
export function heavyChestPlate(k){
 const C2=0x30342d,d=SOLDIER;k.dirt=.32;
 k.bone(B.chest,()=>{
  G.onBody(k,d,1.29,0,.052,()=>{
   k.box(.31,.28,.048,{c:C2,s:S.paint,b:.030,taper:.84,tz:1});
   k.mid(()=>{
    k.at(K(0,-.088,-.025),()=>k.box(.25,.030,.012,{c:shade(C2,.74),s:S.paint,b:.004}));
    k.at(K(0,.036,-.025),()=>k.box(.21,.105,.012,{c:shade(C2,1.26),s:S.paint,b:.008,taper:.9}));
    k.both(()=>k.at(K(.102,.094,-.023),()=>k.box(.024,.024,.012,{c:0x7c7e70,s:S.metal,b:.004})))
   })
  })
 });
 k.dirt=0
}
export function heavyHelmet(k){
 k.dirt=.28;
 k.at(K(0,.043,.010,0,0,0,1.09,.97,1.14),()=>{
  G.helmet(k,{c:0x565f4b,band:0x232620,goggles:false,strap:false,big:1.05,cover:false});
  G.visor(k,{c:0x383e35})
 });
 k.dirt=0
}
function heavyExtras(k){
 const C1=0x454b3e,C2=0x30342d,C3=0x3f4337,d=SOLDIER,pad=.020;k.dirt=.40;
 // Ballistic vest shell + thick shoulder yokes over the soldier torso.
 const V=[[1.01,-.008],[1.016,.004],[1.04,.010],[1.16,.012],[1.25,.014],[1.33,.012],[1.395,.006],[1.425,-.002],[1.440,-.016]].map(([y,p],i)=>({...Bd.section(y,d,pad+p),n:2.9,sharp:i===1,ao:i<2?.6:1}));
 k.loft(V,{seg:28,c:C1,s:S.molle,wf:Bd.torsoW,cap0:false,cap1:false});
 k.bone(B.chest,()=>{
  k.both(()=>k.tube([[.096,1.37,-.172,.030],[.106,1.435,-.128,.032],[.112,1.485,-.030,.032],[.108,1.472,.085,.032],[.098,1.39,.205,.030]],{c:shade(C1,.82),s:S.nylon,seg:8,flat:.40,up:[1,0,0]}));
  // Recessed Kevlar backing harness visible once the outer front steel chest plate shatters and detaches.
  G.onBody(k,d,1.29,0,.022,()=>{
   k.box(.26,.23,.016,{c:0x665e4c,s:S.canvas,b:.008});
   k.mid(()=>{
    for(const y of [-.065,.065])k.at(K(0,y,-.009),()=>k.box(.25,.026,.008,{c:0x23251f,s:S.nylon,b:.002}));
    k.both(()=>k.at(K(.085,0,-.009),()=>k.box(.026,.22,.008,{c:0x23251f,s:S.nylon,b:.002})))
   })
  });
  // Sturdy ballistic gorget collar with a clean break below the helmet faceplate.
  k.loft([{y:1.43,rx:.162,rf:.136,rb:.148,z:.010,ao:.65},{y:1.475,rx:.146,rf:.132,rb:.142,z:.010},{y:1.545,rx:.136,rf:.128,rb:.134,z:.008},{y:1.562,rx:.128,rf:.122,rb:.126,z:.008,sharp:true},{y:1.50,rx:.108,rf:.102,rb:.106,z:.010,ao:.4}],{seg:24,c:0x242822,s:S.nylon,cap0:false,cap1:false});
  // Large ammo drum pack swallowing the soldier's back hump.
  k.at(K(0,1.26,.265),()=>{k.box(.31,.37,.16,{c:C2,s:S.nylon,b:.034});k.at(K(0,-.11,.045),()=>k.box(.33,.13,.11,{c:shade(C2,.84),s:S.nylon,b:.020}));k.mid(()=>k.both(()=>k.at(K(.095,.02,.084),()=>k.box(.022,.34,.008,{c:0x22251e,s:S.nylon,b:.003}))))})
 });
 // Ribbed abdominal ballistic bands, tactical belt, side ammo pouches and hanging groin plate.
 for(const[y,r]of[[1.03,0],[1.10,.004],[1.17,.006]])k.loft([{...Bd.section(y-.028,d,pad+.008+r)},{...Bd.section(y-.025,d,pad+.022+r)},{...Bd.section(y+.022,d,pad+.028+r)},{...Bd.section(y+.028,d,pad+.012+r)}].map((q,i)=>({...q,n:2.9,sharp:true,ao:i<1?.6:1})),{seg:24,c:shade(C1,y===1.10?.92:1.05),s:S.paint,cap0:false,cap1:false,wf:Bd.torsoW});
 G.belt(k,d,{c:0x272922,pad:.018,y:.96,h:.058,s:S.nylon});
 for(const a of[-72,-104,72,104])G.pouch(k,d,.95,a,.022,.088,.13,.062,C3,{bone:B.hips,s:S.canvas});
 k.bone(B.skirtF,()=>k.at(K(0,.85,-.195),()=>k.box(.18,.22,.030,{c:C1,s:S.nylon,b:.020,taper:1.22,tz:1})));
 // Massive layered shoulder pauldrons, forearm bracers, thigh/knee/shin guards and left armband.
 k.both(sd=>{const A=sd>0?B.armR:B.armL,F=sd>0?B.foreR:B.foreL,T2=sd>0?B.thighR:B.thighL,K2=sd>0?B.shinR:B.shinL;
  k.bone(A,()=>k.at(K(.214,1.408,.012,0,0,-.20),()=>{
   for(const[y,r,h]of[[0,1,.108],[-.068,.94,.095]])k.at(K(0,y,0),()=>k.loft([{y:-h*.59,rx:.086*r,rz:.102*r,ao:.55,c:0x191e19},{y:-h*.56,rx:.096*r,rz:.112*r,sharp:true,c:0x242a23},{y:-h*.44,rx:.096*r,rz:.112*r,sharp:true,c:y?shade(C1,.69):C1},{y:h*.18,rx:.086*r,rz:.100*r,roll:-.12},{y:h*.52,rx:.066*r,rz:.080*r,roll:-.18,sharp:true,c:shade(C1,1.26)},{y:h*.62,rx:.060*r,rz:.074*r,roll:-.18}],{seg:12,n:2.7,c:C1,s:S.paint,cap0:false}));
   k.mid(()=>{for(const x of[-.050,.050])k.rod(x,-.028,-.094,-.107,.008,{c:0x93907a,s:S.metal,seg:6})})}));
  k.bone(F,()=>k.loft([{y:1.10,rx:.062,rz:.062,x:.185,z:.014},{y:1.096,rx:.068,rz:.068,x:.185,z:.014},{y:.964,rx:.060,rz:.060,x:.185,z:.014},{y:.960,rx:.054,rz:.054,x:.185,z:.014}].map(r=>({...r,sharp:true})),{seg:12,c:C2,s:S.paint,cap0:false,cap1:false,n:2.5}));
  k.bone(T2,()=>k.at(K(.138,.74,-.065,0,-.55),()=>{k.box(.15,.24,.046,{c:C1,s:S.nylon,b:.022,taper:1.1,tz:1});k.mid(()=>k.at(K(0,-.068,-.025),()=>k.box(.13,.020,.006,{c:shade(C1,.7),s:S.nylon,b:.002})))}));
  k.bone(K2,()=>{k.at(K(.098,.315,-.082,.05),()=>k.box(.125,.26,.048,{c:C2,s:S.paint,b:.022,taper:1.1,tz:1}));k.at(K(.100,.495,-.092),()=>k.ball(.068,.074,.044,{c:C1,s:S.paint,seg:12,rings:8}))})});
 k.bone(B.armL,()=>k.loft([{y:1.225,rx:.072,rz:.080,x:-.192,z:.010},{y:1.230,rx:.078,rz:.086,x:-.192,z:.010},{y:1.298,rx:.080,rz:.088,x:-.192,z:.010},{y:1.303,rx:.072,rz:.080,x:-.192,z:.010}].map(r=>({...r,sharp:true})),{seg:18,c:KIT.arm,s:S.cloth,cap0:false,cap1:false}));
 // Dark rear ballistic nape curtain stays on the suit while the Altyn helmet + visor mount as a detachable piece.
 k.bone(B.head,()=>k.loft([{y:1.54,rx:.110,rf:.04,rb:.128,z:.008},{y:1.61,rx:.112,rf:.04,rb:.130,z:.008},{y:1.685,rx:.108,rf:.04,rb:.126,z:.008}],{seg:16,arc:[.02*Math.PI,.98*Math.PI],c:0x232620,s:S.nylon,cap0:false,cap1:false}));
 k.dirt=0;gun(k,'mg',{furn:0x2f332a})
}
function sniperExtras(k){
 const C1=0x5b6147,C2=0x706c50,C3=0x484f3b,C4=0x7b7758,d=SOLDIER;k.dirt=.30;
 G.belt(k,d,{c:0x323529,pad:.012,y:.965,h:.042,s:S.nylon});
 for(const a of[-52,52])G.pouch(k,d,.96,a,.016,.072,.105,.046,0x4a5038,{bone:B.hips,s:S.canvas});
 // Tactical optic scarf & lower-face gaiter: covers jacket collar, neck, chin and mouth while leaving eyes and brow unobstructed.
 const gw=(x,y)=>y<1.49?[[B.chest,.68],[B.neck,.32]]:y<1.555?[[B.chest,.22],[B.neck,.78]]:[[B.neck,.30],[B.head,.70]];
 k.loft([{y:1.458,rx:.136,rf:.132,rb:.134,z:.008,ao:.75},{y:1.495,rx:.122,rf:.130,rb:.126,z:.006},{y:1.535,rx:.104,rf:.126,rb:.114,z:.004},{y:1.568,rx:.094,rf:.132,rb:.106,z:.002},{y:1.600,rx:.094,rf:.135,rb:.102,z:.001},{y:1.624,rx:.090,rf:.134,rb:.098,z:.002,ao:.9},{y:1.612,rx:.074,rf:.108,rb:.084,z:.004,ao:.5}],{seg:26,dy:.010,c:0x53563d,s:S.cloth,cap0:false,cap1:false,wf:gw,f:(q,t,r)=>{const a=.0030*Math.sin(q[1]*95+2*t)*(r.ao<.7?0:1),l=Math.hypot(q[0],q[2])||1;q[0]+=q[0]/l*a;q[2]+=q[2]/l*a;return q}});
 // Tailored pointed field hood fitted around the bare Rocketbox human head (zero face/eye clipping).
 k.bone([[B.head,.80],[B.neck,.20]],()=>{
  const rim=(q,t,r)=>{const sn=Math.sin(t);if(sn<-.35)q[2]+=(r.rec||0)*Math.min(1,(-sn-.35)*3);return q};
  k.loft([{y:1.495,rx:.120,rf:.122,rb:.132,z:.008},{y:1.555,rx:.114,rf:.128,rb:.134,rec:.076},{y:1.615,rx:.116,rf:.136,rb:.138,rec:.094},{y:1.675,rx:.118,rf:.140,rb:.142,rec:.084},{y:1.730,rx:.114,rf:.144,rb:.142,rec:.018},{y:1.778,rx:.098,rf:.126,rb:.136,z:.008},{y:1.812,rx:.068,rf:.084,rb:.118,z:.022},{y:1.836,rx:.034,rf:.030,rb:.078,z:.052},{y:1.848,rx:.014,rf:.012,rb:.032,z:.092}],{seg:30,dy:.016,c:C1,s:S.camo,cap0:false,round1:.006,warp:.22,f:(q,t,r)=>{q=rim(q,t,r);const a=1+.016*Math.sin(q[1]*44+2.5*t);q[0]*=a;q[2]=(q[2]-.01)*a+.01;return q}});
  k.tube([[-.084,1.545,-.072,.011],[-.092,1.620,-.078,.012],[-.086,1.695,-.102,.013],[-.046,1.738,-.130,.014],[0,1.746,-.138,.014],[.046,1.738,-.130,.014],[.086,1.695,-.102,.013],[.092,1.620,-.078,.012],[.084,1.545,-.072,.011]],{c:C2,s:S.cloth,seg:8,up:[0,0,1]})
 });
 // Ragged ghillie shoulder mantle / cloak clearing rifleman's collar, shoulders and back hump, arching cleanly over the chest for the rifle stock.
 const cw=(x,y,z)=>{if(y>1.40)return[[B.chest,.75],[Math.abs(x)<.06?B.chest:x>0?B.clavR:B.clavL,.25]];const t=Math.max(0,Math.min(1,(1.22-y)/.32)),a=Math.max(0,Math.min(1,(Math.abs(x)-.13)/.10))*(1-t);return[[B.chest,(1-a*.52)*(1-t)+.001],[x>0?B.armR:B.armL,a*.52],[B.hips,t*.45],[z<0?B.skirtF:B.skirtB,t*.55]]};
 const rag=(q,t,r)=>{const sn=Math.sin(t);if(r.hem){q[1]+=.050*Math.sin(t*7)*Math.sin(t*3+1)+.018*Math.sin(t*15)+Math.max(0,-sn)*.14}const l=Math.hypot(q[0],q[2])||1,w=.007*Math.sin(t*8+q[1]*6)*(r.u||0);q[0]+=q[0]/l*w;q[2]+=q[2]/l*w;return q};
 k.loft([{y:1.535,rx:.126,rf:.128,rb:.144,z:.010},{y:1.495,rx:.202,rf:.140,rb:.176,z:.012},{y:1.460,rx:.246,rf:.162,rb:.208,z:.012},{y:1.405,rx:.278,rf:.194,rb:.244,z:.012,u:.5},{y:1.325,rx:.288,rf:.198,rb:.272,z:.010,u:1},{y:1.210,rx:.290,rf:.198,rb:.272,z:.010,u:1.4},{y:1.050,rx:.288,rf:.196,rb:.262,z:.012,u:1.8},{y:.880,rx:.292,rf:.198,rb:.266,z:.014,u:2,hem:1},{y:.892,rx:.280,rf:.186,rb:.254,z:.014,hem:1,ao:.5,sharp:true},{y:1.22,rx:.256,rf:.164,rb:.244,z:.012,ao:.3}],{seg:38,dy:.030,c:C1,s:S.camo,cap0:false,cap1:false,f:rag,wf:cw});
 // Ghillie scrim strips on shoulders, back and rear hood (avoiding the front cheek-weld / stock zone).
 k.mid(()=>{const n=k.lod?24:72,CL=[C2,C3,C4,C1];
  for(let i=0;i<n;i++){const t=i*2.39996,u=(i*.618)%1,y=1.45-u*.42,sn=Math.sin(t),cs=Math.cos(t);if(sn<-.45&&y>1.04)continue;
   const rx=.272+.024*Math.min(1,(1.46-y)*3),rz=sn<0?.194:.244+.032*Math.min(1,(1.46-y)*2.5),x=cs*rx,z=sn*rz+.010,L=.075+.060*((i*7%5)/5),sw=.018*Math.sin(i*5.1);
   k.tube([[x,y,z,.004],[x*1.04+sw*.5,y-L*.5,z*1.05,.011],[x*1.03+sw,y-L,z*1.03,.002]],{c:CL[i%4],s:S.cloth,seg:4,flat:.3,round:false,up:[cs,0,sn],ws:[cw(x,y,z),cw(x,y-L*.5,z),cw(x,y-L,z)]})}
  k.bone(B.head,()=>{for(let i=0;i<(k.lod?6:12);i++){const t=i*2.4,sn=Math.sin(t),cs=Math.cos(t);if(sn<-.20)continue;const h=1.67+.11*((i*.618)%1),x=cs*.118,z=sn*.138+.008;
   k.tube([[x*.96,h+.03,z*.96,.004],[x*1.09,h-.01,z*1.09,.010],[x*1.11,h-.06,z*1.09,.002]],{c:CL[i%4],s:S.cloth,seg:4,flat:.3,round:false,up:[cs,0,sn]})}})});
 k.dirt=0;gun(k,'long',{})
}
// Exact chest-local ballistic riot-shield slab & rear handle contract (shared with tools/shield-clipping-test.mjs).
// RX[B.chest] = (0, 1.25, 0.005). Shield sits left-of-centre (x in [-0.45, +0.05]) leaving right side (+X) completely clear for one-handed pistol aim.
export const SHIELD_SPEC={
 center:[-0.20,1.16,-0.415],      // character-rest space center (chest-local: [-0.20, -0.09, -0.420])
 half:[0.25,0.47,0.018],          // slab half-extents (0.50 m x 0.94 m x 0.036 m; spans 0.69..1.63 m, clears knees on all seeds!)
 handle:[-0.20,-0.11,-0.255]      // rear vertical grip bar center in chest-local frame (14.7 cm behind shield rear face!)
};
// Heavy ballistic steel riot shield braced in front of the left flank & chest; left hand grips rear tubular handle, right hand aims pistol outside right edge!
function shieldPlate(k){
 const prevDirt=k.dirt;k.dirt=.08;
 const [cx,cy,cz]=SHIELD_SPEC.center;
 k.bone(B.chest,()=>k.at(K(cx,cy,cz),()=>{
  // Main ballistic steel body (spans x=[-0.45,+0.05], y=[0.67,1.63], z=[-0.413,-0.377])
  k.box(.50,.96,.036,{c:0x22272c,s:S.paint,b:.012});
  // Perimeter reinforced steel frame rails
  k.at(K(0,.45,-.016),()=>k.box(.50,.062,.020,{c:0x363d44,s:S.paint,b:.005}));
  k.at(K(0,-.45,-.016),()=>k.box(.50,.062,.020,{c:0x363d44,s:S.paint,b:.005}));
  k.at(K(-.225,0,-.015),()=>k.box(.050,.86,.018,{c:0x363d44,s:S.paint,b:.004}));
  k.at(K(.225,0,-.015),()=>k.box(.050,.86,.018,{c:0x363d44,s:S.paint,b:.004}));
  // Recessed ballistic glass viewport at eye height (~1.44 m) with steel frame
  k.at(K(0,.28,-.016),()=>k.box(.32,.140,.016,{c:0x464e56,s:S.paint,b:.004}));
  k.at(K(0,.28,-.024),()=>k.box(.26,.088,.010,{c:0x1b3444,s:S.glass,b:.003}));
  // High-contrast white & amber tactical stripes
  k.at(K(0,.03,-.020),()=>k.box(.42,.060,.007,{c:0xe4e0d4,s:S.paint,b:.002}));
  k.at(K(0,-.10,-.020),()=>k.box(.30,.024,.007,{c:0xc9a038,s:S.paint,b:.002}));
  // Bolted rear steel standoff brackets + vertical tubular grip handle (local +0.155 behind plate -> chest-local z = -0.260)
  k.at(K(0,.04,.086),()=>k.box(.036,.024,.145,{c:0x2a2f34,s:S.metal,b:.004}));
  k.at(K(0,-.12,.086),()=>k.box(.036,.024,.145,{c:0x2a2f34,s:S.metal,b:.004}));
  k.at(K(0,-.04,.155),()=>k.box(.028,.19,.028,{c:0x191c1f,s:S.rubber,b:.010}))
 }));
 k.dirt=prevDirt
}
function shieldExtras(k){
 const d=SOLDIER;k.dirt=.18;
 G.belt(k,d,{c:0x222528,pad:.014,y:.965,h:.045,s:S.nylon});
 G.gaiter(k,{c:0x22262a,s:S.knit,up:false});
 k.bone(B.head,()=>G.helmet(k,{c:0x22262a,goggles:false}));
 shieldPlate(k);
 k.dirt=0;gun(k,'pistol')
}
const LOOK={
 heavy0:()=>({body:[P('rifleman',['body'],{color:0x767c72}),P('rifleman',['face'])],skin:1,extras:heavyExtras}),
 shield0:()=>({body:[P('rifleman',['body','equip'],{color:0x383e45}),P('rifleman',['face'])],skin:1,extras:shieldExtras}),
 sniper0:()=>({body:[P('rifleman',['body'],{color:0xadb69c}),P('rifleman',['face'])],skin:1,extras:sniperExtras}),
 named_section:()=>({body:[P('officer',['body','legs','gloves'],{top:0x595d63,legs:0x33363a}),P('man',['head'])],extras(k){coat(k,0x595d63,{bottom:.40,flare:.11,pad:.024,peaked:false});onNeck(k,()=>G.gaiter(k,{c:0x2c2f33,s:S.knit,up:false}),1.12);onHead(k,()=>G.beanie(k,0x3c4046),1.10);nape(k,0xa27856);gun(k,'rifle',{furn:0x2a2624})}}),
 rebel0:resistance([P('gela',['body'],{top:0x805337,legs:0x38475c}),P('man',['head'])],k=>{
  onHead(k,()=>G.beanie(k,0x353c42),1.10);
  G.pack(k,{c:0x574b35,w:.24,h:.27,d:.09,z:.175})
 }),
 rebel1:resistance([P('tako',['body'],{top:0x246655,legs:0x675740}),P('maro',['head','hair'],{hair:0x543021})],k=>{
  G.strapBag(k,FEM,{c:0x8f714a,strap:0x593e2a,big:.85})
 },1.06),
 rebel2:resistance(P('gia',['trunk','rolled','forearm','worn','wornStache'],{top:0x486077,legs:0x403b35,hair:0x766860}),k=>{
  cuffs(k,0x435b73);
  onHead(k,()=>G.flatCap(k,0x43382d))
 }),

 // the Major's adjutant on the bath square is officer8: the towel, his own face
 officer0:officer('lieutenant',['head'],{neck:0xa27856,bare:false}),
 officer8:officer('lieutenant',['head'],{neck:0xa27856,more:k=>G.towel(k)}),named_belsky:BELSKY,
 named_sedov:officer('sedov',['head'],{neck:0x9d7552,bare:false,hair:0x4a443e}),named_vetrov:officer('vetrov',['head'],{neck:0xa8886a}),named_ostrovoy:officer('ostrovoy',['head','stache'],{hair:0x8a6a48}),
 // white sheepskin over a work jacket's cut, fur at the neck, a white hat, no rank to be seen
 named_lyutov:()=>({body:[P('gela',['body'],{top:0xe4dccb,legs:0x2c2f33}),P('lyutov',['head','goatee'],{hair:0x787067})],extras(k){const W=0xe4dccb,F=0xf2ece0;Bd.skirt(k,TUNIC,{c:W,s:S.wool,top:1.02,bottom:.46,flare:.13,pad:.030,split:true});G.belt(k,TUNIC,{c:0x3a2618,pad:.026,s:S.leather,y:1.03,h:.055,buckle:0xb08d4f});furCollar(k,F);G.holster(k);furHat(k,F);gun(k,'pistol')}}),
 // a sergeant: the soldiers' kit, a field cap in place of the helmet
 named_kruchin:()=>({body:[P('nco'),P('kruchin')],extras(k){nape(k,0x9f6d4f);gun(k,'rifle',{furn:0x34382e})}}),
 civilian0:()=>({body:[P('otar',['body']),P('gia',['old','oldStache'],{hair:0xa8a299,skin:0xeee9e2})],extras(k){onHead(k,()=>G.flatCap(k,0x5a5348))}}),
 civilian1:()=>({body:[P('zaira',['upper'],{top:0x2f6f78}),P('maro',['head','hair'])],lap:1,extras(k){long(k,0x8a3b3a,{bottom:.36,hose:0x2b2a30,shoe:0x4a2a1c})}}),
 civilian2:()=>({body:[P('zaira',['upper','head'],{top:0x6b4a78,hair:0x8a847c})],lap:1,extras(k){long(k,0x35405e);onHead(k,()=>G.headscarf(k,{c:0x2c7f7c}),.98)}}),
 civilian3:()=>({body:[P('luka',['body'],{top:0xb07a2a}),P('man',['head'])],extras(k){onNeck(k,()=>G.scarf(k,{c:0x8a6228,tail:0,chunky:.86}),1.0)}}),
 civilian4:()=>({body:[P('nanuli',['upper','lower'],{top:0xb8543a}),P('zaira',['head','tail','hair'])],extras(k){onNeck(k,()=>G.scarf(k,{c:0xe0cda0,tail:0}),1.06)}}),
 civilian5:()=>({body:[P('gia',['trunk','rolled','forearm'],{top:0x3e6b52,legs:0x5a4c3a}),P('gela',['head','hair'],{hair:0x2a1f19})],extras(k){cuffs(k,0x365d47);G.apron(k,SHIRT,{c:0x9a5a36,bottom:.56})}}),
 named_otar:()=>otar(1),named_otarwell:()=>otar(0),named_otarhands:()=>otar(2),
 named_luka:()=>({body:P('luka',null,{top:0x3f7a5e}),extras(){}}),
 named_zaira:()=>({body:[P('zaira',['upper','head'],{top:0x3b5f8a})],lap:1,extras(k){long(k,0x3b5f8a,{s:S.cloth,bottom:.30});G.apron(k,FEM,{c:0xe9e2d2,bottom:.40,flare:.078,wf:Bd.lapW});onHead(k,()=>G.headscarf(k,{c:0xa8322a}),.98)}}),
 named_nanuli:()=>({body:NANULI,lap:1,extras(k){long(k,0x4a4a58,{shoe:0x5a2a2a});onHead(k,()=>G.glasses(k,0x8a5a2a),1.03);onNeck(k,()=>G.scarf(k,{c:0xd9c48a,tail:0}),1.06)}}),
 named_tako:TAKO,hero0:TAKO,
 named_gia:()=>({body:P('gia',['trunk','sleeves','head']),extras(){}}),
 named_boy:()=>({body:P('boy'),extras(){}}),
 named_gela:()=>({body:P('gela',null,{top:0x7a3d28,legs:0x3d4048}),extras(k){onNeck(k,()=>G.scarf(k,{c:0x8f8a78,chunky:1.05,tail:0}));onHead(k,()=>G.beanie(k,0x2f3d46),1.10);splint(k)}}),
 named_vazha:()=>({body:[P('gela',['body'],{top:0xb8622a,legs:0x3a4048}),P('vazha',['head','stache'],{hair:0xa8a299})],extras(k){onNeck(k,()=>G.scarf(k,{c:0x3f5a4a,tail:0}));onHead(k,()=>G.flatCap(k,0x3a3a38))}}),
 named_maro:()=>({body:[P('maro',['upper','head','hair'],{top:0x3b5a78}),P('nanuli',['lower'])],extras(k){onNeck(k,()=>G.scarf(k,{c:0xc08a3a,tail:0}),1.06)}}),
 named_eteri:()=>({body:[P('eteri',['short','head','hair'],{top:0x4c5a48,hair:0xaaa69e})],lap:1,extras(k){long(k,0x4c5a48,{bottom:.34,shoe:0x2a2020});onHead(k,()=>G.glasses(k,0x2a241f),1.03);onNeck(k,()=>G.scarf(k,{c:0x8a3a44,chunky:1.1}),1.06)}}),
};
const COUNT={rifleman:4,civilian:6,captive:3,rebel:3};let serial={};
export function resolve(type,opts={}){let l=opts.look;const n=typeof l==='string'?l.toLowerCase():typeof l==='object'&&l?l.name?.toLowerCase():null;if(n){const m=NAMED.find(x=>n.includes(x)||(x==='tako'&&/hero|tamar/.test(n)));if(m)return{key:'named_'+m,spec:T['named_'+m](),v:0}}
 const t=T[type]&&!type.startsWith('named_')?type:NAMED.includes(type)?'named_'+type:'civilian';let v=typeof l==='number'?l:(l?.variant??opts.variant);if(v==null){v=serial[t]=(serial[t]??-1)+1}v=v%(COUNT[t]||1);if(t==='officer'&&l?.towel)v=8;const spec=T[t](v);return{key:t+v,spec,v}}
const SHX={heavy0:.205,sniper0:.17,civilian1:.158,civilian2:.168,civilian4:.158,rebel1:.16,hero0:.163,named_tako:.163,named_zaira:.172,named_nanuli:.158,named_luka:.168};
const res0=resolve;export const resolved=(t,o)=>{const r=res0(t,o);r.spec.shX=SHX[r.key]??.18;const k=r.key.startsWith('captive')?'named_'+['otar','luka','zaira'][r.v]:r.key.replace(/^(named_\D+)0$/,'$1');Object.assign(r.spec,LOOK[k]?.());if(t==='captive'&&k==='named_zaira')r.spec.apronLap=true;return r};
export const resetSerial=()=>{serial={}};
