const shots=new Map([['rifle','Rifle'],['sniper','Sniper rifle'],['lmg','Machine gun'],['pistol','Pistol'],['bullet','Gunfire']]);
const other=new Map([['fall','Impact'],['fire','Fire'],['knife','Knife'],['explosion','Explosion'],['melee','Close combat']]);

// Angle is relative to the view at impact. Never infer the attacker from
// the nearest guard or use a previous hit for a scripted mission failure.
export function fatalHit(player,story){
 const hit=player?.lastDamage;
 if(!hit||player.alive!==false||story?.failReason)return '';
 const weapon=shots.get(hit.type);
 if(!weapon)return other.get(hit.type)||'';
 if(!Number.isFinite(hit.range)||hit.range<1||!Number.isFinite(hit.angle))return weapon;
 const {angle}=hit,arc=Math.abs(angle);
 const bearing=arc<Math.PI/4?'ahead':arc>3*Math.PI/4?'behind you':angle>0?'on your right':'on your left';
 return weapon+' · '+Math.round(hit.range)+' m · '+bearing
}
// Lost while she still stands: hurt a neighbour, too late, shot a man who had given up. Only the snow slide takes her with it.
export const missed=reason=>!!reason&&reason!=='slide';
