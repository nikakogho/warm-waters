// Every number that decides how a vehicle drives, breaks and hurts. Metres, seconds, kilograms, radians. Local axes: +x right, +y up, -z forward;
// the origin is the centre of mass, CAR.ride above flat ground.
export const STEP=1/120;                                  // fixed physics step: same result at any frame rate
export const CAR={mass:1150,inertia:[1500,1900,720],gravity:14,ride:.62,
 wheel:{r:.38,w:.24,x:.74,front:-1.18,rear:1.14,top:.15},  // hub x/z, and where the suspension starts
 susp:{len:.90,k:31000,c:3100,bump:.27,kBump:120000,max:22000},
 // grip: share of the wheel load a tyre can hold. Past `peak` slip angle it drops to `slide`: that is the controllable drift
 grip:{front:1.02,rear:1.06,peak:.13,slide:.80,fade:.55,handbrake:.36,roll:.62,off:{dirt:.80,grass:.74,metal:.8,wood:.85}},
 drive:{accel:6.6,power:64,vmax:25,rev:7,revAccel:5,rear:.58,brake:11.5,coast:.9,park:9,drag:.0036,hand:.75},
 steer:{max:.60,lat:11,slack:.085,rate:3.1,back:4.6,assist:.55},     // max angle falls with speed so that about `lat` m/s2 can be asked for
 damp:{yaw:.9,roll:1.6,air:1.1,level:3.2},
 body:{bounce:.12,rub:.28,spin:.55},                       // wall hits: restitution, scraping friction, share of the hit that turns the car
 // collision spheres [x,y,z,r]
 hull:[...[-1.52,-.52,.5,1.44].flatMap(z=>[[-.5,.06,z,.38],[.5,.06,z,.38]]),[-.5,.36,-.8,.2],[.5,.36,-.8,.2],[-.62,.94,.72,.12],[.62,.94,.72,.12]],
 box:[[-.86,-.22,-1.9,.86,.40,1.86]],                      // what bullets hit: the tub; heads and chests above it are open
 cabin:[-1.1,-.6,-2.1,1.1,2.1,2.1],                        // shots that start inside this never hit their own vehicle
 seats:{driver:[-.38,-.10,.20],gunner:[.10,-.02,1.10]},    // floor points
 eye:[-.38,.90,.20],wheelAt:[-.38,.56,-.32],flipTime:1.6};
export const HULL={health:320,smoke:.55,fire:.26,burn:15,            // health points; fractions; points lost per second when burning (bullets then count `burnt` as much, so there is time to get out)
 bullet:{pistol:10,ak:9,carbine:42,crossbow:20,smg:10,shotgun:5,lmg:13,enemy:9},burnt:.3,cover:.32,crash:[7,6.5],         // crash: free speed, points per m/s above it; how far one is heard: see crashNoise
 blast:{r:6.5,dmg:150},scale:250,rocket:1.7,push:7.5};                 // own explosion; points at the heart of somebody else's explosion; shove m/s
// tyres: share of the air lost per second by weapon; drop of the hub on the rim; grip, rolling drag and drive left on a flat;
// speed a crew still dares per flat; share of soldiers' hits that puncture; share of a tyre hit that reaches the hull
export const TYRE={leak:.8,rate:{pistol:.5,smg:.5,ak:.8,carbine:1.4,crossbow:.6,shotgun:1.2},drop:.09,grip:.56,drag:.085,drive:.5,crew:.8,enemy:.34,hull:.3,blast:.72,patched:.6,knock:.03};                    // knock: step in metres that is heard and felt
// engine: points of bullet damage it takes; thresholds; pull left just before it dies; seconds between and during cut-outs;
// share of soldiers' hits that reach it; crash: share lost per m/s above the free crash speed; condition after a roadside fix; seconds of work
export const ENGINE={hp:150,rough:.6,stall:.28,pull:.45,every:[5,10],out:[.9,1.9],enemy:.5,crash:.035,patched:.6,work:4,crank:.7,roll:.3};   // crank: seconds of starter before it pulls; roll: what is left of the engine's braking with the engine off
// windows: free crash speed before the glass on that side goes; reach of a blast as a share of its radius
export const GLASS={crash:8.5,blast:.75};
// taking cars: reputation for an empty car in a liberated district, and for dragging a driver out anywhere; seconds of work, then until the player is in;
// speed at which a door can be opened; how near he makes a driver wait; metres: noise, next car of that kind, driver out of sight, and refilling the traffic
export const THEFT={empty:4,driver:12,pull:.8,board:.8,crew:.9,crewSpeed:3,stagger:2.6,slow:1.3,wait:2.7,noise:24,apart:60,daze:.7,run:3.9,gone:70,hidden:220,room:28};
// mounted gun of the green scouts: pivot in body coordinates; rounds per car; seconds per shot; heat per shot, cooling per second after `rest`,
// heat at which a jammed gun works again; spread in degrees free and aimed, added by a burst and by driving; kick in degrees; traverse and elevation in radians;
// share of enemy damage that reaches him (at the wheel HULL.cover); grips and muzzle around the pivot; def: ballistics of one round
export const MOUNT={belt:120,rate:.105,heat:.029,cool:.24,rest:.35,ready:.35,spread:[.75,.3],bloom:.6,shake:.7,kick:.2,yaw:2.2,pitch:[-.5,.75],cover:.65,loud:85,
 pivot:[0,1.13,.72],eye:[.27,.182],back:.62,grip:[.085,0,.285],muzzle:[0,.065,-.87],def:{dmg:32,range:260,falloff:[45,140,.65]}};
// motorcycle: share of a car's mass in collisions; share of enemy damage that reaches the rider; hull strength; greatest lean and lean on the stand (radians);
// stiffness and damping of the balance; extra yaw damping, against weaving; pull to its side when knocked over; hit in m/s that throws him off, damage per m/s above `soft`; hit that knocks a parked one over
export const BIKE={mass:.3,cover:.9,armor:.4,lean:.74,stand:.17,k:95,c:17,yaw:4,fall:26,thrown:6.5,soft:4,hurt:4.2,knock:3.5,drive:{accel:8.2,power:92,vmax:33,brake:10.5,revAccel:1.6,rev:1.4}};
export const RAM={min:3,kill:6.5,per:22,player:7,lift:2.6};  // running people over: speeds m/s, damage per m/s
export const CREW={cruise:11,chase:23,lat:7.5,look:[7,.55],spot:85,forget:14,gap:9,side:4.2,near:32,stop:17,bail:26,stuck:1.5};

// metres at which soldiers hear a crash at v m/s: a knock turns heads nearby, a real accident a whole street
export const crashNoise=v=>Math.min(75,18+v*2+Math.max(0,v-7)*2.5);
