// Draws only what can be seen, and draws far things simply. This is what keeps the walk smooth on ordinary laptops and phones.
import * as THREE from 'three';

/** Detail steps, best first. dpr: sharpness; film: contact shadows and grain; map, half, every: shadow picture size, reach in metres and how often it is redrawn;
 *  car, tree: how near something must be for its full model; folk: how far people are drawn; small: how far pipes, wires and cloth are drawn. */
export const LEVELS = [
  { dpr: 1.75, film: true, map: 4096, half: 48, every: 2, car: 24, tree: 42, folk: 90, folkShade: 34, small: 190, face: 9 },
  { dpr: 1.25, film: true, map: 2048, half: 42, every: 3, car: 18, tree: 32, folk: 80, folkShade: 26, small: 150, face: 7 },
  { dpr: 1, film: false, map: 2048, half: 38, every: 4, car: 14, tree: 22, folk: 70, folkShade: 18, small: 120, face: 5 },
  { dpr: .8, film: false, map: 1024, half: 30, every: 5, car: 10, tree: 15, folk: 55, folkShade: 12, small: 90, face: 4 },
  { dpr: .62, film: false, map: 1024, half: 24, every: 6, car: 7, tree: 9, folk: 45, folkShade: 8, small: 70, face: 3 },
];
const PV = new THREE.Matrix4(), S = new THREE.Sphere(), frustum = new THREE.Frustum();
export const view = { ...LEVELS[0], eye: new THREE.Vector3(),
  aim(camera) { camera.updateMatrixWorld(); this.eye.setFromMatrixPosition(camera.matrixWorld); frustum.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); },
  sees(x, y, z, r) { S.center.set(x, y, z); S.radius = r; return frustum.intersectsSphere(S); },
  far(x, z) { return Math.hypot(x - this.eye.x, z - this.eye.z); } };

const herds = [], still = [];
/** An instanced mesh whose list of copies is rewritten every frame. */
export function flock(scene, geo, mat, matrices, colours) { const I = new THREE.InstancedMesh(geo, mat, matrices.count); I.instanceMatrix = matrices; if (colours) I.instanceColor = colours; I.receiveShadow = true; I.frustumCulled = false; I.count = 0; scene.add(I); return I; }
export const slots = (n, k = 16) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Only throws a shadow; is never drawn itself. */
export function shadowOnly(scene, geo, matrices, depth) { const I = flock(scene, geo, ghost, matrices); I.castShadow = true; I.receiveShadow = false; I.casts = 0; if (depth) I.customDepthMaterial = depth; I.onBeforeShadow = () => { I.count = I.casts; }; I.onBeforeRender = () => { I.count = 0; }; return I; }
export const tell = (I, n) => { I.count = n; I.visible = n > 0; };

/** Things that never move, many copies of a few models (trees). items: { m: Matrix4, x, y, z, r }. near and far: [[geometry, material], ...]; cast: [[geometry, depth material], ...]. */
export function plant(scene, items, near, far, cast) {
  const n = items.length, N = slots(n), F = slots(n), C = slots(n), name = I => { I.name = 'tree'; return I; };
  herds.push({ items, N, F, C, near: near.map(([g, m]) => name(flock(scene, g, m, N))), far: far.map(([g, m]) => name(flock(scene, g, m, F))), cast: cast.map(([g, d]) => name(shadowOnly(scene, g, C, d))) });
}
/** Many small copies of one thing over a wide area, cut into tiles so that tiles out of sight cost nothing. list: { m, c }. */
export function tiles(scene, geo, mat, list, { size = 30, rough, swap = 35, reach, shadow } = {}) {
  const T = new Map(), c = new THREE.Color(); for (const e of list) { const k = Math.floor(e.m.elements[12] / size) + '|' + Math.floor(e.m.elements[14] / size); T.has(k) ? T.get(k).push(e) : T.set(k, [e]); }
  for (const L of T.values()) { const I = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((e, i) => { I.setMatrixAt(i, e.m); I.setColorAt(i, c.set(e.c)); }); I.computeBoundingSphere(); I.receiveShadow = true; I.castShadow = !!shadow; scene.add(I); still.push({ I, s: I.boundingSphere, geo, rough, swap, reach }); }
}
/** Small street detail that is not worth drawing from far away. */
export function detail(mesh) { mesh.geometry.computeBoundingSphere(); still.push({ I: mesh, s: mesh.geometry.boundingSphere }); }

/** Once a frame, after everything has moved. */
export function cull() {
  const cast = view.half + 4;
  for (const h of herds) { let a = 0, b = 0, c = 0; for (const q of h.items) { const d = view.far(q.x, q.z); if (view.sees(q.x, q.y, q.z, q.r)) { if (d - q.r * .5 < view.tree) q.m.toArray(h.N.array, a++ * 16); else q.m.toArray(h.F.array, b++ * 16); } if (d < cast + q.r) q.m.toArray(h.C.array, c++ * 16); } h.N.needsUpdate = h.F.needsUpdate = h.C.needsUpdate = true; for (const I of h.near) tell(I, a); for (const I of h.far) tell(I, b); for (const I of h.cast) { I.casts = c; I.visible = c > 0; } }
  for (const q of still) { const d = view.far(q.s.center.x, q.s.center.z) - q.s.radius; q.I.visible = d < (q.reach ?? view.small); if (q.rough) { const g = d > q.swap ? q.rough : q.geo; if (q.I.geometry !== g) q.I.geometry = g; } }
}

/** A light stand-in for a detailed model: points that share a small cell are merged, and whatever collapses is dropped.
 *  parts: { p, n, c } triangle lists, with `tint` when the part takes the vehicle's own colour and `mul` for the colour of its material. */
export function thin(parts, cell) {
  const spot = new Map(), out = new Map(), pos = [], nor = [], col = [], tin = [], idx = [], done = new Set(), key = (x, y, z) => ((Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512);
  for (const { p } of parts) for (let i = 0; i < p.length; i += 3) { const k = key(p[i], p[i + 1], p[i + 2]), s = spot.get(k); if (s) { s[0] += p[i]; s[1] += p[i + 1]; s[2] += p[i + 2]; s[3]++; } else spot.set(k, [p[i], p[i + 1], p[i + 2], 1]); }
  parts.forEach(({ p, n, c, tint = 0, mul = [1, 1, 1] }, part) => {
    for (let i = 0; i < p.length; i += 9) {
      const K = [0, 3, 6].map(o => key(p[i + o], p[i + o + 1], p[i + o + 2])); if (K[0] === K[1] || K[1] === K[2] || K[0] === K[2]) continue; const id = [...K].sort().join(); if (done.has(id + part)) continue; done.add(id + part);
      idx.push(...[0, 3, 6].map((o, q) => { const j = i + o, a = [n[j], n[j + 1], n[j + 2]], b = a.map(Math.abs), m = b.indexOf(Math.max(...b)), w = `${K[q]}|${part}|${m}${a[m] < 0}`; let v = out.get(w); if (v === undefined) { out.set(w, v = pos.length / 3); const s = spot.get(K[q]); pos.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]); nor.push(0, 0, 0); col.push(c[j] * mul[0], c[j + 1] * mul[1], c[j + 2] * mul[2]); tin.push(tint); } for (let e = 0; e < 3; e++) nor[v * 3 + e] += a[e]; return v; }));
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('tinted', new THREE.Float32BufferAttribute(tin, 1)); g.setIndex(idx); g.normalizeNormals(); return g;
}
