// The hire counter faces the Vera-bound kerb between avenue metres 2190
// and 2215, before the Metro checkpoint. Coordinates in the survey's
// Royal Bath frame. Preserve a clear pedestrian lane past both cars.
import {CatmullRomCurve3,Vector3} from 'three';
import {roadHeight} from './ribbon.js';

const stop=[-1651.07,-1696.5],contact=[-1674.33,-1720.48],annex=[-1724.71,-1772.14];
// Two turns in the wide section of the avenue. The last straight lets
// both drivers pull into the same kerb, facing up the street.
const loop=[stop,[-1655.29,-1699.19],[-1663.23,-1701.78],[-1671.82,-1706.7],
 [-1678.01,-1712.48],[-1683.24,-1718.82],[-1686.9,-1724.13],[-1689.75,-1726.35],
 [-1693.55,-1725.94],[-1695.97,-1722.97],[-1695.45,-1718.95],[-1691.18,-1712.74],
 [-1684.48,-1705.67],[-1676.79,-1700.05],[-1666.02,-1692.51],[-1657.8,-1686.81],
 [-1649.59,-1681.11],[-1640.93,-1675.13],[-1629.24,-1670.47],[-1620.24,-1666.75],
 [-1612.85,-1663.03],[-1609.29,-1662.45],[-1606.14,-1664.62],[-1605.43,-1668.38],
 [-1607.8,-1671.66],[-1616.38,-1675.97],[-1627,-1679.76],[-1634.98,-1682.56],
 [-1639.6,-1687.19],[-1644.83,-1692.17]];
function circuit(){
 const curve=new CatmullRomCurve3(loop.map(([x,z])=>new Vector3(x,0,z)),true);
 curve.arcLengthDivisions=loop.length*20;
 const length=curve.getLength(),n=Math.ceil(length/.9),step=length/n;
 const pts=Array.from({length:n},(_,i)=>{
  const p=curve.getPointAt(i/n);p.y=roadHeight(p.x,p.z);return p
 });
 return {length,step,pts}
}
export const SITE={
 stop,loop,road:circuit(),desk:[-1647.99,-1700.94],radio:[-1652.1,-1703.79],publish:[-1656.21,-1706.64],
 contact,keys:[-1677.62,-1724.71],hearing:[-1671.46,-1717.69],
 annex,commander:annex,challenge:[-1727.21,-1776.4],
 walk:[[-1649.42,-1698.88],[-1653.53,-1701.73],[-1657.63,-1704.59],[-1663.92,-1709.56],
  [-1669.3,-1713.43],[-1674.31,-1718.98]],
 // Bride, groom, hired driver, photographer and the two other claimants.
 guests:[[-1637.75,-1695.53],[-1636.93,-1694.96],[-1645.85,-1697.01],
  [-1639.85,-1691.63],[-1677.13,-1720.62],[-1679.28,-1723.58]]
};
