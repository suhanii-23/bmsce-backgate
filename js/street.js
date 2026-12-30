// Ground, kerbs, footpaths, fences, gates, poles, wires and street clutter.
import * as THREE from 'three';
import { At, T, bg, KN, EN, TALL, FAT, mats, rng } from './core.js';
import { rise, strips } from './land.js';
import { ROADS, BLOCKS, offset, area, walk } from './layout.js';

const R = rng(11), pick = a => a[Math.floor(R() * a.length)];
export const dirAngle = (dx, dz) => Math.atan2(-dz, dx); // turns +x to run along (dx, dz)

function sheet(b, mat, col, pts, y) {
  for (const q of strips(pts)) { const s = new THREE.Shape(q.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); new At(b, 0, 0, 0).geo(mat, col, g, 0, y, 0); }
}
export function ground(b) {
  // One big sheet of tar; pavements and plots stand 15 cm above it.
  for (let x = -200; x < 240; x += 40) for (let z = -200; z < 160; z += 40) { const g = new THREE.PlaneGeometry(40, 40, x >= 80 && x < 160 ? 40 : 1, 1); g.rotateX(-Math.PI / 2); g.translate(x + 20, 0, z + 20); new At(b).geo('asphalt', '#53524f', g); }
  for (const [n, p] of Object.entries(BLOCKS)) {
    const q = area(p) > 0 ? p : [...p].reverse(); sheet(b, 'paving', '#77736a', q, .15);
    const near = ['north', 'south', 'wedge', 'west', 'ne', 'se', 'westN', 'south2', 'south3', 'fork', 'sw', 'bull'].includes(n); if (!near) continue;
    if (n === 'north' || n === 'south') sheet(b, 'dirt', '#6f5a45', offset(q, 2.35, true), .17);
    // Kerb stones, painted black and yellow-white as BBMP does.
    for (let i = 0; i < q.length; i++) {
      const a = q[i], c = q[(i + 1) % q.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, k = Math.max(1, Math.round(L / 1.1));
      for (let j = 0; j < k; j++) { const t = (j + .5) * L / k, x = a[0] + dx * t, z = a[1] + dz * t; if ((n === 'north' && x > -4.8 && x < 5.4 && z > -2) || (n === 'south' && z < 12 && z > 0 && (Math.abs(x + 18) < 3 || Math.abs(x - 55) < 3))) continue; if (x < -185 || x > 182 || z < -125 || z > 118 || (z > 48 && x > -80) || (x < -125 && z < 70)) continue; new At(b, x, 0, z, dirAngle(dx, dz)).box('concrete', (j & 1) ? pick(['#8a7a48', '#837d70', '#7a756a', '#8d8574']) : pick(['#55534f', '#65625c', '#74706a', '#6b6862']), 0, 0, .09, L / k - .015, .168 + R() * .012, .19); }
    }
  }
  // Road markings, worn.
  const paint = (r, off, dash, gap, from = 0, to = 1e9) => { const p = offset(ROADS[r].p, off); let d = 0; for (const s of walk(p, dash + gap)) { d += dash + gap; if (d < from || d > to) continue; new At(b, s.x, .004, s.z, dirAngle(s.dx, s.dz)).box('cement', pick(['#777570', '#6b6965', '#83817a']), 0, 0, 0, dash, .004, .1); } };
  paint('cross1', 3.35, 2.6, .5, 14, 178); paint('cross1', -3.35, 2.6, .5, 14, 178); paint('cross1', 0, 2.2, 3.8, 14, 178); paint('mountSW', 4.3, 2.6, .5, 24); paint('mountSW', -4.3, 2.6, .5, 24); paint('mountS', 3.2, 2.6, .5, 8); paint('mountS', -3.2, 2.6, .5, 8); paint('bull', 5.9, 2.6, .5, 10, 112); paint('bull', -5.9, 2.6, .5, 10, 112); paint('bull', 0, 2.2, 3.8, 10, 112); paint('cross3', 2.8, 2.6, .5, 52); paint('cross3', -2.8, 2.6, .5, 52); paint('main3', 3.8, 2.6, .6, 10); paint('main3', -3.8, 2.6, .6, 22); paint('mountNE', 2.9, 2.6, .6, 26); paint('mountNE', -2.9, 2.6, .6, 26);
  for (let i = 0; i < 9; i++) new At(b, 95.2, .004, 2.4 - i * .8, .06).box('cement', '#b5b2a8', 0, 0, 0, 2.4, .004, .42);
  // Patches where the road was dug up and refilled.
  for (let i = 0; i < 34; i++) { const s = [...walk(pick([ROADS.cross1, ROADS.cross1, ROADS.main3, ROADS.mountSW, ROADS.mountS]).p, 7)], q = pick(s), o = (R() - .5) * 5, g = new THREE.CircleGeometry(.5 + R() * 1.3, 9); const A = g.attributes.position; for (let j = 1; j < A.count; j++) { const f = .65 + R() * .5; A.setXY(j, A.getX(j) * f * 1.5, A.getY(j) * f); } g.rotateX(-Math.PI / 2); new At(b, q.x - q.dz * o, .003 + i * .0001, q.z + q.dx * o, dirAngle(q.dx, q.dz) + (R() - .5) * .3).geo('asphalt', pick(['#454442', '#4b4a48', '#5f5d59']), g); }
  // Manholes, drain grates, leaf litter against the kerbs.
  for (const [x, z] of [[-40, 4], [22, 5], [70, 2], [-76, -40], [-86, 8]]) new At(b, x, 0, z).cyl('metal', '#4b4845', 0, 0, 0, .34, .34, .012, 18);
  // Old stone slabs along the college railing: uneven, with dark gaps between them.
  for (let x = -64; x < -5.2;) { const w = .8 + R() * .5; for (const [z, d] of [[-.42, .98], [.52, .86]]) new At(b, x + w / 2, .125, z, (R() - .5) * .025).box('concrete', pick(['#8f8c84', '#9a968c', '#848279', '#a09b90']), 0, 0, 0, w - .035, .05 + R() * .018, d - .03, 0, (R() - .5) * .022, (R() - .5) * .022); x += w; }
}
/** Dry leaves: thousands of small curled scraps, thickest against the kerbs. */
export function leafFall(scene) {
  const g = new THREE.PlaneGeometry(1, .42, 2, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.abs(P.getX(i)) * .35); for (const i of [0, 2, 3, 5]) P.setY(i, 0); g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  const L = []; for (const [r, n] of [['cross1', 26], ['main3', 9], ['mountSW', 9], ['mountS', 5]]) for (const side of [1, -1]) for (const s of walk(offset(ROADS[r].p, side * (ROADS[r].hw - .12)), .5, 3)) { const k = Math.floor(R() ** 1.4 * n); for (let i = 0; i < k; i++) { const o = (R() ** 2.6) * 1.1 * side, a = (R() - .5) * .7; L.push([s.x + s.dz * o + s.dx * a, .012, s.z - s.dx * o + s.dz * a]); } if (R() < .8) { const o = -(.25 + R() * 1.6) * side; L.push([s.x + s.dz * o, .205, s.z - s.dx * o]); } }
  const I = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide }), L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  L.forEach((p, i) => { const s = .05 + R() * .07; q.setFromEuler(e.set((R() - .5) * .7, R() * 7, (R() - .5) * .7)); I.setMatrixAt(i, m.compose(new THREE.Vector3(p[0], p[1] + rise(p[0]), p[2]), q, new THREE.Vector3(s, s, s))); I.setColorAt(i, c.set(pick(['#a08a4c', '#8a6f3e', '#b5a05a', '#6f5836', '#93864f']))); }); I.receiveShadow = true; I.frustumCulled = false; I.name = 'leaves'; scene.add(I);
}

