// What shows of the hostels through the closed back gate: two brick towers, the lawn, the first stretch of drive. Nobody can walk in.
// Laid out from OpenStreetMap outlines; proportions and planting from a public 360 photo of the inner road (March 2018).
import * as THREE from 'three';
import { At, T, bg, EN, rng } from './core.js';
import { offset, walk } from './layout.js';
import { dirAngle } from './street.js';
import { building } from './buildings.js';
import { roadFace } from './mountjoy.js';

export const INNER = [[.2, -1.4], [-1.6, -8], [-2.6, -17], [-2.2, -30], [.4, -43], [1.6, -47]]; // centre of the inner road
const HW = 3.1, BRICK = '#a8745c', CONC = '#8f8273';
const sheet = (b, mat, col, pts, y) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])))); g.rotateX(-Math.PI / 2); new At(b).geo(mat, col, g, 0, y, 0); };
const smooth = p => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1]))).getSpacedPoints(40).map(v => [v.x, v.z]);

/** Brick panels between concrete piers: big steel windows, slit windows, or stacked balconies with solid parapets. */
function towerFace(a, L, H, { fh, floors, i }) {
  a.box('brick', BRICK, 0, 0, -.1, L, H, .2);
  const n = Math.max(1, Math.round(L / 3.7)), s = L / n, r = rng(Math.round(L * 37) + i * 5);
  for (let j = 0; j < n; j++) {
    const x = (j - (n - 1) / 2) * s, kind = n === 1 ? 'slit' : ['win', 'slit', 'balc', 'win', 'slit'][(j + i * 2) % 5];
    a.box('plain', '#231f1c', x, .35, .02, s - .7, 2.1, .04); a.box('concrete', '#7d7265', x, 0, .05, s - .5, .35, .1);
    for (let k = 1; k < 5; k++) a.box('iron', '#4b443c', x - (s - .7) / 2 + (s - .7) * k / 5, .35, .06, .03, 2.1, .03);
    for (let f = 1; f < floors; f++) {
      const y = f * fh;
      if (kind === 'win') {
        a.box('concrete', CONC, x, y - .1, .02, s - .3, fh + .02, .1); a.box('glass', '#39444a', x, y + .75, .08, s - .9, 1.85, .05);
        for (let k = 0; k <= 4; k++) a.box('iron', '#3a3734', x - (s - .9) / 2 + (s - .9) * k / 4, y + .75, .12, .04, 1.85, .04);
        a.box('iron', '#3a3734', x, y + 1.95, .12, s - .9, .04, .04);
        if (r() < .3) a.box('glass', '#8d9da3', x + (r() - .5) * (s - 1.6), y + .78, .42, .62, 1.15, .03, 1.1);
        if (r() < .3) a.box('litwin', '#d8b27a', x - s * .15, y + .77, .115, .7, 1.8, .01);
      } else if (kind === 'slit') {
        for (const k of [-1, 1]) { a.box('concrete', CONC, x + k * .55, y + 1.62, .02, 1, .56, .06); a.box('glass', '#2c3336', x + k * .55, y + 1.68, .06, .88, .42, .04); }
      } else {
        a.box('plain', '#2b2724', x, y, .03, s - 1, 2.35, .05); a.box('plain', '#6d4a35', x - .5, y, .07, .85, 2.1, .05);
        a.box('concrete', '#9a8b7b', x, y - .14, .75, s - .5, .16, 1.5); a.box('concrete', '#a08f7e', x, y, 1.45, s - .5, .92, .1);
        for (const k of [-1, 1]) a.box('concrete', '#968777', x + k * (s / 2 - .3), y, .75, .1, .92, 1.4);
      }
    }
  }
  for (let j = 0; j <= n; j++) a.box('concrete', CONC, (j - n / 2) * s, 0, .1, .36, H, .34);
  a.box('concrete', CONC, 0, fh - .55, .1, L, .5, .3); a.box('concrete', CONC, 0, H - .3, .06, L, .4, .24);
}

