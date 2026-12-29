// Every district is a war of its own (owner's decision 2026-12-30). What the army has in each of them, and where. The base is
// the fort of fort-sites.js; the other places were measured in the running game: level, no solids, clear of shops, checkpoints,
// side routes and roof posts. line and s: metres along u.lines[line]; o: metres to its right, the middle of the lot.
// Lots, along the street x deep: outpost 10x7, supply, lockup and reserve 16x9, tower 6x4.5.
export const DISTRICTS={
 stairs:{name:'Sololaki',base:'prison',main:'cups'},
 liberty:{name:'Freedom Square',base:'depot',main:'winter'},
 rustaveli:{name:'Rustaveli',base:'radio',main:'rustaveli'},
 vera:{name:'Vera Park',base:'barracks',main:'vera'},
 mast:{name:'Mtatsminda',base:'fuel',main:'mast'}
};
// What the base does besides being the base: it counts as the district's place of this kind
export const BASE_ROLE={prison:'lockup',depot:'supply',radio:'tower',barracks:'reserve',fuel:'fuel'};
// Share of the army's grip that goes with each, and what the player is told he gains
export const KINDS={
 base:{weight:3,required:true,mark:'⚑',gain:'Fewer soldiers in the whole district'},
 outpost:{weight:2,required:true,mark:'▲',gain:'Checkpoints, patrols and roof posts around it go'},
 supply:{weight:1.5,mark:'■',gain:'No more convoys here'},
 tower:{weight:1.5,mark:'Y',gain:'Calls for help go unanswered'},
 lockup:{weight:1.5,mark:'#',gain:'Arrests stop here'},
 reserve:{weight:1.5,mark:'»',gain:'Fewer and later reinforcements'},
 informant:{weight:1,mark:'?',gain:'Nobody here tells them your face. Shows the remaining places'}
};
const place=(id,kind,district,line,s,o,label)=>({id,kind,district,line,s,o,label});
export const PLACES=[
 place('stairs-outpost-1','outpost','stairs',0,33,18,'Betlemi picket'),
 place('stairs-outpost-2','outpost','stairs',3,223,-14,'Lermontov picket'),
 place('stairs-supply','supply','stairs',3,36,-13.5,'Lermontov dump'),
 place('stairs-tower','tower','stairs',0,156,16.75,'Sololaki mast'),
 place('liberty-outpost-1','outpost','liberty',2,148,-17,'Abkhazi picket'),
 place('liberty-outpost-2','outpost','liberty',3,308,-14,'Upper Lermontov picket'),
 place('liberty-outpost-3','outpost','liberty',0,783,-19.5,'Square picket'),
 place('liberty-lockup','lockup','liberty',2,336,15,'Abkhazi lockup'),
 place('liberty-reserve','reserve','liberty',1,116,20.5,'Hill road reserve'),
 place('liberty-tower','tower','liberty',0,546,-18.25,'Square mast'),
 place('rustaveli-outpost-1','outpost','rustaveli',5,313,14,'Griboedov picket'),
 place('rustaveli-outpost-2','outpost','rustaveli',0,1043,18,'Lower avenue picket'),
 place('rustaveli-outpost-3','outpost','rustaveli',0,2243,-18,'Upper avenue picket'),
 place('rustaveli-outpost-4','outpost','rustaveli',0,1218,18,'Parliament picket'),
 place('rustaveli-supply','supply','rustaveli',5,511,-15,'Griboedov dump'),
 place('rustaveli-lockup','lockup','rustaveli',4,381,16.5,'Besiki lockup'),
 place('rustaveli-reserve','reserve','rustaveli',9,111,-13.5,'Side street reserve'),
 place('vera-outpost-1','outpost','vera',7,133,-14,'Kiacheli picket'),
 place('vera-outpost-2','outpost','vera',0,2913,18,'Park end picket'),
 place('vera-outpost-3','outpost','vera',6,253,-12.5,'Kostava picket'),
 place('vera-supply','supply','vera',6,371,-15,'Kostava dump'),
 place('vera-lockup','lockup','vera',7,376,13.5,'Kiacheli lockup'),
 place('vera-tower','tower','vera',6,21,-11.25,'Vera mast'),
 place('mast-outpost-1','outpost','mast',1,1213,-19.5,'Station picket'),
 place('mast-outpost-2','outpost','mast',4,113,20,'Besiki picket'),
 place('mast-supply','supply','mast',8,286,13.5,'Ukleba dump'),
 place('mast-tower','tower','mast',1,1091,-18.25,'Funicular mast')
];
// People, not places: war-informants.js finds them where they are
export const INFORMANTS=[['stairs-informant','stairs'],['liberty-informant','liberty'],['rustaveli-informant-1','rustaveli'],
 ['rustaveli-informant-2','rustaveli'],['vera-informant','vera'],['mast-informant','mast']]
 .map(([id,district])=>({id,kind:'informant',district,label:'Informant'}));

export function warPlaces(u){
 return PLACES.map(q=>{
  const l=u.lines[q.line],[x,z]=u.along(l,q.s,q.o),[a,b]=u.along(l,q.s),yaw=Math.atan2(a-x,b-z),c=Math.cos(yaw),n=Math.sin(yaw);
  // local frame as in fort-sites.js: +n (z) looks out to the street, m along it
  const at=(m,d)=>{const X=x+m*c+d*n,Z=z-m*n+d*c;return {x:X,y:u.ground(X,Z),z:Z}};
  return {...q,x,z,y:u.ground(x,z),yaw,at,local:(X,Z)=>[(X-x)*c-(Z-z)*n,(X-x)*n+(Z-z)*c]}
 })
}
