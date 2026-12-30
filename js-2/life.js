// Traffic and passers-by.
import { along } from './ahead.js';
import { rise, slope } from './land.js';
import * as THREE from 'three';
import { ROADS, offset, walk } from './layout.js';
import { Person } from './people.js';
import { rng } from './core.js';
import { groundShade } from './vehicles.js';

/** Half the length of each vehicle, for keeping a gap (two-wheelers .95). */
const HALF = { auto: 1.35, hatch: 1.95, sedan: 2.15, suv: 2.1, van: 1.9, pickup: 2.4, truck: 3.15 };
const R = rng(77), pick = a => a[Math.floor(R() * a.length)];
class Path { // smooth line with a length
  constructor(p) { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'); this.p = c.getSpacedPoints(Math.ceil(c.getLength() / .8)); this.L = c.getLength(); }
  at(d, o) { const n = this.p.length - 1, t = Math.min(.99999, Math.max(0, d / this.L)) * n, i = Math.floor(t), a = this.p[i], b = this.p[i + 1], f = t - i; o.x = a.x + (b.x - a.x) * f; o.z = a.z + (b.z - a.z) * f; const c = this.p[Math.min(n, i + 3)], e = this.p[Math.max(0, i - 2)]; o.r = Math.atan2(c.x - e.x, c.z - e.z); return o; }
}
// Lanes keep to the left. Heading east on 1st Cross means the north side of the road.
const c1 = ROADS.cross1.p, sw = [...ROADS.mountSW.p, ...ROADS.mountS.p.slice(1)], rev = p => [...p].reverse();
const XS = [-60, -40, -18, -1, 12, 24, 36, 46, 50.5, 54, 60, 63.5, 68, 72, 78, 90, 100, 130, 160], C1 = x => { let i = 1; while (i < c1.length - 1 && x > c1[i][0]) i++; const [a, b] = c1[i - 1], [c, d] = c1[i]; return b + (d - b) * (x - a) / (c - a); };
const LANES = {
  west: [[177.7, -72], [177.7, -20], [175.5, -10.5], [168, -6.1], ...rev(XS).map(x => [x, C1(x) + (x > 50 && x < 63 ? 1.2 : 1)]), [-72, 6.8], [-80.5, 9.6], [-88, 21], ...offset(sw.slice(2), -1.5)],
  east: [...offset(rev(sw).slice(0, -2), -1.5), [-90.5, 13], [-83, 5.5], [-74, 3], ...XS.map(x => [x, C1(x) - (x > 50 && x < 63 ? .6 : x > 95 ? 1.1 : 1.5)]), [166.5, -8.4], [170.6, -14], [171.3, -24], [171.3, -72]], // round the garbage truck
  north: [...offset(rev(sw).slice(0, -2), -1.5), [-85, 4], [-77.6, -10], [-75.2, -20], [-74.9, -54], [-75.3, -90], [-75.7, -175]],
  bn: [[171.3, 58], [171.3, -72]], bs: [[177.7, -72], [177.7, 58]], // Bull Temple Road
  down: [[-1, -152], [-11, -119], [-33, -78.3], [-59.4, -35.8], [-73, -10], [-81.5, 8], [-96, 34.5], ...offset(sw.slice(3), -1.4)],
};
export class Life {
  constructor(scene, fleet, blocked) {
    this.scene = scene; this.fleet = fleet; this.cars = []; this.folk = []; this.blocked = blocked; this.paths = Object.fromEntries(Object.entries(LANES).map(([k, p]) => [k, new Path(p)])); const seatScooter = ['rider', 'courier', 'girl-rider', 'rider'];
    const plan = [['west', 'scooter', 22], ['west', 'auto', 50], ['west', 'motorbike', 66], ['west', 'hatch', 104], ['west', 'scooter', 128], ['west', 'suv', 172], ['west', 'motorbike', 196], ['west', 'auto', 236], ['west', 'scooter', 290], ['east', 'scooter', 30], ['east', 'sedan', 72], ['east', 'auto', 104], ['east', 'motorbike', 122], ['east', 'scooter', 160], ['east', 'hatch', 200], ['east', 'scooter', 238], ['east', 'motorbike', 280], ['north', 'auto', 60], ['north', 'motorbike', 92], ['north', 'suv', 140], ['north', 'scooter', 176], ['north', 'hatch', 220], ['north', 'truck', 20], ['down', 'van', 40], ['down', 'scooter', 74], ['down', 'truck', 118], ['down', 'auto', 160], ['down', 'motorbike', 184], ['down', 'sedan', 226], ['down', 'scooter', 262], ['bn', 'suv', 20], ['bn', 'scooter', 62], ['bn', 'auto', 98], ['bs', 'hatch', 15], ['bs', 'scooter', 58], ['bs', 'sedan', 100]];
    const DRIVERS = ['polo', 'student-tee', 'girl-tee', 'student-check', 'girl-shirt'];
    plan.forEach(([l, k, d], i) => {
      const h = fleet.add(k, 0, 0, 0, 0, i * 7 + 3), two = k === 'scooter' || k === 'motorbike', S = fleet.sets[k], on = []; // everyone riding: a body and where it sits
      const sit = (who, move, seat) => { const p = new Person(scene, who, i, move), q = seat ? p.bones[0].position : null; p.mesh.rotation.order = 'YXZ'; on.push({ p, x: seat ? seat[0] - q.x : 0, y: seat ? seat[1] - q.y : 0, z: seat ? seat[2] - q.z : 0 }); };
      if (two) sit(k === 'scooter' ? pick(seatScooter) : pick(['rider', 'courier']), k === 'scooter' ? 'scooter' : 'bike'); else if (k === 'auto') sit('auto-driver', 'auto'); else if (S.seat) sit(DRIVERS[i % 5], 'fare', S.seat);
      if (two && i % 3 === 0) sit(i % 2 ? 'student-check' : 'girl-shirt', 'pillion'); if (k === 'auto' && i % 2) sit(i % 4 === 1 ? 'girl-tee' : 'polo', 'fare'); if (S.seat && i % 2) sit(DRIVERS[(i + 2) % 5], 'fare', S.seat2);
      this.cars.push({ l, k, d, h, on, two, v: 5, spin: i, steer: 0, pitch: 0, side: 0, top: { scooter: 7.4, motorbike: 8, auto: 6.2, hatch: 6.8, sedan: 6.8, suv: 6.5, van: 5.8, truck: 5 }[k] * (.85 + R() * .3), x: 0, z: 0, r: 0 });
    });
    // Walkers go up and down the pavements.
    const N = x => (x < -1 ? 5 : 5 - (x + 1) * 6 / 101), W = { n1: [[-62, .1], [-10, .1], [-2, .9], [5.5, .5], [30, N(30) - 4.75], [72, N(72) - 4.75]], s1: [[-48, 10], [-20, 10], [0, 10], [45, N(45) + 5.1], [92, N(92) + 5.0]], gate: [[-2.4, -5], [-2.4, -9], [-3.2, -33]], m3: [[-79.5, -20], [-79.3, -50]], mk: [[-80.4, -60], [-80.4, -76]], sw: [[-83, 18.6], [-91, 31.6], [-96.5, 41]], ne: [[-66.6, -14.4], [-62.2, -24.6], [-56.7, -34.1], [-34.5, -69.8]], mjS: [[-62.5, -37.2], [-52.2, -53.7]], road: [[-74, 6], [-82, -6], [-77, -14]], mjE: [[-114, 70.8], [-131.9, 91.2]], mjW: [[-118.9, 62.7], [-138.2, 84.6]], x1: [[-5.2, 9.9], [-4.2, 5], [-3.2, .2]], x2: [[79.6, 5.2], [80.2, .2], [80.4, -4.4]], x3: [[-79.6, -31.5], [-74, -32], [-69.9, -32.4]], x4: [[-125.4, 85.2], [-128.6, 82.2], [-132, 79.4]], n2: [along(8, -4.35), along(61, -4.35)], bw: [[166.9, 15.5], [166.9, 30]], be: [[182.6, -30], [182.6, 28]], s2: [along(7, 4.45), along(60, 4.45)], c3s: [[-138.6, 104.1], [-94, 104.1]], c3w: [[-150.6, 93.9], [-164.6, 93.9]], x5: [[-101.6, 38.6], [-97.6, 40.4], [-93.4, 42.6]] }; this.walks = Object.fromEntries(Object.entries(W).map(([k, p]) => [k, new Path(p)]));
    const men = ['student-tee', 'student-check', 'student-hoodie', 'polo', 'sweater', 'uncle', 'office', 'kurta'], wom = ['girl-tee', 'girl-shirt', 'girl-cardigan', 'kurti', 'salwar', 'aunty', 'hijab', 'office-woman'], any = [...men, ...wom]; let i = 0; const next = () => any[(i++ * 5) % any.length];
    // Most walk alone; every third pair of friends keeps step side by side. The x paths cross the road.
    const add = (w, d, s, v, o, lead) => { const p = new Person(scene, next(), this.folk.length, 'walk'); p.t = R() * 5; const f = { p, w, d, s, v, o, lead, cur: v, av: 0, rest: 0, next: 12 + R() * 40, road: w[0] === 'x', x: 0, z: 0 }; this.folk.push(f); return f; };
    for (const [w, k] of [['n1', 6], ['s1', 6], ['gate', 2], ['m3', 2], ['mk', 2], ['sw', 2], ['ne', 4], ['mjS', 3], ['mjE', 2], ['mjW', 3], ['x1', 2], ['x2', 1], ['x3', 2], ['x4', 1], ['x5', 1], ['n2', 3], ['s2', 4], ['bw', 1], ['be', 4], ['c3s', 3], ['c3w', 2]]) for (let j = 0; j < k; j++) { const P = this.walks[w], s = j % 2 ? 1 : -1, d = P.L * (j + .5) / k, v = .98 + R() * .42, f = add(w, d, s, v, (R() - .5) * .7); if ((j + w.length) % 3 === 0 && w !== 'm3' && w !== 'mk') add(w, d, s, v, .62, f); }
    // People standing about, talking and eating.
    const stand = (n, x, z, ry, m, y = .17, dye) => { const p = new Person(scene, n, dye ?? i++, m).at(x, y + rise(x), z, ry); p.t += R() * 9; this.folk.push({ p, still: 1, x, z, ry }); }, group = (x, z, list, r = .62, y) => list.forEach(([n, m], j) => { const a = j / list.length * Math.PI * 2 + x; stand(n, x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI, m, y); });
    stand('guard', -1.6, -2.6, -.5, 'idle'); stand('guard', 4.3, -5, -.5, 'look'); group(-4.8, -10, [['student-tee', 'talk'], ['kurti', 'listen'], ['student-check', 'listen']], .6, .2); 
    group(81.6, -4.3, [['student-hoodie', 'talk'], ['girl-tee', 'listen'], ['polo', 'listen']], .6, .17); stand('uncle', 77.4, -9.0, .1, 'idle', .29); stand('student-tee', 77.6, -5.9, Math.PI, 'listen', .29); stand('sweater', 81.2, -10.1, .1, 'look', .29);
    stand('office', -104.35, 57.52, Math.PI, 'sit', .15); stand('polo', -105.45, 57.5, Math.PI + .5, 'sittalk', .15); stand('girl-tee', -104.95, 55.85, .3, 'listen', .1); stand('student-hoodie', -104.1, 55.8, -.25, 'talk', .1); stand('uncle', -107.05, 60.5, -1.95, 'idle', .6); stand('kurti', -132.55, 91.8, .68, 'listen', .15); stand('student-tee', -131.75, 92.2, 3.6, 'talk', .35);
    stand('polo', ...along(51.2, 4.85), Math.PI, 'idle'); stand('student-hoodie', ...along(52.6, 4.6), .3, 'talk'); stand('girl-shirt', ...along(53.4, 4.9), -1.2, 'listen'); stand('office', 105.3, 1.9, -.6, 'phone', 0);
    stand('uncle', 164.6, 6.2, Math.PI / 2, 'idle'); stand('girl-tee', 167.1, 6.0, -1.5, 'listen'); stand('student-tee', 167.2, 6.9, -1.8, 'talk'); stand('office', 183.2, -15.6, -1.2, 'phone');
    stand('uncle', -130.7, 94.75, 0, 'idle', .3); stand('student-check', -130.5, 96.3, Math.PI, 'listen', .17); stand('student-hoodie', -131.4, 96.5, 2.3, 'talk', .17); stand('office', -141.6, 104.4, 2.6, 'phone', .17);
    stand('polo', -57.1, 11.55, Math.PI, 'idle'); stand('student-tee', -57.7, 9.35, .1, 'listen'); stand('girl-cardigan', -56.4, 9.2, -.2, 'talk'); stand('student-check', -58.9, 9.5, 1.2, 'phone'); stand('uncle', -65.6, 11.8, Math.PI, 'idle'); group(-65.4, 9.6, [['student-check', 'talk'], ['office', 'listen']], .5);
    stand('uncle', -83, -83.2, 1.5, 'idle', .15); stand('kurta', -83, -81.4, 1.6, 'look', .15); group(-79.7, -80.4, [['student-hoodie', 'talk'], ['student-tee', 'listen'], ['girl-shirt', 'listen']], .62, .15); stand('polo', -80.0, -83.0, -.9, 'listen'); stand('kurti', -79.4, -87.8, -1.6, 'phone'); stand('office', -80.6, -87.4, 1.6, 'listen', .15);
    stand('student-check', -80.9, -15.9, -1.5, 'listen'); stand('girl-tee', -80.7, -16.7, -1.7, 'talk'); stand('student-tee', -80.95, -17.35, -1.3, 'look'); stand('polo', -80.75, -20.4, -1.5, 'listen'); stand('sweater', -82.7, -16.7, 1.5, 'idle', .27); stand('office', -82.7, -20.1, 1.5, 'idle', .27); stand('auto-driver', 10.2, .6, .4, 'phone'); stand('aunty', -70.1, -41.4, 1.6, 'listen'); stand('girl-cardigan', -70.2, -40.3, 1.5, 'idle'); group(-70.2, -52.5, [['office', 'talk'], ['polo', 'listen']], .5); group(22, 7.9, [['student-tee', 'talk'], ['kurti', 'listen']], .5, .17); stand('student-hoodie', -136.2, 82.6, .9, 'talk'); stand('polo', -135.5, 82.0, -2.2, 'listen'); stand('uncle', -127.2, 86, 2.2, 'listen'); stand('student-tee', -126.4, 86.9, .6, 'phone', .26); stand('girl-tee', -105.6, 38.6, -2, 'listen'); stand('office', -79.6, -43.6, -1.6, 'phone');
  }
  update(dt, me, eye) {
    this.move(dt, me, eye); // then a soft shade under every pair of feet
    this.shade ??= (this.scene.add(this.sm = groundShade(this.folk.length + 1, .72)), true); const M = this.m4 ??= new THREE.Matrix4(), put = (i, x, y, z) => { M.makeScale(.85, 1, .85).setPosition(x, y + .012, z); M.elements[1] = slope(x) * .85; this.sm.setMatrixAt(i, M); }; this.folk.forEach((f, i) => put(i, f.x, f.p.mesh.position.y, f.z)); put(this.folk.length, me.x, me.y || 0, me.z); this.sm.count = this.folk.length + 1; this.sm.instanceMatrix.needsUpdate = true;
  }
  /** Where across the path there is room to walk: nearest gap to where they want to be, looking a step ahead. */
  clear(f, P, want, dt) {
    if (!P.room) { P.step = .4; P.room = []; const near = (this.solids || []).filter(s => s.y0 - (s.g || 0) < 1 && (s.y1 ?? 9) - (s.g || 0) > .3), o = {}; for (let d = 0; d <= P.L + .4; d += P.step) { P.at(d, o); let bits = 0; for (let k = 0; k < 25; k++) { const q = (k - 12) * .15, x = o.x + Math.cos(o.r) * q, z = o.z - Math.sin(o.r) * q; if (near.some(s => { const dx = x - s.x, dz = z - s.z; return Math.abs(dx * s.c + dz * s.s) < s.hw + .22 && Math.abs(-dx * s.s + dz * s.c) < s.hd + .22; })) bits |= 1 << k; } P.room.push(bits); } }
    const i = Math.round(f.d / P.step); let m = 0; for (let k = -2; k <= 5; k++) m |= P.room[i + k * f.s] || 0; let best = want, D = 9; if (m) for (let k = 0; k < 25; k++) if (!(m >> k & 1)) { const q = (k - 12) * .15; if (Math.abs(q - want) < D) { D = Math.abs(q - want); best = D < .08 ? want : q; } } f.side ??= best; f.side += Math.max(-.8 * dt, Math.min(.8 * dt, best - f.side)); return f.side;
  }
  move(dt, me, eye) {
    for (const c of this.cars) {
      const P = this.paths[c.l], half = HALF[c.k] || .95, wide = c.two ? .75 : 1.3; let gap = 60, her = false; for (const o of this.cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * Math.sin(c.r) + dz * Math.cos(c.r), s = Math.abs(dx * Math.cos(c.r) - dz * Math.sin(c.r)); if (f > .2 && f < 14 && s < (c.two && o.two ? .8 : 1.25) && Math.cos(o.r - c.r) > -.3) { const g = f - half - (HALF[o.k] || .95) - .7; if (g < gap) { gap = g; her = !!o.her; } } }
      { const dx = me.x - c.x, dz = me.z - c.z, f = dx * Math.sin(c.r) + dz * Math.cos(c.r), s = Math.abs(dx * Math.cos(c.r) - dz * Math.sin(c.r)); if (f > 0 && f < 12 && s < 1.35) { if (f - half - 1.45 < gap) { gap = f - half - 1.45; her = true; } if (f < 6 && !c.hn) { c.hn = 6; this.onHorn?.(c); } } } if (c.hn) c.hn = Math.max(0, c.hn - dt);
      for (const o of this.folk) if (o.road && !o.rest) { const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 170) continue; const f = dx * Math.sin(c.r) + dz * Math.cos(c.r), s = Math.abs(dx * Math.cos(c.r) - dz * Math.sin(c.r)); if (f > half && s < wide + .5 && f - half - 1.3 < gap) { gap = f - half - 1.3; her = true; } }
      c.wait = gap < .4 ? (c.wait || 0) + dt : 0; let want = Math.min(c.top, Math.max(0, gap * .9)); c.her = her && gap < 1.5; if (c.wait > 6 && !c.her) want = 2; // clears a jam, but never by pushing into the queue behind her
      const v0 = c.v; c.v += Math.max(-6 * dt, Math.min((c.two ? 2.6 : 1.7) * dt, want - c.v)); c.v = Math.max(0, c.v); c.d += c.v * dt; if (c.d > P.L) { c.d = 0; } const r0 = c.r; P.at(c.d, c); let dr = Math.atan2(Math.sin(c.r - r0), Math.cos(c.r - r0)); if (Math.abs(dr) > 1) dr = 0; const e = Math.min(1, dt * 5);
      // Two-wheelers wander a little in their lane; bodies dip when braking and ride the bumps.
      const yaw = dt ? dr / dt : 0, w = c.two ? Math.sin(c.d * .11 + c.h.i * 2) * .32 : 0; c.x += Math.cos(c.r) * w; c.z -= Math.sin(c.r) * w; c.lean = (c.lean || 0) + (Math.max(-.3, Math.min(.3, -yaw * c.v * .1 - (c.two ? Math.cos(c.d * .11 + c.h.i * 2) * .02 * Math.min(1, c.v / 4) : 0))) - (c.lean || 0)) * e; c.steer += (Math.max(-.5, Math.min(.5, yaw * 2.4 / Math.max(c.v, 1.5))) - c.steer) * e; if (dt) c.pitch += (Math.max(-.03, Math.min(.03, (v0 - c.v) / dt * .006)) - c.pitch) * e; c.spin += c.v * dt;
      const lean = c.two ? c.lean : c.k === 'auto' ? -c.lean * .25 : -c.lean * .12, y = (Math.sin(c.d * 2.3) + Math.sin(c.d * 5.1)) * (c.two ? .005 : .006) * Math.min(1, c.v / 3) + .006, pitch = c.two ? 0 : c.pitch; this.fleet.move(c.h, c.x, y, c.z, c.r, lean, c.spin, c.steer, pitch);
      const S = Math.sin(c.r), C = Math.cos(c.r), far = Math.hypot(c.x - eye.x, c.z - eye.z); for (const q of c.on) { const X = c.x + q.x * C + q.z * S, up = slope(c.x); q.p.at(X, y + q.y + rise(c.x) + up * (X - c.x), c.z - q.x * S + q.z * C, c.r); q.p.mesh.rotation.z = lean + Math.atan(up * C); q.p.mesh.rotation.x = pitch - Math.atan(up * S); q.p.update(dt, 1, far); }
    }
    for (const f of this.folk) {
      const p = f.p, dist = Math.hypot(f.x - eye.x, f.z - eye.z); if (f.still) { p.update(dt, 1, dist); continue; }
      const P = this.walks[f.w], o = {}, L = f.lead; P.at(f.d, o); const dirX = Math.sin(o.r) * f.s, dirZ = Math.cos(o.r) * f.s, rx = dirZ, rz = -dirX; // rx, rz: across the path
      // Step aside for whoever is in the way, and slow down if there is no room.
      let slow = 1, av = 0; const meet = (q, w) => { const dx = q.x - f.x, dz = q.z - f.z, a = dx * dirX + dz * dirZ, s = dx * rx + dz * rz; if (a > -.1 && a < 1.9 && Math.abs(s) < w) { av -= (Math.sign(s) || 1) * (w - Math.abs(s)) * .9; if (a < .75 && Math.abs(s) < .4) slow = Math.min(slow, .15); } }; if (dist < 45) { meet(me, .8); for (const q of this.folk) if (q !== f && q !== L && q.lead !== f) meet(q, .55); }
      f.av += (Math.max(-.7, Math.min(.7, av)) - f.av) * Math.min(1, dt * 2.2);
      if (L) { f.s = L.s; f.rest = L.rest; f.d = L.d + Math.sin(f.p.t * .2) * .08; f.cur = L.cur; } else {
        // Stop now and then to look about or check a phone; rest a moment at each end; wait for a gap before crossing.
        if (f.rest > 0) { f.rest -= dt; if (f.rest <= 0) { f.rest = 0; const mid = P.at(P.L / 2, {}); if (f.road && (f.held = (f.held || 0) + 1) < 14 && this.cars.some(c => c.v > 1 && Math.hypot(c.x - mid.x, c.z - mid.z) < 9)) f.rest = .8; else { f.held = 0; if (f.turn) { f.s = f.turn; f.turn = 0; } } } } else if (!f.road && (f.next -= dt) < 0) { f.next = 25 + R() * 50; f.rest = 3 + R() * 5; f.act = R() < .5 ? 'look' : 'phone'; }
        const goal = f.rest ? 0 : f.v * slow; f.cur += Math.max(-2.4 * dt, Math.min(1.5 * dt, goal - f.cur)); f.d += f.cur * f.s * dt; if (!f.rest && ((f.d > P.L - .15 && f.s > 0) || (f.d < .15 && f.s < 0))) { f.turn = -f.s; f.rest = f.road ? 2 + R() * 7 : 1 + R() * 3; f.act = 'idle'; } f.d = Math.max(0, Math.min(P.L, f.d));
      }
      const still = f.cur < .12; p.play(still ? (L || f.act === undefined ? 'idle' : f.act) : 'walk'); P.at(f.d, o); const keep = L ? L.keep + (L.o > 0 ? -.68 : .68) : (f.keep = (f.keep ?? f.o + f.s * .25) + (f.o + f.s * .25 - (f.keep ?? f.o + f.s * .25)) * Math.min(1, dt * .8)), aside = f.off = (f.off || 0) + (f.av * f.s - (f.off || 0)) * Math.min(1, dt * 3), side = this.clear(f, P, keep, dt); f.x = o.x + Math.cos(o.r) * (side + aside); f.z = o.z - Math.sin(o.r) * (side + aside);
      const go = f.turn && f.rest < 1 ? f.turn : f.s, want = (go > 0 ? o.r : o.r + Math.PI) + (still ? 0 : f.av * .25); f.h ??= want; f.h += Math.atan2(Math.sin(want - f.h), Math.cos(want - f.h)) * Math.min(1, dt * 3.2); p.at(f.x, this.floor(f.x, f.z), f.z, f.h); p.update(dt, still ? 1 : Math.max(.35, f.cur) * p.k.clips.walk.s / p.stride, dist);
    }
  }
}
