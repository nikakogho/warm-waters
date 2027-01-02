// Per-type constants (difficulty multiplies on top) and small math helpers.
// range m of sight; acc hit chance at full ramp, point blank, still target; burst [min,max]; rate shots/s; gap s between bursts
export const TYPES={
 rifleman:{health:100,range:70,acc:.62,dmg:11,burst:[3,5],rate:8,gap:[.55,1.1],mag:30,walk:1.35,run:4.4,head:4,weapon:'rifle'},
 officer:{health:110,range:75,acc:.45,dmg:12,burst:[1,3],rate:3.5,gap:[.8,1.5],mag:12,walk:1.25,run:4.2,head:4,weapon:'pistol'},
 heavy:{health:300,range:60,acc:.44,dmg:9,burst:[9,16],rate:10,gap:[1.3,2.2],mag:80,walk:1.1,run:2.2,head:2,weapon:'lmg'},
 shield:{health:170,range:55,acc:.54,dmg:12,burst:[2,4],rate:4.5,gap:[.75,1.3],mag:14,walk:1.15,run:3.1,head:3.5,weapon:'pistol',shielded:true},
 sniper:{health:80,range:130,acc:.85,dmg:46,burst:[2,3],rate:3,gap:[1.2,2],mag:10,walk:1.3,run:4.2,head:4,weapon:'sniper'}};
export const PART={head:0,body:1,torso:1,chest:1,arms:.7,arm:.7,legs:.65,leg:.65}; // head comes from the type
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const rnd=(a,b)=>a+Math.random()*(b-a);
export const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
export const yawTo=(a,b)=>Math.atan2(-(b.x-a.x),-(b.z-a.z));
export const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const d3=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
