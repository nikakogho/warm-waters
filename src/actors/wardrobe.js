// Ten coordinated outfits per street body. Tops and trousers use the two
// woven channels of the original scan. Sweaters 1 and 2 sit over separately
// tailored skirts, so only the pullover changes there. The cardigan
// scan maps a left finger to the lower garment atlas: keep that dye off.
const palettes=[
 // Flat cap
 [[0x694735,0x383d49],[0x355474,0x54473b],[0x976548,0x28394a],[0x4a6647,0x433d37],[0x823e42,0x534c44],
  [0xb1a288,0x3b4658],[0x346663,0x4b4238],[0x494050,0x70604e],[0x77818c,0x403737],[0x9d7a30,0x313c3e]],
 // Wine skirt
 [[0x2f7981],[0xc7b587],[0x465986],[0x7a4868],[0x8b9c69],
  [0xa85338],[0x484039],[0x8bb6bd],[0xde9b44],[0xb47e91]],
 // Navy skirt
 [[0x754e7d],[0xc98354],[0x41785b],[0x8a3c41],[0xbab5a9],
  [0x495381],[0x9fb585],[0x633d29],[0xa97b2e],[0x599fa2]],
 // Scarf
 [[0xb68131,0x48443f],[0x335371,0x675342],[0x863941,0x2f3848],[0x5f825f,0x393533],[0xb5aa91,0x55515d],
  [0x644d74,0x3b4046],[0x477f89,0x613f2f],[0x8a5d43,0x354948],[0x363941,0x887557],[0x8198ae,0x4a443d]],
 // Cardigan
 [[0xb15138],[0x427763],[0x8e638a],[0x42588a],[0xb4a474],
  [0x703644],[0x75a5a5],[0x676635],[0xc88a73],[0x3e4147]],
 // Apron
 [[0x406c55,0x514636],[0xb99a67,0x444050],[0x455b89,0x3e3a38],[0x924748,0x4e5145],[0x869caa,0x443e37],
  [0x433e49,0x6c5e4c],[0x7c7960,0x374451],[0xc5bca0,0x3a3d42],[0x307b7a,0x513f36],[0x704962,0x3a3c41]]
];

export function outfitFor(key,{outfit,id}={}){
 if(!/^civilian[0-5]$/.test(key))return null;
 if(Number.isInteger(outfit)&&outfit>=0&&outfit<10)return outfit;
 let seed=0;
 for(const c of String(id??''))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 return seed%10
}

// The first body group holds clothing in all six recipes. Keep its skin,
// hair, face and any other groups intact. No change to the geometry key.
export function dressedBody(body,key,outfit){
 if(outfit==null)return body;
 const [top,legs]=palettes[Number(key.at(-1))][outfit];
 const [torso,...other]=body,tint={...torso.tint,top};
 if(legs!=null)tint.legs=legs;
 return [{...torso,tint},...other]
}
