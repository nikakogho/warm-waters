// MMC Works original car-body sRGB #891414: 11,130,925 pixels of 4096².
// Tint only the paint mask. Keep the atlas stripes, chrome and trim independent.
// The adapted finish has lower metalness and a brighter diffuse response.
// Matched daylight side-view median R rose from 106 to 176 at source RGB.
export const MMC_RED=0x580c0c;
const paints=[MMC_RED,0x315474,0xe9e6d9,0x33483d,MMC_RED,0xb07846];
export const mmcPaint=index=>paints[index%paints.length];
