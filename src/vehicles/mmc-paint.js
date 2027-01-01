// MMC Works original car-body sRGB texture: 11,130,925 pixels of 4096².
// Tint only the paint mask. Keep the atlas stripes, chrome and trim independent.
export const MMC_RED=0x891414;
const paints=[MMC_RED,0x315474,0xe9e6d9,0x33483d,0x574451,0xb07846];
export const mmcPaint=index=>paints[index%paints.length];
