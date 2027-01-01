// Key by seed and first corner because some survey seeds repeat.
// Offset in metres along the facade tangent (nz, -nx) from the door bay centre.
// Sill rises from pavement at the shifted centre. Spine lengths and offsets
// are tuned together against the metre grid for ascent and descent.
// 36198 and 47911 sit on the old-town terrain blend. Their sills
// clear the uphill side of the landing, not just the door centre.
export const surveyLots=[
 // Liberty
 {id:12807,corner:[-705.4,-555.9],edge:4,side:-1,offset:-0.5,sill:0.11000308562285895,spine:3.35},
 {id:28011,corner:[-888.2,-657.1],edge:2,side:-1,offset:-0.875,sill:0.08,spine:3.35},
 {id:34786,corner:[-821.4,-608.2],edge:0,side:-1,offset:0.75,sill:0.08,spine:3.8},
 {id:55805,corner:[-864.6,-485.9],edge:10,side:-1,offset:-0.5,sill:0.08,spine:3.35},
 // Rustaveli
 {id:13978,corner:[-1468.5,-1536.3],edge:2,side:-1,offset:-0.75,sill:0.08,spine:3.35},
 {id:19222,corner:[-1434,-1497.1],edge:1,side:-1,offset:0.75,sill:0.08051430353717677,spine:3.35},
 {id:19360,corner:[-1674,-1723.3],edge:4,side:-1,offset:-0.75,sill:0.08,spine:3.35},
 {id:24361,corner:[-1386.9,-1646.9],edge:2,side:-1,offset:0.125,sill:0.08,spine:3.35},
 {id:32951,corner:[-1208.5,-1062.2],edge:4,side:-1,offset:-0.75,sill:0.3416414260649302,spine:3.55},
 {id:33662,corner:[-1635.1,-1656.4],edge:9,side:-1,offset:0.125,sill:0.08,spine:3.8},
 {id:37117,corner:[-1191.6,-988.6],edge:7,side:-1,offset:-0.5,sill:0.3982239776961817,spine:3.8},
 {id:39374,corner:[-1284.7,-1385.6],edge:1,side:-1,offset:-0.25,sill:0.09310115824238181,spine:3.35},
 {id:45395,corner:[-1136.6,-1042.4],edge:14,side:-1,offset:0.5,sill:0.1045850343565516,spine:3.35},
 {id:61234,corner:[-1159.1,-1077.8],edge:8,side:-1,offset:-0.125,sill:0.08,spine:3.35},
 {id:62617,corner:[-1427.9,-1406.8],edge:13,side:-1,offset:-0.75,sill:0.13828370277233942,spine:3.35},
 // Vera
 {id:9148,corner:[-1871.1,-2185.2],edge:5,side:-1,offset:-0.5,sill:0.11569286850551037,spine:3.35},
 {id:21264,corner:[-1898.3,-2125.6],edge:6,side:-1,offset:0.5,sill:0.08,spine:3.8},
 // Mast
 {id:21502,corner:[-1354.6,-845],edge:2,side:-1,offset:-0.875,sill:0.16719405574673202,spine:3.35},
 {id:21507,corner:[-1407.7,-844.7],edge:1,side:1,offset:0,sill:0.46,spine:3.35},
 // Layout 13. A stepped address still measures offset from the whole face.
 // One-piece frontage
 {id:8704,corner:[-1221.1,-876.2],edge:23,side:1,offset:-0.75,sill:0.368,spine:3.35,v:13},
 {id:18019,corner:[-1455.2,-686.4],edge:20,side:-1,offset:0,sill:0.07,spine:3.35,v:13},
 {id:32437,corner:[-1176.7,-808.8],edge:18,side:-1,offset:0.5,sill:0.219,spine:3.8,v:13},
 {id:33314,corner:[-1396.6,-795.2],edge:0,side:1,offset:-1,sill:0.281,spine:3.35,v:13},
 {id:47911,corner:[-598.3,-194.6],edge:3,side:-1,offset:-2.5,sill:0.52,spine:3.35,v:13},
 // Stepped frontage
 {id:9144,corner:[-1854.6,-2082.3],edge:8,side:-1,offset:-7.5,sill:0.26,spine:3.35,v:13},
 {id:9500,corner:[-1635.1,-1880],edge:15,side:-1,offset:0,sill:0.234,spine:3.35,v:13},
 {id:13094,corner:[-1351.8,-798.7],edge:2,side:-1,offset:12,sill:0.314,spine:3.35,v:13},
 {id:19584,corner:[-1934.8,-1960],edge:8,side:-1,offset:0,sill:0.319,spine:3.35,v:13},
 {id:22763,corner:[-1216.7,-770],edge:18,side:-1,offset:1.5,sill:0.494,spine:3.35,v:13},
 {id:27387,corner:[-1890.1,-1941.5],edge:3,side:-1,offset:1.5,sill:0.318,spine:3.35,v:13},
 {id:40684,corner:[-1695.2,-2020.7],edge:0,side:-1,offset:0,sill:0.2,spine:3.35,v:13},
 {id:54635,corner:[-1024.5,-564.6],edge:4,side:-1,offset:1.5,sill:0.182,spine:3.35,v:13},
 {id:57541,corner:[-1301.1,-1118.4],edge:0,side:-1,offset:0,sill:0.3,spine:3.35,v:13},
 {id:58997,corner:[-1170.5,-1114.8],edge:10,side:-1,offset:0,sill:0.211,spine:3.35,v:13},
 {id:62450,corner:[-1204.9,-749.8],edge:9,side:-1,offset:0,sill:0.485,spine:3.35,v:13},
 // Narrow core
 {id:19074,corner:[-1484.1,-823.3],edge:8,side:0,offset:3.75,sill:0.316,spine:3.51,small:true,v:13},
 {id:28790,corner:[-1835.4,-2131.8],edge:3,side:-1,offset:0.25,sill:0.07,spine:3.08,small:true,v:13},
 {id:36198,corner:[-566.7,-182.8],edge:1,side:-1,offset:-1,sill:0.64,spine:3.51,small:true,v:13},
 {id:40699,corner:[-1720,-2077.2],edge:2,side:-1,offset:-0.25,sill:0.16106969234375162,spine:3.51,small:true,v:13},
 // Kostava, across the court
 {id:19161,corner:[-1978.9,-1997.1],edge:6,side:-1,offset:4,sill:0.309,spine:3.35,v:13},
 // Layout 15. Tall blocks first, including narrow rear landings.
 {id:13255,corner:[-1308.5,-816],edge:10,side:1,offset:0,sill:0.313,spine:3.35,v:15},
 {id:15644,corner:[-1969.8,-2008.9],edge:0,side:-1,offset:-3.5,sill:0.297,spine:3.35,v:15},
 {id:21943,corner:[-1827.6,-1945.8],edge:1,side:-1,offset:0,sill:0.158,spine:3.35,v:15},
 {id:23406,corner:[-1690.8,-1841],edge:6,side:0,offset:-4.5,sill:0.228,spine:3.51,small:true,v:15},
 {id:32950,corner:[-1237.4,-1110.4],edge:2,side:0,offset:0,sill:0.294,spine:3.35,v:15},
 {id:53815,corner:[-1505.9,-808.5],edge:2,side:0,offset:-2,sill:0.315,spine:3.35,v:15},
 {id:53823,corner:[-1405.4,-840],edge:2,side:0,offset:-1.75,sill:0.377,spine:3.08,small:true,v:15},
 // Four-storey blocks. Keep the Liberty and Vera raid doorways free.
 {id:2261,corner:[-935.8,-968.3],edge:0,side:-1,offset:0,sill:0.106,spine:3.35,v:15},
 {id:6798,corner:[-1338.3,-1313.8],edge:7,side:-1,offset:0,sill:0.26,spine:3.35,v:15},
 {id:9504,corner:[-1791.1,-2082.6],edge:4,side:-1,offset:0,sill:0.229,spine:3.35,v:15},
 {id:13179,corner:[-830.7729234928458,-322.5139270522002],edge:10,side:1,offset:4,sill:0.07,spine:3.35,v:15},
 {id:16724,corner:[-1226,-1164.5],edge:3,side:-1,offset:0,sill:0.248,spine:3.35,v:15},
 {id:16729,corner:[-1274.5,-1226.8],edge:2,side:-1,offset:0,sill:0.252,spine:3.35,v:15},
 {id:16732,corner:[-1254.2,-1283.2],edge:7,side:-1,offset:0,sill:0.187,spine:3.35,v:15},
 {id:19220,corner:[-1412.7,-1448.5],edge:6,side:-1,offset:0,sill:0.072,spine:3.35,v:15},
 {id:23412,corner:[-1701.5,-1844.6],edge:4,side:-1,offset:0,sill:0.167,spine:3.35,v:15},
 {id:27384,corner:[-1831.1,-1898.4],edge:0,side:-1,offset:2,sill:0.309,spine:3.35,v:15},
 {id:39728,corner:[-1775,-2172.3],edge:4,side:1,offset:-1,sill:0.096,spine:3.35,v:15},
 {id:39734,corner:[-1777.4,-2131.6],edge:3,side:-1,offset:0,sill:0.124,spine:3.35,v:15},
 {id:40677,corner:[-1727.2,-1996],edge:7,side:-1,offset:0,sill:0.303,spine:3.35,v:15},
 {id:51569,corner:[-1809.8,-2107.6],edge:6,side:-1,offset:0,sill:0.216,spine:3.35,v:15},
 {id:54117,corner:[-1083.7,-512.2],edge:1,side:-1,offset:0,sill:0.401,spine:3.35,v:15},
 {id:59002,corner:[-1148.6,-1169.1],edge:2,side:-1,offset:0,sill:0.181,spine:3.35,v:15},
 {id:59008,corner:[-1132.8,-1186.1],edge:7,side:-1,offset:-0.25,sill:0.159,spine:3.35,v:15},
 {id:59196,corner:[-648.8,-499.3],edge:2,side:1,offset:-1,sill:0.116,spine:3.35,v:15},
 {id:61058,corner:[-934.5,-382.6],edge:12,side:-1,offset:0,sill:0.18,spine:3.35,v:15},
 {id:61062,corner:[-986.8,-451.8],edge:5,side:-1,offset:0,sill:0.122,spine:3.35,v:15},
 {id:61239,corner:[-1519,-1498.9],edge:13,side:-1,offset:0,sill:0.07,spine:3.35,v:15},
];