/** Collects bars and rings of railings, drawn as instances. */
export class Rails {
  constructor() { this.bars = []; this.rings = []; }
  build(scene) {
    const mk = (g, list) => { if (!list.length) return; const m = new THREE.InstancedMesh(g, mats.iron, list.length), c = new THREE.Color(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); list.forEach((e, i) => { m.setMatrixAt(i, e.m); m.setColorAt(i, c.set(e.c)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); };
    mk(new THREE.BoxGeometry(1, 1, 1), this.bars); mk(new THREE.TorusGeometry(1, .075, 5, 20), this.rings);
  }
  bar(at, c, x, y, z, w, h, d, rz = 0) { this.bars.push({ c, m: at.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(w, h, d))) }); }
  ring(at, c, x, y, z, r) { this.rings.push({ c, m: at.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(r, r, r))) }); }
  /** A panel of the campus railing: bars with a row of rings near the top and the bottom. */
  panel(at, x0, x1, y, h, c) {
    const w = x1 - x0, n = Math.max(2, Math.round(w / .125)); for (let i = 0; i <= n; i++) this.bar(at, c, x0 + w * i / n, y, 0, .018, h + (i % 2 ? .06 : 0), .018);
    for (const v of [.05, .93]) this.bar(at, c, (x0 + x1) / 2, y + h * v, 0, w, .028, .03);
    const r = h * .068, k = Math.max(1, Math.round(w / .375)); for (const v of [.2, .78]) for (let i = 0; i < k; i++) this.ring(at, c, x0 + w * (i + .5) / k, y + h * v, .012, r * 1.12);
  }
}
/** Railing on a low plinth with concrete posts, along a line. */
export function fence(b, rails, pts, o = {}) {
  const c = o.c || '#7d8371', H = o.h || 2.25, plinth = o.plinth ?? .42;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 4.4)), s = L / n, a = new At(b, ax, .15, az, dirAngle(dx, dz));
    a.box('concrete', '#97907f', L / 2, 0, 0, L, plinth, .26); a.solid(L / 2, 0, L, .3);
    for (let j = 0; j <= n; j++) { for (const q of [-.17, .17]) a.box('concrete', pick(['#a19a8a', '#aca594', '#8f897b']), j * s + q, 0, 0, .22, 1.55 + R() * .05, .24); if (j < n) { rails.panel(a, j * s + .3, (j + 1) * s - .3, plinth + .03, H - .2, o.mix && R() < .4 ? '#3f5f4b' : c); if (o.sheet && R() < o.sheet) a.box('cloth', pick(['#2f6b4d', '#3a7a58', '#31584a']), (j + .5) * s, plinth + .1, -.05, s - .6, H - .55, .01); } }
  }
}
export function stoneWall(b, pts, h = 2.6, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, L = Math.hypot(dx, dz), a = new At(b, ax, .15, az, dirAngle(dx, dz)), n = Math.ceil(L / 4);
    a.wall('rubble', o.c || '#b3a894', L / 2, 0, 0, L + .1, h * .62, .42); a.wall('plaster', o.top || '#b8ae9b', L / 2, h * .62, 0, L + .1, h * .38, .34); a.box('concrete', '#8d8577', L / 2, h, 0, L + .1, .07, .46);
    for (let j = 0; j <= n; j++) a.box('rubble', '#a09581', j * L / n, 0, 0, .5, h + .04, .52);
  }
}

