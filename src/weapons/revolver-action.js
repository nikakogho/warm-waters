// An earned sidearm. A loud report and a slow, interruptible reload are
// the cost of having an accurate first shot without shouldering a rifle.
export const revolverDef={
 id:'revolver',name:'Six-shot Revolver',ka:'ჭექა',found:true,
 mag:6,reserve:12,maxReserve:24,crate:6,dmg:76,rate:.42,auto:false,loud:88,
 range:115,falloff:[18,65,.42],hipSpread:1.75,adsSpread:.12,bloom:1.5,moveSpread:1.65,
 zoom:1.26,adsT:.2,adsZ:.43,hip:[.116,-.138,-.385],hipR:[.015,.045,-.02],vmFov:58,adsFov:36,
 recoil:[[2.15,.18],[2.25,-.13],[2.4,.21],[2.4,-.16]],
 kick:{z:.044,p:.119,r:.048},drawT:.37,perRound:.47,byRound:true,
 big:1.25,reload:{tac:0,empty:0},casing:0
};

// One payment per seated cartridge. The open hand can drop out of a reload
// between chambers and regrip the weapon for a buffered shot.
const rest=[0,0,0,0,0,0],load=[-.044,.032,.03,.12,.23,-.33];
export const revolverAnim={
 open:{dur:.46,
  root:[[0,...rest],[.42,-.02,.018,.04,.175,.16,-.25],[.7,-.037,.041,.039,.25,.21,-.42],[1,...load]],
  hand:[[0,'s'],[.1,'s'],[.49,'q'],[1,'q']],bolt:[[0,0],[.33,0],[.72,1],[1,1]]},
 round:{
  root:[[0,...load],[.53,-.044,.033,.03,.12,.23,-.33],[.72,-.046,.032,.024,.14,.22,-.31],[1,...load]],
  bolt:[[0,1],[1,1]],round:[[.04,-.061,-.111,.07,.4,.32,0],[.34,-.018,-.022,.045,.17,.1,0],
   [.48,-.002,-.003,.027,.06,.03,0],[.64,0,0,0,0,0,0]],
  hand:[[0,'q'],[.17,'p'],[.64,'p'],[.94,'q'],[1,'q']],ev:[[.64,'in1']]},
 close:{dur:.28,root:[[0,...load],[.53,-.039,.037,.019,.105,.155,-.09],[1,...rest]],
  hand:[[0,'q'],[.34,'q'],[.94,'s'],[1,'s']],bolt:[[0,1],[.32,1],[.65,0],[1,0]],
  ev:[[.65,'latch']]}
};