export function hostelArea(b, rails, trees) {
  const R = rng(63), t = (kind, x, z, s = 1, o = {}) => trees.push({ kind, x, z, s, r: R() * 7, v: trees.length, ...o });
  // --- the two blocks
  building(b, [[-34.7, -46.9], [-43.0, -46.7], [-43.3, -22.5], [-59.0, -24.0], [-59.8, -18.5], [-62, -18.6], [-62.5, -10.0], [-14.6, -10.0], [-16.1, -24.4], [-35.6, -25.0]], { floors: 6, face: roadFace(towerFace), tint: BRICK, trim: CONC, seed: 8 });
  building(b, [[-26.5, -79.2], [-28.8, -59.6], [-38.8, -59.4], [-41.8, -50.8], [-11.1, -52.1], [-11.3, -60.1], [1.3, -61.0], [-.7, -71.0], [-19.4, -70.1], [-18.9, -80.1]], { floors: 6, face: roadFace(towerFace), tint: BRICK, trim: CONC, seed: 6 });
  // --- inner road and kerbs
  const mid = smooth(INNER), west = offset(mid, -HW), east = offset(mid, HW);
  sheet(b, 'asphalt', '#67645f', [...west, ...[...east].reverse()], .2);
  const kerb = (pts, skip) => { for (const s of walk(pts, 1.02, .5)) if (!skip(s.z)) new At(b, s.x, .17, s.z, dirAngle(s.dx, s.dz)).box('concrete', ['#9d978b', '#8f897d', '#a6a094'][Math.floor(R() * 3)], 0, 0, 0, .98, .15 + R() * .02, .17); };
  kerb(west, z => z > -7 || z < -35); kerb(east, z => z > -8 || z < -29);
  // --- lawn in the corner of Block 2, with a low wall to sit on and the street light
  sheet(b, 'dirt', '#66743a', [[-6.4, -10.4], [-14, -10.4], [-15.4, -25], [-34, -25.6], [-34, -35.4], [-6.2, -35.4]], .24);
  {
    const a = new At(b, 0, .17, 0); a.box('concrete', '#9b9488', -20.2, 0, -35.7, 27.6, .42, .36); a.box('concrete', '#9b9488', -6.3, 0, -33.8, .3, .3, 3.4); a.solid(-20.2, -35.7, 27.6, .36, 0, 0, 1);
    a.box('concrete', '#2f7a5c', -7.2, 0, -34.4, .7, .7, .7); a.solid(-7.2, -34.4, .7, .7); a.cyl('metal', '#b9bcbc', -7.2, .7, -34.4, .07, .05, 8, 10); a.box('metal', '#9da1a1', -7.2, 1.6, -34.28, .3, .5, .16); a.box('plain', '#3a3c3d', -6.7, 8.6, -34.4, 1.3, .1, .3, 0, 0, .15); a.lamp(-6.4, 8.2, -34.4, '#fff0d8', 50, 22);
  }
  for (let i = 0; i < 95; i++) { const x = -33 + R() * 26, z = -34.8 + R() * 23; if (x < -15.5 && z > -26) continue; t('bush', x, z, .16 + R() * .16); }
  for (const [x, z, s] of [[-10, -33.6, .8], [-12.5, -33.8, .95], [-16, -33.4, .7], [-20, -33.8, .9], [-24.5, -33.5, .8], [-29, -33.8, 1], [-12.8, -26.5, .9], [-17, -27, .8], [-22, -27.2, .9], [-28, -27, .8]]) t(R() < .45 ? 'palm' : 'bush', x, z, s);
  // --- ashokas down both sides, heavy and drooping
  for (const [x, z, w, h] of [[-7.4, -12.5, 1.35, .85], [-7.6, -19.5, 1.45, 1], [-7.4, -26.4, 1.2, .8], [-8.2, -31.4, 1.8, 1.1], [1.7, -11, 1.1, 1], [1.8, -18.2, 1.2, 1.1], [1.9, -25.5, 1.3, 1.15], [3.5, -34.4, 1.7, 1.1]]) t('mast', x, z, 1, { sw: w, sy: h });
  // --- mess side: slab court, potted edge, name band
  sheet(b, 'slab', '#9a9184', [...east.filter(p => p[1] < -8 && p[1] > -32), [4.6, -33.6], [3.2, -31], [3.2, -13.8], [3.2, -8]], .185);
  for (let z = -15; z > -30; z -= 2.1) { new At(b, 2.75, .17, z).cyl('plain', '#8f4a33', 0, 0, 0, .15, .2, .3, 10); t('bush', 2.75, z, .45); }
  new At(b, 3.02, .15, -21.5, -Math.PI / 2).sign(0, 2.72, 1.05, 4.4, .5, (c, w, h) => { bg(c, w, h, '#7c5443'); T(c, 'COLLEGE MESS', w / 2, h / 2, h * .55, EN, '#e8dccb', { max: w * .85 }); }, { depth: .06 });
  // --- as far as the street can see: a hedge and trees close the view in front of the far block
  for (let i = 0; i < 11; i++) t('bush', -7 + i * 1.15, -36.6 - (i % 2) * .7, 1.1 + R() * .4);
  for (const [x, z, k] of [[-9, -41, 1.15], [2.5, -41.5, 1.1], [-3.4, -45, 1.25]]) t('neem', x, z, k);
  // Unseen stops round the grounds, so that nobody wanders in from behind NGH-1 or the far side.
  for (const [ax, az, bx, bz] of [[56.8, -4.3, 56.4, -14.6], [46.8, -31, 46.8, -80], [46.8, -80, -1, -78.4], [-1, -78.4, -19.5, -78.4], [-42.9, -46.5, -41.7, -51.3]]) new At(b, (ax + bx) / 2, .15, (az + bz) / 2, dirAngle(bx - ax, bz - az)).solid(0, 0, Math.hypot(bx - ax, bz - az) + .3, .5);
}