// ---- signs used on gates and poles ----
export const noParking = (c, w, h) => { bg(c, w, h, '#f2cf1d'); c.strokeStyle = '#c22'; c.lineWidth = w * .03; c.strokeRect(w * .03, w * .03, w * .94, h - w * .06); T(c, 'ವಾಹನ ನಿಲುಗಡೆ', w / 2, h * .16, h * .13, KN, '#c3201f', { max: w * .85 }); T(c, 'ನಿಷೇಧಿಸಲಾಗಿದೆ', w / 2, h * .33, h * .12, KN, '#c3201f', { max: w * .85 }); for (const x of [.3, .7]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(w * x, h * .55, h * .1, 0, 7); c.fill(); c.lineWidth = h * .025; c.strokeStyle = '#c3201f'; c.stroke(); T(c, 'P', w * x, h * .56, h * .13, EN, '#1c4fa0'); c.beginPath(); c.moveTo(w * x - h * .07, h * .48); c.lineTo(w * x + h * .07, h * .62); c.stroke(); } T(c, 'NO PARKING', w / 2, h * .82, h * .19, FAT, '#c3201f', { max: w * .85, weight: 400 }); };
export const thisGate = (c, w, h) => { bg(c, w, h, '#f4ede0'); c.strokeStyle = '#d8581f'; c.lineWidth = w * .04; c.strokeRect(0, 0, w, h); T(c, 'THIS GATE', w * .38, h * .17, h * .17, FAT, '#1f3f94', { max: w * .62, weight: 400 }); T(c, 'OUTSIDE VEHICLES ARE', w / 2, h * .45, h * .12, EN, '#c9331f', { max: w * .88 }); T(c, 'STRICTLY PROHIBITED', w / 2, h * .62, h * .12, EN, '#c9331f', { max: w * .88 }); T(c, 'INSIDE HOSTEL PREMISES', w / 2, h * .79, h * .1, EN, '#c9331f', { max: w * .88 }); };
const flyers = [
  (c, w, h) => { bg(c, w, h, '#f3d53b'); T(c, 'PG FOR BOYS', w / 2, h * .22, h * .2, FAT, '#c22', { max: w * .9, weight: 400 }); T(c, 'ಪಿ.ಜಿ. ಹುಡುಗರಿಗೆ', w / 2, h * .48, h * .16, KN, '#1a3e92', { max: w * .9 }); T(c, 'FOOD · WI-FI · HOT WATER', w / 2, h * .78, h * .1, EN, '#222', { max: w * .9 }); },
  (c, w, h) => { bg(c, w, h, '#1f58b0'); T(c, 'LADIES PG', w / 2, h * .3, h * .26, FAT, '#fff', { max: w * .9, weight: 400 }); T(c, 'NEAR BMS COLLEGE', w / 2, h * .68, h * .13, EN, '#ffe14d', { max: w * .9 }); },
  (c, w, h) => { bg(c, w, h, '#fafafa'); T(c, 'TO-LET', w / 2, h * .35, h * .34, FAT, '#111', { max: w * .85, weight: 400 }); T(c, '1BHK / 2BHK', w / 2, h * .72, h * .15, EN, '#c22', { max: w * .85 }); },
  (c, w, h) => { bg(c, w, h, '#63b32e'); T(c, 'TUITIONS', w / 2, h * .3, h * .24, FAT, '#fff', { max: w * .9, weight: 400 }); T(c, 'MATHS · PHYSICS · C++', w / 2, h * .68, h * .13, EN, '#113', { max: w * .9 }); },
];
/** Concrete current pole with flyers, a street lamp and brackets for the wires. */
export function pole(b, x, z, ry, o = {}) {
  const a = new At(b, x, .15, z, ry), H = o.h || 8.2, lean = (R() - .5) * .03; a.solid(0, 0, .3, .3); b.poles ??= [];
  a.geo(o.steel ? 'metal' : 'concrete', o.steel ? '#9a9c9a' : '#8d877c', new THREE.CylinderGeometry(.09, .15, H, o.steel ? 10 : 6), 0, H / 2, 0, 0, 0, lean); if (o.steel) a.cyl('concrete', '#8d8a82', 0, 0, 0, .42, .3, .35, 12);
  for (const y of [H - .3, H - .9]) { a.box('iron', '#4c4a47', 0, y, 0, 1.5, .07, .07); for (const i of [-.65, -.25, .25, .65]) a.cyl('gloss', '#c8c2b4', i, y + .07, 0, .035, .025, .12, 6); }
  if (o.lamp !== false) { a.rod('metal', '#8f918f', [0, H - 1.9, 0], [0, H - 1.4, 2.2], .03); a.geo('plain', '#c9cbc8', new THREE.BoxGeometry(.2, .08, .62), 0, H - 1.36, 2.4, -.12); a.geo('lit', '#ffd9a0', new THREE.BoxGeometry(.15, .02, .45), 0, H - 1.415, 2.42, -.12); a.lamp(0, H - 1.6, 2.5, '#ffc98a', 62, 24); }
  const n = o.flyers ?? 3; for (let i = 0; i < n; i++) { const w = .3 + R() * .14, h = w * (.9 + R() * .5); a.at(0, 0, 0, pick([0, .4, -.5, Math.PI / 2])).sign(0, 1.2 + i * .52, .17, w, h, pick(flyers), { ppm: 260 }); }
  if (R() < .5) a.tube('iron', '#22211f', [[.1, H - 1, .1], [.4, H - 2.2, .15], [.25, H - 2.6, .1], [.05, H - 1.6, .12], [.3, H - 2.9, .12], [.1, 3.2, .1]], .018, 4);
  b.poles.push({ a, H });
}
export function wires(b, list) {
  const A = new At(b); for (const [i, j] of list) { const p = b.poles[i], q = b.poles[j]; if (!p || !q) continue; for (const [x, y] of [[-.65, -.15], [-.25, -.15], [.25, -.15], [.65, -.15], [-.4, -.78], [.4, -.78], [0, -1.3]]) { const u = new THREE.Vector3(x, p.H + y, 0).applyMatrix4(p.a.m), v = new THREE.Vector3(x, q.H + y, 0).applyMatrix4(q.a.m), s = .3 + R() * .5; if (Math.sign(q.a.m.elements[0]) !== Math.sign(p.a.m.elements[0])) v.set(-x, q.H + y, 0).applyMatrix4(q.a.m); const m = u.clone().lerp(v, .5); m.y -= s; const k = u.clone().lerp(v, .25), l = u.clone().lerp(v, .75); k.y -= s * .75; l.y -= s * .75; A.tube('iron', '#191919', [u, k, m, l, v].map(t => [t.x, t.y, t.z]), y < -.9 ? .02 : .009, 3, 10); } }
}
export function barricade(b, x, z, ry, w = 2.2) {
  const a = new At(b, x, 0, z, ry); for (const s of [-1, 1]) { a.box('iron', '#d9b21c', s * (w / 2 - .05), 0, 0, .05, 1.15, .05); a.box('iron', '#d9b21c', s * (w / 2 - .05), 0, 0, .05, .05, .7); } a.box('iron', '#d9b21c', 0, 1.1, 0, w, .05, .05); a.box('iron', '#d9b21c', 0, .35, 0, w, .05, .05); a.solid(0, 0, w, .5);
  a.sign(0, .5, .02, w - .16, .5, (c, W, H) => { bg(c, W, H, '#f2c71b'); c.fillStyle = '#1d1d1d'; for (let i = -1; i < 12; i++) { c.beginPath(); c.moveTo(i * H * .5, H); c.lineTo(i * H * .5 + H * .25, H); c.lineTo(i * H * .5 + H * .45, H * .78); c.lineTo(i * H * .5 + H * .2, H * .78); c.fill(); } T(c, 'ಬೆಂಗಳೂರು ಸಂಚಾರ', W / 2, H * .25, H * .3, KN, '#12357e', { max: W * .8 }); T(c, 'SLOW DOWN', W / 2, H * .58, H * .28, FAT, '#12357e', { max: W * .8, weight: 400 }); }, { ppm: 170, both: true });
}
export function bagHeap(a, n, x0, y0, z0, sx, sy, sz) { const cs = ['#8f8c83', '#7f7c73', '#17191c', '#232b40', '#5f7480', '#6b3a48', '#7f7040', '#24403a', '#97948b', '#232328', '#1b1c20']; for (let i = 0; i < n; i++) { const r = .13 + R() * .17, g = new THREE.SphereGeometry(r, 9, 7), P = g.attributes.position; const h = rng(i * 97 + 3); const seen = new Map(); for (let j = 0; j < P.count; j++) { const k = P.getX(j).toFixed(3) + P.getY(j).toFixed(3) + P.getZ(j).toFixed(3); if (!seen.has(k)) seen.set(k, .72 + h() * .5); const f = .8 + (seen.get(k) - .72) * .55; P.setXYZ(j, P.getX(j) * f * 1.2, P.getY(j) * f * .85, P.getZ(j) * f); } g.computeVertexNormals(); const t = R(), u = R() * 2 - 1; a.geo('cloth', pick(cs), g, x0 + (R() - .5) * sx * (1 - t * .5), y0 + t * sy * (1 - u * u * .5), z0 + u * sz / 2, R() * 3, R() * 3, 0); } }

