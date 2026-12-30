// Bone table and rest joints (metres, before per-character scale). Every bone has identity rest rotation.
export const B={hips:0,spine:1,chest:2,neck:3,head:4,jaw:5,lid:6,clavR:7,armR:8,foreR:9,handR:10,faR:11,fbR:12,thR:13,clavL:14,armL:15,foreL:16,handL:17,faL:18,fbL:19,thL:20,thighR:21,shinR:22,footR:23,toeR:24,thighL:25,shinL:26,footL:27,toeL:28,weapon:29,mag:30,skirtF:31,skirtB:32};
export const NB=33;
// Left wrist space. Centre of the strap between palm and curled digits.
export const LINEN_GRIP=[.028,-.076,.002];
export const EYE=[.0315,1.668,-.067]; // eye centre
const R=[[0,.97,0,-1],[0,1.09,0,0],[0,1.25,.005,1],[0,1.475,.018,2],[0,1.565,.008,3],[0,1.615,.0,4],[0,EYE[1],EYE[2],4],
 [.03,1.44,.005,2],[.19,1.43,.008,7],[.19,1.145,.008,8],[.19,.888,.008,9],[.185,.796,.008,10],[.185,.752,.008,11],[.178,.860,-.026,10],
 [-.03,1.44,.005,2],[-.19,1.43,.008,14],[-.19,1.145,.008,15],[-.19,.888,.008,16],[-.185,.796,.008,17],[-.185,.752,.008,18],[-.178,.860,-.026,17],
 [.095,.93,.0,0],[.095,.50,-.004,21],[.095,.09,.012,22],[.095,.03,-.115,23],[-.095,.93,.0,0],[-.095,.50,-.004,25],[-.095,.09,.012,26],[-.095,.03,-.115,27],
 [0,0,0,-1],[0,-.02,-.16,29],[0,1.0,-.02,0],[0,1.0,.02,0]];
export const RX=new Float32Array(NB*3),PAR=new Int8Array(NB),OFF=new Float32Array(NB*3);
R.forEach((r,i)=>{RX[i*3]=r[0];RX[i*3+1]=r[1];RX[i*3+2]=r[2];PAR[i]=r[3];const p=r[3]>=0?R[r[3]]:[0,0,0];OFF[i*3]=r[0]-p[0];OFF[i*3+1]=r[1]-p[1];OFF[i*3+2]=r[2]-p[2]});
export const LEN={upper:.285,fore:.257,thigh:.43,shin:.41,ankle:.09};
