import {replayKey} from '../core/replay-storage.js';
// Original two-colour field sketches. Each sequence is drawn once on demand, never per frame.
import {h,ka} from './dom.js';
const ink='#201d1a',sea='#137177',red='#bd3929',paper='#f3e3c4';
const path=(d,c=ink,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape=(d,c=ink)=>`<path d="${d}" fill="${c}"/>`;
const dot=(x,y,r,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const person=(x,s=1,c=ink)=>`<g transform="translate(${x} 54) scale(${s})">${dot(0,-29,4,c)+shape('M-6-29Q-6-39 5-32L7-29ZM-5-23H4L6-11H-6Z',c)+path('M-3-14L-6 0M3-14L6 0M-4-21L3-15L10-20M-4-12L15-23',c,3)}</g>`;
const tag=x=>shape(`M${x-6} 4h12l-6 8Z`,red);
const town=shape('M0 31L17 25 17 33H23V21L36 14 49 21V33H60Q70 19 81 33H84V21H96V60H0Z','#dcc9a7')+
 path('M0 55H96M8 38H14M8 44H14M29 25V30M36 25V30M43 25V30M88 27V31','#bb9b75',2);
const glass=(x=48)=>`<g transform="translate(${x} 30)">${path('M-30 0H-14M14 0H30M0-30V-16M0 16V30',red)+path('M-24 0a24 24 0 1 0 48 0a24 24 0 1 0-48 0',sea,3)}</g>`;
const travel=path('M8 45Q47-18 82 48',red,2.4)+path('M73 43l9 5 1-10',red,2.4);
const boom=shape('M18 54L32 47 14 23 40 36 45 6 56 32 81 14 66 40 87 38 70 54Z',red)+shape('M34 54L32 43 44 47 48 32 56 44 67 39 60 54Z',paper);
const mine=shape('M28 51L34 42H62L68 51V55H28Z',ink)+path('M48 31V40',ink,4)+dot(48,29,3,red);
const wall=shape('M0 18H29V55H0Z',sea)+path('M0 30H29M0 42H29M14 30V42',paper,1);
const ledge=shape('M0 26H32V60H0Z',sea)+path('M0 40H32M14 28V40M22 40V54',paper,1);
const aid=shape('M24 19H72V51H24Z',sea)+path('M40 19V12H56V19',sea,4)+path('M48 26V44M39 35H57',paper,6);
const steps=shape('M0 50H19V40H38V30H57V20H76V10H96V60H0Z',sea);
const slope=shape('M0 12L96 48V60H0Z',paper)+path('M0 12L96 48',sea,3);
const arrow=path('M32 12l28 10-4-9m4 9-10 5',red,3);
// Street operations live in the pause book so an illustration never hides
// a moving vehicle or the chute cue.
const car=shape('M10 44V31H26L31 20H57L63 30H81V44Z',sea)+path('M31 30L35 24H53L57 30Z',paper,2)+
 dot(25,45,8)+dot(66,45,8)+dot(25,45,3,paper)+dot(66,45,3,paper);
const jeep=car+path('M54 20V11H80',ink,4);
const bag=shape('M32 26H64V50H32Z','#efba45')+path('M32 26H64V50H32ZM40 26V20H56V26M33 33H63M47 32V39',ink,2.5);
const phone=shape('M30 15H65V53H30Z','#246597')+path('M36 21L41 21V30L38 33V38L41 41V48H36L34 44V25ZM49 24H60M49 30H60M49 36H60',paper,2.5);
const rail=path('M3 55V27H33V55M10 26L17 17M24 26L31 17','#e57928',6)+path('M17 26L24 17',paper,6);
const box=shape('M56 14H82V48H56Z',red)+dot(69,27,6,paper)+path('M62 40H76',paper,3);
const wheel=dot(48,30,20,red)+dot(48,30,16,paper)+path('M48 13V47M31 30H65',red,4)+dot(48,30,5,ink);
const cloud=shape('M16 49Q3 36 20 28Q14 9 38 16Q55 -1 63 20Q88 13 81 34Q94 48 72 50Z',sea)+
 path('M34 41C48 32 24 27 38 22M51 40C64 31 42 28 55 19M66 43Q73 36 67 28',paper,2);
const bolt=path('M12 45L77 16M16 42L7 39M23 40L14 36M20 42L15 50M28 39L23 47',ink,3)+path('M67 20L80 14',red,8);
const pistol=shape('M14 20H76V30H46L35 49H23L30 30H14Z');
const train=shape('M13 45V18Q13 8 22 8H74Q83 8 83 18V45Z',sea)+
 path('M20 19H36M60 19H76',paper,10)+path('M41 45V14H55V45M48 14V45',ink)+
 dot(24,36,3,paper)+dot(72,36,3,paper)+path('M22 46L14 56M74 46L82 56',ink,4);
const doorway=shape('M53 53V7H82V53Z',ink)+path('M53 53V7H82V53','#efba45',5)+
 path('M50 23L56 17M50 36L56 30M79 23L85 17M79 36L85 30M10 31H41L31 21M41 31L31 41',ink,4);
const signal=shape('M25 6H71V45H25Z',ink)+path('M48 44V56',ink,5);
const diagrams={
 metro:[dot(48,29,24,red)+path('M33 42V17L48 34L63 17V42',paper,5),train,doorway],
 line:[shape('M8 14L35 7L60 15L88 7V46L60 54L35 46L8 54Z',sea)+path('M35 7V46M60 15V54M18 40L40 22L55 36L77 17',paper,2)+dot(77,17,5,red),signal+path('M37 15L59 36M37 36L59 15','#ff6846',6),signal+path('M34 25H62','#59ffad',7)],
 holster:[pistol+path('M16 9L79 53',red,5),
  dot(19,23,5)+path('M19 32V42L12 52M19 42L27 52M10 38L19 31L28 39',ink,5)+path('M36 35H86L76 25M86 35L76 45',sea,5),
  person(73,.85)+path('M8 30H57M14 30V54M51 30V54',ink,5)+path('M13 26L20 34M29 26L36 34M45 26L52 34',red,4)],
 loadout:[
  shape('M6 23H48V34H28L23 44H17L19 34L6 39Z')+path('M47 26H87M42 31Q44 42 53 46',ink,6)+path('M50 29H66',sea,7),
  shape('M5 31L26 26H60V33H30L21 41L5 44Z')+path('M57 28H90M34 20V27M48 20V27',ink,4)+path('M26 18H54',sea,6)+dot(55,18,5),
  shape('M42 5H54L51 55H45Z')+path('M9 34Q48 1 87 34',sea,5)+path('M9 34L48 44L87 34')+path('M48 37V10',red,3)
 ],
 bleed:[wheel,cloud+path('M8 54H82L75 48M82 54L75 58',ink,3),person(77)+cloud+path('M5 35L88 30',red,3)],
 smoke:[bolt,travel+dot(82,48,6,sea),cloud+path('M15 7L81 54',red,4)],
 phone:[phone+glass(),shape('M15 23H65L71 28H43L38 45H27L30 28H15Z',ink)+path('M18 11L74 51',red,5),phone+path('M73 20Q84 30 73 40M79 14Q96 30 79 46',red,3)],
 lift:[bag+path('M54 37L61 46L85 20',sea,4),car+path('M6 22Q0 28 6 34M10 25Q6 28 10 31',red,2),path('M42 55V40L21 24V7M42 40L70 24V7',ink,4)+dot(21,12,7,sea)+path('M63 11H77',red,5)],
 rattle:[person(29)+shape('M57 40H70L69 54H58Z',sea),car+path('M69 13Q76 19 69 25M77 8Q89 19 77 30',red,3),person(61)+bag+path('M52 21H27M35 14L27 21L35 28',sea,3)],
 courier:[car+glass(),wall+person(21,.7,paper)+bag,bag+path('M66 39L73 46L90 22',sea,5)],
 roadblock:[path('M8 12H90M8 52H90M8 32H25M70 32H90',ink)+`<g transform="translate(48 2) rotate(90) scale(.58) translate(0 -30)">${car}</g>`,jeep+glass(),person(30,.9)+path('M17 28V13M41 28V13M17 24L26 30M41 24L34 30',sea,3)+shape('M54 20H82V28H61L57 38H50Z')],
 capture:[jeep+person(84,.74,red),jeep+path('M13 8L31 22M31 10V22H19',red,3),town+path('M20 9H61V48H20ZM27 18H49M27 26H41',ink,3)+path('M43 34L54 43L81 14',sea,5)],
 coast:[car+path('M9 21Q1 25 9 30M16 17Q4 25 16 34',red,2),car+path('M14 12H69M60 6L69 12L60 18',sea,3),car+path('M12 13L20 5M18 13L26 5M24 13L32 5',red,3)],
 blackout:[town+path('M29 53V9H65V53Z',ink,3)+dot(47,30,8,sea)+path('M47 30L59 46',red,5),car+path('M84 30L94 25M84 36H95M84 42L94 47',sea,2)+path('M73 17L94 51',red,4),car+path('M17 11H70L63 5M70 11L63 17',ink,2)],
 scoutCar:[jeep+path('M8 9V26M2 20L8 26L14 20',red,3),jeep+dot(53,13,9,red)+dot(53,13,4,paper),jeep+path('M84 11H93M83 6L89 3M83 16L89 20',red,3)],
 glide:[rail+person(19,.45),shape('M12 15L45 23L67 12L54 31L76 45L47 39L36 51L34 34Z',sea)+dot(50,22,5),path('M17 22Q49-10 79 22L48 49ZM31 22L48 49L65 22',ink,1.5)+shape('M16 23Q48-12 80 23Q60 17 48 24Q36 17 16 23Z',red)+dot(48,47,6)],

 scout:[person(14,.45)+person(60,.55)+person(82,.45),person(48,.92)+glass(),person(48,1.1)+tag(48)],
 alarm:[box+person(24,.8,sea)+path('M34 32H54',sea,4),box+path('M6 30H50',ink,3)+path('M44 24L52 30L44 36',ink,3),box+path('M51 9L87 53M87 9L51 53',ink,5)],
 rock:[person(72)+dot(22,28,8,red),travel+dot(48,14,5),person(59)+dot(86,51,4,red)+path('M79 41q-8 8 0 14M72 35q-12 12 0 20',red)],
 sneak:[person(23,.7,sea)+person(78),person(48,.7,sea)+person(71),wall+person(18,.55,paper)+path('M36 51h43',ink,6)+dot(84,50,5)],
 drop:[ledge+person(18,.55,paper)+person(66,.6),ledge+path('M26 6Q52 -2 62 24',red,3)+path('M54 19l8 6 4-9',red,3)+person(66,.6),path('M8 54H88',ink,3)+shape('M30 51Q44 42 66 47L74 52H28Z',sea)+dot(77,49,4,sea)],
 grenade:[dot(47,36,16)+path('M42 19v-6h13l13 18',ink,4)+dot(39,12,4,red),travel+dot(47,14,7),wall+boom],
 trap:[mine+path('M24 17H72M48 7V24',red),mine+path('M8 44l8-7V20M88 44l-8-7V20',sea,3),boom],
 aid:[wall+person(49,.72),aid,path('M21 19v24m13-24v24m13-24v24m13-24v24m13-24v24',sea,9)],
 dark:[steps+person(15,.72),wall+person(15,.75,paper),shape('M20 36L96 8V60Z','#efba45')+person(15,.8)+person(78)],
 uniform:[path('M20 48H76',sea,9)+person(48,.8),wall+person(49,.72),person(26,.8)+person(70,.8)+path('M40 14h16',red,4)],
 skis:[slope+arrow,slope+path('M28 4l26 24M66 15L39 24',red,4),person(38)+path('M63 5v47M70 5v47',sea,4)]
};
// Labels under the three frames double as the text alternative to each drawing.
const pages=[
 ['scout','Binoculars & tagging','დაზვერვა','Tap B to raise or lower the glasses. Centre a guard until the mark appears, or left-click to tag at once.', ['B','Raise'],['Wheel','Zoom'],['Click','Tag']],
 ['loadout','Switch weapons','\u10d8\u10d0\u10e0\u10d0\u10e6\u10d8','The suppressed pistol starts on 1. Press a number again to cycle weapons that share a slot. Crossbow bolts fly straight for 25 m, then start to drop. Lead moving targets.', ['2','Rifle'],['3','Carbine'],['4','Crossbow']],
 ['metro','Metro & track access','მეტრო','M → Streets & travel. Hold E at either Metro entrance when calm. Press E at the centre car to board and again on arrival. R leaves before boarding. In Full-scale free roam, follow the Track access arrow to the platform end. Face the striped door and hold E.', ['Hold E','Enter'],['E','Ride'],['Hold E','Track door']],
 ['line','Under the Line','გვირაბი','M → Story & jobs. On the north wall, Rustaveli is west and Liberty Square east. Find the EMPTY board (The Count Is Wrong) or the mosaic (Hold Still). Wait behind the yellow stripe on a red X. Cross at a ramp on a green bar. Once calm, hold E at either end door to return.', ['M','Find jobs'],['Red X','Train coming'],['Green bar','Cross']],
 ['holster','Passing patrols','პატრული','Press 0 to holster your gun. Expect ID checks. Walk out of restricted areas. Holstering won’t end a search. In a car, stop 5–10 m before the checkpoint until cleared. Civilian drivers must turn back from 22:00 to 06:00.', ['0','Holster'],['W','Pass by'],['Gate','Restricted']],
 ['uniform','A stolen uniform','ფორმა','Hold K over a soldier you tied or took by hand. Then walk upright and do not aim. Guards at a gate ask you something: prisoners and papers know the answers. Hold K again to change back.', ['Hold K','Take it'],['W','Walk in'],['1 2 3','Answer']],
 ['rock','Draw a guard away','ყურადღება','Aim past the guard. Release to throw a stone, then slip past while he checks the sound. Right-click to cancel.', ['Hold T','Aim'],['Release','Throw'],['C','Sneak']],
 ['sneak','Quiet takedown','ჩუმად','Approach an isolated guard from behind. Even a heavy is vulnerable. From an edge above him, F drops you onto him. Hold E over the body to move it out of sight.', ['C','Crouch'],['F','Take down'],['Hold E','Carry']],
 ['drop','From above','ზემოდან','Stand on an edge, two to five metres above a soldier and close to him. When the prompt shows, F steps off and drops you onto him. It does not work over a railing, or once he is fighting you.', ['Edge','Stand over him'],['F','Drop'],['Hold E','Hide him']],
 ['grenade','Grenades','ყუმბარა','Hold G to see the arc. Q switches between available throwables. Release to throw, or press R to cancel.', ['Hold G','Aim'],['Release','Throw'],['C','Take cover']],
 ['trap','Remote mines','ნაღმები','Aim at the ground. Q switches between a mine and a tripwire. Release X to set it, or R to cancel. Z fires all remote mines at once.', ['Hold X','Preview'],['Release','Place'],['Z','Detonate']],
 ['aid','Bandages','დახმარება','Get behind cover before healing. Stay out of fire while you wrap the wound. Watch the kit count beside your health.', ['C','Duck'],['H','Bandage'],['Wait','Recover']],
 ['dark','In the dark','სიბნელე','Move slowly through shade. The torch helps you see but its light can draw a guard. Tap L again to switch it off.', ['C','Crouch'],['W','Move'],['L','Torch']],
 ['phone','False orders','ცრუ ბრძანება','Capture a yard for a duty code. Scout another yard and call from the blue street phone while things are quiet. Watch the patrol move. The sniper stays put.', ['B','Find phone'],['0','Stow gun'],['Hold E','Call']],
 ['alarm','Alarm boxes','განგაში','A soldier who sees you may run to the red alarm box and call more men. Cut its wire by hand, or break the box with a quiet shot, a bolt or the knife. It then stays dead.', ['Hold E','Cut'],['Click','Shoot it'],['F','Break it']],
 ['bleed','Steam in the yard','ორთქლი','Look in the grass west of the south alarm before liberating the Baths. Turn the red wheel once. The hiss draws attention. Cross before the steam clears. Guards can still hear you and fire through it.', ['Hold E','Open valve'],['W','Cross'],['C','Stay low']],
 ['smoke','Smoke bolt','კვამლი','At level 6, fit a smoke head from Vera to a loaded crossbow in Full-scale free roam. Press 9 again to remove it. Aim at the ground. The impact makes noise and obscures sight for five seconds. Old tags remain.', ['9','Fit head'],['Click','Fire'],['5 sec','Break sight']],
 ['courier','Seized batteries','ბატარეები','Watch a papers check in Full-scale streets. If a guard takes the yellow bag, recover it at the post, the stopped truck or the receiving yard. A burning wreck costs you the batteries.', ['B','Observe'],['M','Find bag'],['Hold E','Recover']],
 ['rattle','Tin decoy','\u10e1\u10d0\u10e2\u10e7\u10e3\u10d0\u10e0\u10d0','Ghost rank 2. Plant a tin on foot for \u20be20. Leave space between it and the courier. Wait for the papers check, then rattle it within 90 m, even from the driver\u2019s seat.', ['6','Plant tin'],['6','Trigger'],['B','Watch guard']],
 ['lift','Carbon Copy','\u10db\u10d2\u10d6\u10d0\u10d5\u10e0\u10d8','After The Stairs in Full-scale, save a Rustaveli courier\u2019s parcel or deliver the battery case. Pick up Natia at the newspaper stand in a car with a free seat. Pin Griboedov South to avoid the checkpoint.', ['M','Find Natia'],['H','Honk'],['M','Pin detour']],
 ['roadblock','Block the convoy','გზის გადაკეტვა','Let the escort pass, park across the lane and get out. Approach the inspecting co-driver from behind. Aim close with a loaded weapon and press Y. Tie him, then cover the isolated driver through his side window.', ['E','Leave vehicle'],['B','Watch crew'],['Y','Demand surrender']],
 ['capture','Take the wheel','საჭესთან','Empty every seat. Keep at least 30% hull. Hold E at either cab door. The carrier gun stays locked. Tie a soldier who surrendered today for the military checkpoint answer. Check Esc before midnight. Press 1–3 to answer or 4 to leave.', ['Hold E','Tie driver'],['Hold E','Take vehicle'],['Esc','Check code']],
 ['coast','Quiet arrival','ჩუმი სვლა','Cut the engine before a guarded yard and coast in. Tyres still make noise at speed. Hold W to roll downhill. Brake to stop. Restarting takes a moment and can draw attention.', ['X','Engine off'],['Space','Brake'],['X','Restart']],
 ['blackout','Dark approach','ჩაბნელება','At night, cut street power to make yourself harder to spot. Switch off vehicle lights to hide your plate from passing patrols. Staffed checkpoints still require a stop.', ['Hold E','Trip power'],['L','Lights off'],['90 sec','Outage']],
 ['scoutCar','Mounted gun','ტყვიამფრქვევი','Approach a green scout from behind. Switching to the gun brakes the car. Fire short bursts to avoid overheating. Buy belts at the garage.', ['E','Board'],['C','Swap seats'],['Click','Fire']],
 ['glide','Wingsuit','ფრთები','On a high fall, press Space early to open your chute. With a long clear drop, press E to glide first. Steer with A/D. At the tower, take the relay and hold E at the striped rail.', ['Jump','Clear drop'],['E','Wingsuit'],['Space','Chute']],
 ['skis','On skis','თხილამურები','Steer with A and D. Hold S to slow down. Add A or D to brake hard. Stand still before taking off your skis.', ['W','Push'],['S','Brake'],['V','Skis off']]
];
function sketch(id,i){
 return `<svg aria-hidden="true" viewBox="0 0 96 60"><rect width="96" height="60" fill="${paper}"/>${town+diagrams[id][i]}</svg>`;
}
function sheet([id,title,ge,body,...actions],small=false){
 return h('article',{class:'field-sheet','data-topic':id},
  h('header',{},h('b',{},title),small?h('small',{},'Esc / Field guide'):ka(ge)),
  h('div',{class:'strip3'},actions.map(([key,action],i)=>h('div',{},
   h('div',{html:sketch(id,i)}),h('kbd',{},key),h('span',{},action)))),
  !small&&h('p',{},body));
}
export const fieldGuide=()=>h('div',{class:'field-book scroll',tabindex:0},pages.map(p=>sheet(p)));

// Reuse the ammo line. A warning always takes priority over a control hint.
export function weaponHint(ctx,w,p,gun){
 if(w.reloading)return 'Reloading';
 if(gun.mag===0)return gun.reserve>0?'Press R':'Empty';
 if(!ctx.city||ctx.ai?.alert!=='calm'||ctx.city.occupation?.wanted||ctx.city.life?.alerted||
    p.mode!=='walk'||!p.alive||p.unarmed||p.handsBusy||p.binoculars||p.carrying||
    w.holstered||w.hidden||w.throwing||w.aiming||ctx.input?.down?.('fire'))return '';
 return '[0] Holster'
}

// Non-modal. Never stop time or take input. A cutscene, combat or a note can defer a card.
const KEY=replayKey('warm-water-guide-1');
export function createGuide(ctx,root){
 const box=h('aside',{class:'field-hint',hidden:true});root.append(box);
 let seen=new Set(),current='',suggestion=false,life=0,elapsed=0,cool=0,poll=0;
 try{seen=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{}
 // Use the binoculars' existing sight test. Wait for a deliberate look
 // and lowering the glasses before drawing anything over the street.
 let subject,samples=0,tip='',remaining=0;
 function observe(a){
  if(subject!==a){subject=a;samples=0}
  if(!a||a.wreck||a.captured||!ctx.story?.roaming||!ctx.world?.uptown?.survey||
    ctx.mission?.id!=='stairs'||ctx.city?.chapters?.running)return;
  if(++samples<5)return;
  const topic=a.crew?.driverOutside||ctx.city?.life?.capture?.canTake(a)?'capture':'roadblock';
  if(!seen.has(topic)){tip=topic;remaining=10}
 }
 function reset(){suggestion=false;subject=null;tip=current='';remaining=samples=life=elapsed=cool=poll=0;box.hidden=true}
 function update(dt,covered,interacting=false){
  const p=ctx.player,w=ctx.weapons,armed=!p.unarmed;
  // Inventory reminders can wait. Do not resume one over a stealth approach
  // after the player lowers the map or stops aiming.
  const ready=armed&&p.mode==='walk'&&!p.crouched&&!p.binoculars&&!w.holstered&&!w.hidden&&
   !p.rockAim&&!p.placing&&!w.throwing&&!p.handsBusy&&!ctx.city?.pin?.crewTip&&ctx.ai?.alert==='calm';
  const busyHands=interacting||p.promptText||w.aiming||w.reloading||ctx.mission?.id==='baths'&&ctx.input?.down?.('fire');
  if(suggestion&&(!ready||current==='loadout'&&busyHands)){current='';suggestion=false;life=poll=0;box.hidden=true}
  if(!ctx.player.binoculars&&subject){subject=null;samples=0}
  if(tip&&((remaining-=dt)<=0||ctx.ai?.alert==='combat'))tip='';
  if(ctx.settings.guide===false||covered||ctx.ai?.alert==='combat'||!dt||ctx.player.mode==='lift'||ctx.player.mode==='drive'){
   box.hidden=true;return;
  }
  elapsed+=dt;cool-=dt;
  if(current){
   box.hidden=false;life-=dt;
   if(life>0)return;
   seen.add(current);
   try{localStorage.setItem(KEY,JSON.stringify([...seen]))}catch{}
   box.hidden=true;current='';suggestion=false;cool=10;
  }
  if((poll-=dt)>0||elapsed<1.4)return;
  poll=.24;
  const hints=[
   [tip,tip&&!p.binoculars&&ctx.story?.roaming&&!ctx.city?.chapters?.running],
   ['blackout',ctx.city?.weather?.daylight<.16&&ctx.city?.grid?.darkAt?.(p.pos)],
   ['bleed',ctx.city?.steam?.base&&ctx.mission.id==='baths'&&!ctx.story.roaming&&!ctx.city.steam.snapshot()&&p.pos.distanceToSquared(ctx.city.steam.base)<6**2],
   ['alarm',armed&&ctx.world?.markers?.alarms?.some(a=>!ctx.ai?.alarmDisabled?.(a.id)&&p.pos.distanceToSquared(a.pos)<14**2)],
   ['drop',p.grounded&&p._?.combat?.above],
   ['skis',p.mode==='ski'],['scout',p.binoculars],['trap',p.placing],['rock',p.rockAim],
   ['grenade',w.throwing],['aid',p.medkits>0&&p.health<p.maxHealth*.8],
   ['dark',ctx.torch&&p.lit>=0&&p.lit<.45],
   ['scout',cool<=0&&armed&&!ctx.world?.skis],
   ['rock',cool<=0&&armed&&p.rocks>0&&!p.binoculars&&elapsed>16],
   ['sneak',cool<=0&&armed&&p.crouched&&elapsed>22],
   ['grenade',cool<=0&&ready&&w.throwable!=='molotov'&&w.grenades>0&&elapsed>38,true],
   ['trap',cool<=0&&ready&&p.mines>0&&elapsed>55,true],
   // Use the existing guide queue, after any other available lesson.
   ['loadout',cool<=0&&ready&&!busyHands&&ctx.mission?.id==='baths'&&!ctx.story?.roaming&&
    (ctx.story?.phase==='descend'||ctx.story?.phase==='clear')&&
    w.owns?.('ak')&&w.owns('carbine')&&w.owns('crossbow'),true]
  ];
  const next=hints.find(([id,on])=>on&&!seen.has(id));
  if(!next)return;
  current=next[0];suggestion=!!next[2];life=current==='loadout'?5:8;box.replaceChildren(sheet(pages.find(p=>p[0]===current),true));box.hidden=false;
 }
 return {reset,update,observe};
}
