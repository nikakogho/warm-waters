// Every number that decides how skiing, the lift and the ski camera feel. Metres, seconds, radians unless a name says otherwise.
import {ONE_HAND} from '../weapons/defs.js';
export const STEP=1/120;                                  // longest physics step; a frame is cut into equal parts no longer than this
export const SKI={
 gravity:11.5,                                            // a little more than life: jumps stay readable, slopes pull well
 // air resistance (deceleration = k * v^2) by stance, and how fast stances blend
 drag:{stand:.0078,tuck:.0034,brake:.0125,air:.0022},stance:5,tuckFrom:6.5,
 // surfaces: mu sliding friction, grip = largest sideways hold in m/s2 (edges), plough = braking of a full snowplough, pivot = how easily skis swing round at low speed
 snow:{piste:{mu:.045,grip:9.6,plough:6.2,pivot:1},ice:{mu:.022,grip:5.0,plough:3.4,pivot:1.25},powder:{mu:.105,grip:7.4,plough:7.5,pivot:.62}},
 powderDrag:.0062,sink:.17,                               // extra k in deep snow; how deep skis ride in it
 // turning: lean builds towards the key; ask is the sideways push asked for at full lean. Past the grip of the snow the tails break away and it becomes a skid
 turn:{lean:4.6,back:6.4,hold:.72,overT:.55,ask:12.4,cost:.17,pivot:2.5,pivotTo:8.5,maxRate:2.7,plough:.62,gun:.72,tuck:.62},
 mouse:{dead:.05,full:.42,off:1.15,gain:.72},             // steering by looking: nothing below dead, most at full, fades out again by off (then you are looking around, not steering)
 stop:{angle:1.36,rate:5.2,grip:1.12},                    // hockey stop: skis thrown across, how fast, and how hard the edges bite then
 pole:{period:.92,push:.42,force:8.6,top:6.6,skate:8.2,skateForce:7.4,climb:1.5},   // seconds per stroke, share of it that pushes, m/s2, speeds where it stops helping
 hop:{v:3.1,charge:1.25,time:.45,coyote:.12},             // jump: base speed, extra when held, how long to charge
 absorb:5.5,                                              // legs hold the skis on the snow through dips up to this pull (m/s2): higher = fewer unwanted take-offs
 air:{spin:2.5,align:2.2},                                // turning in the air, self-correction towards the direction of flight
 land:{soft:4.2,rough:7.6,fall:11.5,yawOk:.32,yawFall:.98,keep:.55,powder:1.45},     // m/s into the snow; radians skis are off the direction of flight; powder forgives by this factor
 fall:{slide:3.6,time:1.35,up:.75,quick:.55,hurt:3.2,grace:1.6},    // sliding friction, seconds down, seconds getting up, a key press shortens, damage per m/s over the limit
 hit:{fall:6.5,hurt:4.4,free:9,scrape:.35},               // running into things: speed into the object that throws you, damage per m/s above `free`
 on:{time:1.15,maxSpeed:1.2},                             // clipping skis on or off
 wade:.62,
 // tricks: hold jump again in the air. rate and spin in rad/s, soon = how fast they start, home = how fast a released flip finishes its turn; need = seconds a grab must last;
 // okFlip/fallFlip = radians off upright at landing: still clean / thrown; boost = m/s for a clean one, more = extra per further turn, top = never above this speed
 trick:{rate:7.8,spin:7.4,soon:10,home:7,align:5.5,need:.3,okFlip:.42,fallFlip:1.05,boost:2.2,more:1.1,most:4.8,top:29},
 // a grown man on the back: factors on the numbers above; up = seconds longer to get up
 man:{lean:.60,turn:.70,plough:.66,stop:.66,pole:.62,hop:.5,fall:.90,up:.9}};
// The man on the back: how much each kind of roughness hurts (his state runs 0 fine .. 1), what heals it, and the steps he goes through
export const MAN={land:{from:4.2,per:.085,most:.36},fall:.38,hit:.10,skid:.055,skidFrom:.62,fast:16,shake:.045,mend:.030,rest:.016,calm:2.2, // per m/s over `from`; per second of hard skidding; per second of shaking faster than `fast` m/s; per second of smooth skiing, of standing; seconds after a knock before it heals
 steps:[.25,.55,.85],cap:[.50,.80,.95,1],settle:4,gap:1.3,again:9,rough:.10,strikes:2};                                      // one knock never costs more than one step. Silent for `settle` seconds, he can take `strikes`-1 more knocks above `rough`; `again` calm seconds forgive one                                               // walking speed in deep snow
export const AIM={away:2.6,oneHand:ONE_HAND,      // seconds before the poles come back; guns for one hand
 // sway in radians: glide = straight and calm, carve = at full lean, bump = per m/s of chatter
 sway:{one:{glide:.0035,carve:.020},two:{glide:.0050,carve:.062}},steady:.18,  // `steady`: lean below this counts as a straight glide
 spread:{one:[.12,.75],two:[.10,2.3]}};                   // share of a gun's moving spread: [straight, full carve]
export const VIEW={eye:{stand:1.50,tuck:1.03,brake:1.38,sit:.82,down:.42},roll:.155,side:.30,ahead:.10,fov:15,fovAt:27,tuckFov:4,rumble:.0042,
 rest:-.10,follow:.62,recentre:1.5,recentreAfter:1.4,man:{eye:-.09,lag:.085,dip:1.7,bob:.018},comfort:{roll:.28,fov:.25,rumble:0,dip:.45,flip:.13}};       // settings.skiComfort scales these
export const LIFT={speed:6.2,station:1.15,ramp:26,spacing:42,gauge:3.4,wheel:1.7,hang:3.05,seat:.50,ease:1.5,drop:4.2,push:3.2,swing:.05};  // m/s on the line and in the stations, metres of slowing down, chair spacing, half distance between the ropes...