export function mainGate(b, rails) {
  // Paired pillars on the left, a 9 m opening, and one long leaf pulled half across it with the security booth behind.
  const a = new At(b, 0, .15, -1.1, 0), IR = '#8b7d62';
  for (const x of [-4.85, -4.42]) a.wall('plaster', '#d3cdbd', x, 0, 0, .33, 2, .34); for (const x of [4.95, 5.32]) a.wall('concrete', '#a19a8a', x, 0, 0, .24, 1.7, .26);
  // Railing left of the pillars, on a low brick edge, rising beside them.
  a.wall('brick', '#94604a', -7.35, 0, 0, 4.6, .16, .3); a.box('concrete', '#8f897b', -7.35, .16, .0, 4.6, .16, .34); rails.panel(a, -9.6, -5.1, .32, 2.1, IR); a.solid(-7.35, 0, 4.6, .2);
  a.cyl('metal', '#8f918c', -8.1, 0, -.5, .055, .05, 3.1, 10); a.box('plain', '#c9c9c2', -7.95, 3.05, -.42, .34, .12, .12, -.5);
  const leaf = a.at(4.75, 0, .12, .1); rails.panel(leaf, -4.75, 0, .1, 2.2, '#7d6a50'); for (const y of [.08, 1.1, 2.12]) leaf.box('iron', '#74624a', -2.37, y, 0, 4.75, .05, .05); for (const x of [-4.75, -2.4, 0]) leaf.box('iron', '#74624a', x, .02, 0, .06, 2.3, .06); leaf.solid(-2.37, 0, 4.75, .12);
  leaf.sign(-4.05, .95, .05, .82, .92, thisGate, { ppm: 260, both: true, rz: .03 }); leaf.sign(-3.0, .78, .05, .84, .8, noParking, { ppm: 260, both: true, rz: -.03 }); leaf.sign(-3.35, 1.72, .05, .24, .34, (c, w, h) => { bg(c, w, h, '#ecebe4'); c.fillStyle = '#888'; for (let i = 0; i < 6; i++) c.fillRect(w * .12, h * (.14 + i * .13), w * .76, h * .03); });
  // The other half of the gate, shut: the hostel is only looked at from the street.
  { const l = a.at(-4.22, 0, .1); rails.panel(l, 0, 4.2, .1, 2.2, '#7d6a50'); for (const y of [.08, 1.1, 2.12]) l.box('iron', '#74624a', 2.1, y, 0, 4.2, .05, .05); for (const x of [0, 2.1, 4.2]) l.box('iron', '#74624a', x, .02, 0, .06, 2.3, .06); l.box('iron', '#3a342c', 4.16, 1.0, .06, .16, .22, .06); l.solid(2.1, 0, 4.6, .16); }
  // Cattle grid drain and a slab ramp down to the road.
  a.box('plain', '#17181a', .1, 0, .75, 8.7, .035, .5); for (let i = 0; i < 72; i++) a.box('metal', '#4e5356', -4.2 + i * .12, .02, .75, .035, .03, .5);
  for (let x = -4.7; x < 5.2;) { const w = .9 + R() * .7; a.box('concrete', pick(['#8a867d', '#96928a', '#7f7c74']), x + w / 2, -.09, 1.75, w - .03, .11, 1.45, (R() - .5) * .03, .1, (R() - .5) * .015); x += w; }
  // Security booth.
  const s = a.at(2.9, 0, -3.5); s.box('brick', '#9a5f48', 0, 0, 0, 4.2, .95, 2.6); s.solid(0, 0, 4.2, 2.6); for (const x of [-2.05, -.7, .7, 2.05]) for (const z of [-1.25, 1.25]) s.box('concrete', '#8a7a66', x, 0, z, .12, 2.5, .12); for (const z of [1.18, -1.18]) s.box('glass', '#59625f', 0, .95, z, 4, 1.45, .03); for (let i = 0; i < 17; i++) s.box('iron', '#4a3f34', -2 + i * .25, .95, 1.24, .02, 1.5, .02); s.box('concrete', '#7c5443', 0, 2.5, 0, 5, .5, 3.4); s.box('concrete', '#77726a', 0, 3.0, 0, 4.8, .05, 3.2); s.box('lit', '#fff3d6', 0, 2.44, 0, 1.2, .04, .1); s.lamp(0, 2.2, 0, '#fff0d0', 8, 7);
  const band = (c, w, h) => { bg(c, w, h, '#7c5443'); T(c, 'B.M.S.E.T  HOSTEL’S', w * .42, h * .3, h * .36, 'Arial,sans-serif', '#b5a79a', { max: w * .7, weight: 400 }); T(c, 'SECURITY', w * .42, h * .74, h * .36, 'Arial,sans-serif', '#b5a79a', { max: w * .4, weight: 400 }); }; s.sign(0, 2.51, 1.7, 4.96, .48, band);
  s.sign(-1.2, 1.35, 1.24, .4, .55, (c, w, h) => { bg(c, w, h, '#fff'); T(c, 'VISITORS', w / 2, h * .2, h * .14, EN, '#111', { max: w * .8 }); c.fillStyle = '#999'; for (let i = 0; i < 5; i++) c.fillRect(w * .12, h * (.35 + i * .11), w * .76, h * .03); });
}
export function greenGate(b, rails, x, z, ry) {
  // Square-spiral ironwork of the Yamuna block gate.
  const a = new At(b, x, .15, z, ry), G = '#2c6b52'; for (const s of [-1, 1]) { a.wall('iron', '#1f4f3c', s * 2.75, 0, 0, .22, 2.2, .22); a.wall('concrete', '#8d8172', s * 3.1, 0, 0, .42, 1.5, .42); }
  for (const s of [-1, 1]) { const g = a.at(s * 1.33, .1, 0); g.solid(0, 0, 2.6, .12); const bar = (x, y, w, h) => rails.bar(g, G, x, y, 0, w, h, .035); for (const y of [0, .2, 1.85]) bar(0, y, 2.55, .04); for (const x of [-1.27, 1.27]) bar(x, 0, .05, 1.9); for (let i = 0; i < 17; i++) { bar(-1.2 + i * .15, 1.85, .016, .2); g.cyl('gloss', '#d9a92c', -1.2 + i * .15, 2.05, 0, .024, .002, .08, 5); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const X = -.95 + i * .63, Y = .3 + j * .52, f = (i + j) % 2; bar(X, Y, .42, .03); bar(X, Y + .4, .42, .03); bar(X - .2, Y, .03, .4); bar(X + .2, Y + (f ? .15 : 0), .03, .28); bar(X, Y + .2, .22, .03); bar(X + (f ? -.1 : .1), Y + .2, .03, .32); if ((i * 3 + j) % 5 === 1) rails.ring(g, '#8ea39a', X + .3, Y + .22, .02, .11); } }
  a.sign(1.2, 1.0, .06, .62, .5, thisGate, { ppm: 280 }); a.sign(2.1, 1.9, .06, .5, .25, (c, w, h) => { bg(c, w, h, '#1d2c6b'); T(c, 'YAMUNA BLOCK', w / 2, h / 2, h * .4, EN, '#fff', { max: w * .88 }); }, { ppm: 300 });
}
export function garbageAuto(b, x, z, ry) {
  const a = new At(b, x, 0, z, ry); a.solid(0, 0, 1.9, 3.6); a.box('iron', '#26452f', 0, .55, -.3, 1.6, .85, 2.3); a.box('iron', '#1b1c1b', 0, .4, 0, 1.3, .16, 3.4); a.box('iron', '#2f6a42', .5, 1.4, -1.55, .9, .7, .06, 0, -.6); a.box('gloss', '#d08a2a', 0, .5, 1.35, 1.35, 1.35, .9); a.box('glass', '#303a40', 0, 1.15, 1.81, 1.15, .5, .02); a.box('gloss', '#c67f22', 0, 1.85, 1.3, 1.4, .06, 1.05);
  for (const [X, Z] of [[-.68, -.75], [.68, -.75], [0, 1.65]]) a.geo('plain', '#151515', new THREE.CylinderGeometry(.27, .27, .18, 16), X, .27, Z, 0, 0, Math.PI / 2);
  bagHeap(a, 130, 0, 1.3, -.35, 1.7, 1.15, 2.5); bagHeap(a, 9, .1, .5, -1.62, 1.3, .8, .25); bagHeap(a, 10, -.92, .55, -.5, .25, .75, 1.7);
}
export function planter(a, x, z, w = 1.6) { a.wall('concrete', '#8c8576', x, 0, z, w, .5, .55); a.box('dirt', '#5a4636', x, .47, z, w - .12, .05, .43); }

/** Festival flags on a string: small pennants, red and yellow by turns. */
export function bunting(b, p, q, sag = .9) {
  const a = new At(b), u = new THREE.Vector3(...p), v = new THREE.Vector3(...q), L = u.distanceTo(v), n = Math.round(L / .34), at = t => u.clone().lerp(v, t).setY(p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t)), ry = dirAngle(v.x - u.x, v.z - u.z);
  a.tube('plain', '#cbb98a', Array.from({ length: 9 }, (_, i) => at(i / 8).toArray()), .008, 3);
  for (let i = 0; i < n; i++) { if (R() < .06) continue; const c = at((i + .5) / n), s = new THREE.Shape([new THREE.Vector2(-.13, 0), new THREE.Vector2(.13, 0), new THREE.Vector2((R() - .5) * .08, -.3)]); a.geo('cloth', (i >> 1) & 1 ? pick(['#c9a23a', '#d2b45a']) : pick(['#a8352a', '#b5503a']), new THREE.ShapeGeometry(s), c.x, c.y, c.z, (R() - .5) * .9, ry + (R() - .5) * .3); }
}
