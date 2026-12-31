// Where things are. Metres, with the BMSCE back gate at 0,0: x runs east, z runs south.
// Road lines and building outlines: OpenStreetMap contributors (ODbL).
export const ROADS = {
  cross1: { name: '1st Cross Rd', hw: 3.9, p: [[-83, 5], [-18, 5], [-1, 5], [100, -1], [174.5, -7.2]] },
  bull: { name: 'Bull Temple Rd', hw: 6.5, p: [[174.5, -72], [174.5, 60]] },
  mountSW: { name: 'Mount Joy Rd', hw: 5, p: [[-73, -13], [-83, 5], [-100, 35], [-108.5, 54]] },
  mountS: { name: 'Mount Joy Rd', hw: 3.6, p: [[-108.5, 54], [-112.8, 62.6], [-120.7, 71.6], [-135.2, 88.1], [-152.3, 102], [-170.1, 116.4]] },
  mountNE: { name: 'Mount Joy Rd', hw: 3.3, p: [[-73, -13], [-60.1, -36.2], [-33.7, -78.7], [-10, -118], [1, -151]] },
  main3: { name: '3rd Main Rd', hw: 4.5, p: [[-73, -13], [-74, -54], [-75, -175]] },
  main6: { name: '6th Main Rd', hw: 3.5, p: [[118, -46], [111, -40], [102, -19], [100, -1], [100, 45], [101, 89]] },
  cross2: { name: '2nd Cross Rd', hw: 3.5, p: [[-160, 53], [-108, 52], [-54, 50], [51, 47], [100, 45], [174.5, 41.4]] },
  cross3: { name: '3rd Cross Rd', hw: 3.1, p: [[-186, 97.8], [-150, 97.8], [-138, 100.2], [-62, 100.2]] },
  link: { name: '', hw: 3, p: [[-74, -54], [-124, -54]] },
};
// Kerb lines. Everything outside these is road.
export const BLOCKS = {
  north: [[-69.2, -10.6], [-69.6, -4], [-68.4, 0], [-65.5, 1.1], [-1, 1.1], [93.5, -4.5], [96.2, -5.6], [97, -7.6], [98.5, -19.7], [108, -42.2], [116, -49], [135, -57], [135, -151], [5.4, -151], [-5.8, -116.4], [-30.9, -77], [-57.3, -34.5], [-62.8, -25], [-65.9, -17.5]],
  south: [[-95.6, 37.4], [-81.2, 11.9], [-79.6, 9.6], [-77, 8.9], [-1, 8.9], [93.5, 3.3], [95.6, 4.1], [96.5, 6.2], [96.5, 41.6], [51, 43.5], [-54, 46.5], [-100.7, 48.2]],
  wedge: [[-69.4, -31], [-68.7, -29.4], [-67.6, -30.4], [-35.9, -81.3], [-14, -119.8], [-3.3, -152], [-70.4, -152], [-69.5, -54]],
  west: [[-78.4, -51], [-78, -16], [-87.4, 2.6], [-104.4, 32.6], [-111.9, 47.6], [-113.4, 49.4], [-118, 49.8], [-160, 50], [-160, -48.5], [-124, -51]],
  westN: [[-78.6, -57], [-79.5, -152], [-160, -152], [-160, -54], [-124, -57]],
  ne: [[104.4, -5.3], [164.4, -10.3], [166.8, -11.6], [168, -14], [168, -56], [135, -50], [120.5, -42.8], [114.2, -38], [105.6, -18.3], [103.8, -7]],
  bull: [[181, -72], [222, -72], [222, 60], [181, 60]],
  se: [[105.4, 2.5], [164.4, -2.5], [166.8, -1.4], [168, 1], [168, 38.3], [103.5, 41.4], [103.5, 4.4]],
  south2: [[-62, 97.1], [-134.6, 97.1], [-137, 96.9], [-138.1, 96], [-137.4, 94.5], [-132.7, 90.7], [-112.3, 67], [-109.2, 60.3], [-107, 57.2], [-105.9, 55.7], [-103.6, 55.6], [-54, 53.5], [51, 50.5], [96.5, 48.6], [97.5, 110], [-62, 110]],
  south3: [[-62, 103.3], [-62, 150], [-186, 150], [-186, 133.9], [-167.1, 118.6], [-149.9, 104.6], [-148.2, 103.5]],
  fork: [[-158.6, 101.4], [-186, 101.4], [-186, 124.4], [-171.7, 113]],
  se2: [[103.5, 48.4], [168, 45.3], [168, 110], [104.5, 110]],
  sw: [[-116.3, 57], [-117.6, 62.6], [-137.7, 85.5], [-147.6, 93.5], [-149.6, 94.6], [-186, 94.6], [-186, 56.4], [-118, 56]],
};
/** Named places. Those with `menu` are the buttons on the start screen, in that order; the rest still show their name as you pass. */
export const PLACES = [
  { n: 'BMSCE Back Gate', menu: 1, x: -1, z: 0, v: [-4.6, 1.3, 20] }, { n: 'Toast Masters Cafe', menu: 6, x: 82, z: -6, v: [83.8, 1.1, -14] }, { n: 'S.R. Xerox', menu: 2, x: 77.4, z: -6.6, v: [78, .8, -8] }, { n: 'Yamuna Block (GH5)', x: 55, z: 9, v: [66, 1.5, -98] }, { n: 'MH (Boys’ hostel)', menu: 11, x: -14, z: 11, v: [-17.4, 5.2, 152] }, { n: 'NGH-1 hostel', x: 69, z: -5, v: [73.6, .4, -18] },
  { n: 'Momo stall', x: -57, z: 11, v: [-54, 5.6, 205] }, { n: 'Szechuan Dragon', menu: 3, x: -66, z: -42, v: [-73.5, -27, 25] }, { n: 'Just Bake', menu: 7, x: -68, z: -40, v: [-73.8, -44.5, 128] }, { n: 'Hanumanthanagara Biryani', x: -68, z: -50, v: [-75.5, -56, 135] }, { n: 'Mini Punjabi Dhaba', menu: 12, x: -68, z: -60, v: [-74.5, -60.5, 100] },
  { n: 'SVC Bank', x: -81, z: -42, v: [-72.4, -43.5, -78] }, { n: 'Utsav', menu: 9, x: -48, z: -64.6, v: [-45.2, -63.1, 300] }, { n: 'Anda Ka Funda', menu: 8, x: -46, z: -68, v: [-43.4, -65.9, 300] }, { n: 'Apna Dhaba', x: -70, z: -68, v: [-74.4, -63.6, 52] }, { n: 'MK Dosa Point', menu: 5, x: -80.5, z: -85, v: [-73.4, -83.4, -92] }, { n: 'Sagar Xerox', x: -80, z: -18.5, v: [-75.4, -17.6, -88] }, { n: 'TeaDay', menu: 4, x: -127, z: 86.5, v: [-131.2, 79.4, 153] }, { n: 'Neighbourhood Deli', menu: 10, x: -135.6, z: 82, v: [-130.5, 80.5, -107] }, { n: 'BSK Dum Biryani', x: -140.8, z: 86, v: [-137, 90, 316] },
  { n: 'Chats Point', x: 151.8, z: 0, v: [148.6, -4.4, 142] }, { n: 'Harish Fruits', x: 165.6, z: 6.4, v: [171, 5.2, 268] },
];
/** Shifts a line sideways. Positive is to the right of travel. */
export function offset(p, d, closed) {
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = closed || i ? p[(i - 1 + n) % n] : null, b = p[i], c = closed || i < n - 1 ? p[(i + 1) % n] : null, u = (s, t) => { const x = t[0] - s[0], z = t[1] - s[1], l = Math.hypot(x, z); return [-z / l, x / l]; };
    const r = a && c ? (() => { const s = u(a, b), t = u(b, c), k = 1 + s[0] * t[0] + s[1] * t[1]; const f = Math.min(2.2, 1 / Math.max(k, .2)); return [(s[0] + t[0]) * f, (s[1] + t[1]) * f]; })() : u(a || b, a ? b : c);
    out.push([b[0] + r[0] * d, b[1] + r[1] * d]);
  }
  return out;
}
export const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export function inside(p, x, z) { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; }
/** Steps along a line, giving position and direction every `step` metres. */
export function* walk(p, step, from = 0) { let left = from; for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], dx = p[i + 1][0] - a, dz = p[i + 1][1] - b, L = Math.hypot(dx, dz); while (left <= L) { yield { x: a + dx * left / L, z: b + dz * left / L, dx: dx / L, dz: dz / L }; left += step; } left -= L; } }
