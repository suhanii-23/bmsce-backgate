// Car bodies: one smooth shell per car, cut for wheels and windows, with lamps and trim laid onto its surface.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const ease = t => t * t * (3 - 2 * t);
/** Reads a height off a list of [z, y] points, rounding the corners between them. */
function curve(p, soft = .12) { const at = z => { if (z <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (z <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (z - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1]; }; return z => { let s = 0; for (let i = -3; i <= 3; i++) s += at(z + i * soft / 3); return s / 7; }; }

/**
 * top: roof line from tail to nose. belt: bottom edge of the windows. cowl, roofF, roofR, tail: where the windscreen
 * and the back window start and stop. pillars: [z, half width] of the dark posts between side windows.
 */
export function shell(k, o) {
  const { L, W, wb, r, top, belt, cowl, roofF, roofR, tail, sideF, sideR, pillars = [], lo = .2, lean = .36, nose = .16, clad } = o, f = L / 2, a = wb / 2, ar = r + .05, T = curve(top, o.soft), B = curve(belt), end = .3, half = 14, N = half * 2;
  const Z = new Set(); for (let i = 0; i <= 14; i++) { const t = end * (1 - Math.sin(i / 14 * Math.PI / 2)); Z.add(-f + t).add(f - t); } for (let z = -f + end; z < f - end; z += .07) Z.add(z); for (const s of [-a, a]) { for (let i = 1; i < 14; i++) Z.add(s - Math.cos(i / 14 * Math.PI) * ar); for (const q of [-1, 1]) Z.add(s + q * ar).add(s + q * (ar + .003)); }
  for (const z of [cowl, roofF, roofR, tail, sideF, sideR]) Z.add(z); for (const [z, w] of pillars) Z.add(z - w).add(z + w);
  const zs = [...Z].sort((x, y) => x - y).filter((z, i, l) => !i || z - l[i - 1] > .0015), P = [], H = [];
  for (const z of zs) {
    const t = Math.max(0, (Math.abs(z) - f + end) / end), e = 1 - Math.sqrt(Math.max(0, 1 - t * t)), front = z > 0, tEnd = front ? o.noseY : o.tailY, y1 = T(z) - (T(z) - tEnd) * e * .72, y0 = lo + .1 * e, w = W / 2 * (1 - nose * e - (front ? .05 : .03) * ease(Math.min(1, Math.max(0, (Math.abs(z) - f * .55) / (f * .45))))), S = Math.min(B(z), y1 - .012), h = y1 - S;
    const X = u => w * .925 - lean * h * u, up = Math.min(.085, h * .4), q = [[0, y0], [w * .72, y0], [w * .95, y0 + .05], [w * .99, y0 + (S - y0) * .3], [w, y0 + (S - y0) * .55], [w * .985, y0 + (S - y0) * .8], [w * .955, S - .018], [w * .925, S], [X(.05), S + h * .05], [X(.5) + h * .035, S + h * .5], [X(1), y1 - up], [X(1) - .045, y1 - up * .3], [(X(1) - .05) * .9, y1 - .004], [X(1) * .5, y1 + .012], [0, y1 + .016]];
    for (const s of [-a, a]) { const d = Math.abs(z - s); if (d <= ar + .0005) { const Y = r + Math.sqrt(Math.max(0, ar * ar - d * d)); q[1] = [w - .3, Math.max(Y, y0)]; for (let i = 2; i < 7; i++) q[i][1] = Math.max(q[i][1], Y); } }
    H.push(h); for (let j = 0; j <= half; j++) P.push(q[j][0], q[j][1], z); for (let j = half - 1; j > 0; j--) P.push(-q[j][0], q[j][1], z);
  }
  const I = [], kind = [], M = zs.length;
  for (let i = 0; i < M - 1; i++) for (let j = 0; j < N; j++) {
    const p = i * N + j, q = i * N + (j + 1) % N, z = (zs[i] + zs[i + 1]) / 2, h = (H[i] + H[i + 1]) / 2, J = j < half ? j : N - 1 - j; let c = 'paint';
    if (J < 2) c = 'under'; else if (J === 2 && clad) c = 'trim'; else if ((J === 8 || J === 9) && h > .13 && z < sideF && z > sideR) c = pillars.some(([u, w]) => Math.abs(z - u) < w) ? 'trim' : 'pane'; else if (J >= 12 && ((z > roofF && z < cowl) || (z < roofR && z > tail))) c = 'pane';
    I.push(p, q, p + N, q, q + N, p + N); kind.push(c, c);
  }
  for (const [i, s] of [[0, -1], [M - 1, 1]]) { const c = P.length / 3; P.push(0, (P[i * N * 3 + 1] + P[(i * N + half) * 3 + 1]) / 2, zs[i]); for (let j = 0; j < N; j++) { const p = i * N + j, q = i * N + (j + 1) % N; s < 0 ? I.push(c, q, p) : I.push(c, p, q); kind.push('paint'); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  // Make sure the outside faces out, whichever way the outline ran.
  { const e1 = new THREE.Vector3(), A = [0, 1, 2].map(n => new THREE.Vector3().fromArray(P, I[(Math.floor(M / 2) * N + 4) * 6 + n] * 3)); e1.crossVectors(A[1].clone().sub(A[0]), A[2].clone().sub(A[0])); if (e1.x < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); } }
  g = toCreasedNormals(g, .62); const gp = g.attributes.position.array, gn = g.attributes.normal.array, out = {}, put = (n, t, flip) => { const b = out[n] ??= { p: [], n: [] }; for (const v of flip ? [2, 1, 0] : [0, 1, 2]) for (let c = 0; c < 3; c++) { b.p.push(gp[(t * 3 + v) * 3 + c]); b.n.push(gn[(t * 3 + v) * 3 + c] * (flip ? -1 : 1)); } };
  kind.forEach((c, t) => { put(c, t); if (c !== 'pane' && c !== 'under') put('inside', t, true); });
  const raw = (part, col, b) => { if (!b) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); k.add(part, q, col); };
  raw('paint', '#fff', out.paint); raw('pane', '#fff', out.pane); raw('rough', '#101112', out.under); raw('rough', '#1b1c1d', out.trim); raw('rough', '#2b2826', out.inside);
  for (const s of [-1, 1]) for (const z of [-a, a]) k.wheel(s * (W / 2 - .115), r, z, r, .19, { spokes: 5, hub: o.rim || '#9b9fa2' });
  // Lay a four-cornered patch on the body, seen from the front, the back or a side.
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster();
  k.patch = (part, col, side, q, nx = 6, ny = 2, lift = .006) => {
    const d = { front: [0, 0, -1], back: [0, 0, 1], left: [-1, 0, 0], right: [1, 0, 0] }[side], D = new THREE.Vector3(...d), V = [], ok = [], NN = [], IX = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const u = i / nx, v = j / ny, m = c => (q[0][c] * (1 - u) + q[1][c] * u) * (1 - v) + (q[3][c] * (1 - u) + q[2][c] * u) * v, h = m(0), y = m(1); ray.set(new THREE.Vector3(d[2] ? h : -d[0] * 5, y, d[2] ? -d[2] * 5 : h), D); const hit = ray.intersectObject(mesh, false)[0]; ok.push(!!hit); const n = hit ? hit.face.normal.clone() : new THREE.Vector3(); if (n.dot(D) > 0) n.negate(); const p = hit ? hit.point.addScaledVector(n, lift) : n; V.push(p.x, p.y, p.z); NN.push(n.x, n.y, n.z); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const p = i * (ny + 1) + j, t = [p, p + ny + 1, p + ny + 2, p + 1]; if (t.some(x => !ok[x])) continue; const v = t.map(x => new THREE.Vector3().fromArray(V, x * 3)), n = v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0])); n.dot(D) < 0 ? IX.push(t[0], t[1], t[2], t[0], t[2], t[3]) : IX.push(t[0], t[2], t[1], t[0], t[3], t[2]); }
    if (!IX.length) return k; const b = { p: [], n: [] }; for (const i of IX) { b.p.push(...V.slice(i * 3, i * 3 + 3)); b.n.push(...NN.slice(i * 3, i * 3 + 3)); } raw(part, col, b); return k;
  };
  k.both = (part, col, side, q, nx, ny, lift) => { if (side === 'side') { k.patch(part, col, 'left', q, nx, ny, lift); k.patch(part, col, 'right', q, nx, ny, lift); } else { k.patch(part, col, side, q, nx, ny, lift); k.patch(part, col, side, q.map(([x, y]) => [-x, y]), nx, ny, lift); } return k; };
  return k;
}
/** Seats, dashboard and steering wheel, for looking in through the glass. India drives on the left, so the wheel is on the right. */
export function cabin(k, { y = .42, z = 0, w = .36, rear = -.85, dash = .74, dashY = .8 }) {
  const C = '#5d564d', D = '#26241f'; for (const s of [-1, 1]) { k.box('soft', C, s * w, y, z, .46, .14, .48); k.box('soft', C, s * w, y + .36, z - .27, .44, .6, .13, -.2); k.box('soft', C, s * w, y + .74, z - .35, .24, .17, .09, -.15); }
  k.box('soft', C, 0, y, rear, w * 2 + .5, .14, .46); k.box('soft', C, 0, y + .34, rear - .26, w * 2 + .5, .56, .13, -.2); k.box('rough', D, 0, dashY, dash, w * 2 + .56, .16, .34); k.add('rough', new THREE.TorusGeometry(.17, .016, 6, 20), D, -w, dashY + .08, dash - .3, -.45); k.box('rough', D, 0, y - .12, -.2, w * 2 + .5, .04, 2);
  k.seat = [-w, y + .1, z - .08]; k.seat2 = [w, y + .1, z - .08]; return k;
}
