// Trees grown in code. Leaf and bark photos: Poly Haven (CC0).
import { rise } from './land.js';
import * as THREE from 'three';
import { rng } from './core.js';
import { plant } from './lod.js';
import { BLOOMS, CLIMBS, bloomSheet, petals } from './bougainvillea.js';
export const wind = { value: 0 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const KINDS = {
  // Spreading rain tree that roofs the road; cells are [column, row] of the 4 x 4 leaf sheet.
  rain: { cells: [[2, 1], [3, 1], [2, 1]], tint: ['#c5e07a', '#a9cc62', '#dcea96'], h: 4.2, r: .34, fork: 4, len: 4.6, up: .42, depth: 4, card: 1.8, per: 14, bend: .16 },
  broad: { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], tint: ['#b5cf7d', '#93b563', '#cfe092'], h: 2.6, r: .2, fork: 3, len: 2.5, up: .75, depth: 4, card: 1.2, per: 12, bend: .13 },
  neem: { cells: [[0, 1], [1, 1]], tint: ['#a9c774', '#8db060', '#c0d68a'], h: 3.2, r: .24, fork: 3, len: 3, up: .85, depth: 4, card: 1.45, per: 12, bend: .13 },
  // Rain tree in January: mostly bare twigs against the sky.
  bare: { cells: [[2, 1], [3, 1]], tint: ['#b9bd84', '#a3ab6c', '#c9c08a'], h: 5, r: .27, fork: 3, len: 4.2, up: .95, depth: 6, card: .8, per: 2, bend: .2, shrink: .7 },
  // Bougainvillea: a few leaning stems whose long shoots arch over and hang. Its sprays are on a 2 x 2 sheet of their own.
  bloom: { cells: [[0, 0], [1, 0], [0, 1], [0, 0], [1, 1], [1, 1]], tint: ['#ffffff', '#e3c4d4', '#f6e2ec'], h: 1.95, r: .1, fork: 5, len: 1.45, up: 1.2, depth: 4, card: .62, per: 9, bend: .2, droop: .1, sheet: 2 },
  bush: { cells: [[0, 2], [1, 2], [0, 0]], tint: ['#aecb74', '#c9dc8e'], h: .25, r: .04, fork: 4, len: .6, up: .8, depth: 2, card: .75, per: 6, bend: .2 },
};
function grow(kind, seed) {
  const K = KINDS[kind], r = rng(seed), wood = { p: [], n: [], u: [], i: [], far: [] }, tips = [];
  const limb = (a, dir, len, r0, r1, bend, side = 6) => { // a tapering tube
    const N = 5, pts = [a.clone()], d = dir.clone(); for (let i = 0; i < N; i++) { d.add(V((r() - .5) * bend * 2.4, (r() - .42) * bend * 1.5 - (K.droop || 0) * (len < K.len ? 1 : 0), (r() - .5) * bend * 2.4)).normalize(); pts.push(pts.at(-1).clone().addScaledVector(d, len / N)); }
    const base = wood.p.length / 3, up = Math.abs(dir.y) > .9 ? V(1, 0, 0) : V(0, 1, 0);
    pts.forEach((p, i) => { const t = (pts[i + 1] || p).clone().sub(pts[i ? i - 1 : 0]).normalize(), s = t.clone().cross(up).normalize(), q = s.clone().cross(t), R = r0 + (r1 - r0) * i / N; for (let j = 0; j <= side; j++) { const A = j / side * Math.PI * 2, n = s.clone().multiplyScalar(Math.cos(A)).addScaledVector(q, Math.sin(A)); wood.p.push(p.x + n.x * R, p.y + n.y * R, p.z + n.z * R); wood.n.push(n.x, n.y, n.z); wood.u.push(j / side * Math.max(1, Math.round(r0 * 6)), i / N * len / 1.4); } });
    for (let i = 0; i < N; i++) for (let j = 0; j < side; j++) { const o = base + i * (side + 1) + j; const T = [o, o + side + 1, o + 1, o + 1, o + side + 1, o + side + 2]; wood.i.push(...T); if (side > 3 || kind === 'bare') wood.far.push(...T); } return { end: pts.at(-1), dir: d, pts };
  };
  const branch = (a, dir, len, rad, depth) => {
    const b = limb(a, dir, len, rad, rad * .62, K.bend, depth > 2 ? 7 : 3); if (depth <= 1) { tips.push({ p: b.end, d: b.dir }); tips.push({ p: b.pts[3], d: b.dir }); return; }
    const n = depth > 2 ? 3 : 2 + (r() < .5), off = r() * 7; for (let i = 0; i < n; i++) { const A = off + i / n * Math.PI * 2, side = V(Math.cos(A), K.up * .55, Math.sin(A)); branch(i ? b.pts[4 - (i > 1)] : b.end, b.dir.clone().multiplyScalar(.95).addScaledVector(side, .72).normalize(), len * ((K.shrink || .62) + r() * .2), rad * (i ? .5 : .6), depth - 1); }
  };
  const t = limb(V(0, -.2, 0), V((r() - .5) * .25, 1, (r() - .5) * .25).normalize(), K.h, K.r * 1.25, K.r, K.bend * .5, 9);
  for (let i = 0; i < K.fork; i++) { const A = i / K.fork * Math.PI * 2 + r(), d = V(Math.cos(A), K.up + r() * .3, Math.sin(A)).normalize(); branch(t.end, d, K.len * (.85 + r() * .3), K.r * .66, K.depth - 1); }
  const c = tips.reduce((s, q) => s.add(q.p), V(0, 0, 0)).divideScalar(tips.length), L = leaves(K.sheet); for (const q of tips) for (let i = 0; i < K.per; i++) { const s = K.card * 1.15, p = q.p.clone().add(V((r() - .5) * s, (r() - .55) * s * .8, (r() - .5) * s)); L.card(p, V(r() - .5 + q.d.x, r() * .6 - .1, r() - .5 + q.d.z).normalize(), K.card * (.75 + r() * .5), K.cells[Math.floor(r() * K.cells.length)], K.tint[Math.floor(r() * K.tint.length)], c, r); }
  return { wood, leaf: L.o, tips, mid: c };
}
/** Bougainvillea through the crown of a big tree: pink over a few whole boughs, thinning at their edges, never an even sprinkle. */
function climb({ tips, mid }, part, seed, toGate) { // the first boughs to flower are those facing the gate
  const r = rng(seed), L = leaves(2), far = tips.map(q => q.p.distanceTo(mid) * .6 + q.p.clone().sub(mid).dot(toGate)), at = tips.map((q, i) => i).sort((a, b) => far[b] - far[a]), hubs = []; for (const i of at) if (hubs.length < 5 && hubs.every(h => h.distanceTo(tips[i].p) > 3)) hubs.push(tips[i].p);
  const near = tips.map(q => [Math.min(...hubs.map(h => h.distanceTo(q.p))) + r() * .9, q]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(tips.length * part));
  for (const [, q] of near) for (let i = 0; i < 17; i++) { const out = q.p.clone().sub(mid).setY(0).normalize(), p = q.p.clone().addScaledVector(out, .35 + r() * .5).add(V((r() - .5) * 1.7, (r() - .5) * 1.5, (r() - .5) * 1.7)); L.card(p, V(out.x * .7 + (r() - .5) * .8, r() * 1.1 - .45, out.z * .7 + (r() - .5) * .8).normalize(), .8 + r() * .45, [[0, 0], [1, 0], [0, 1], [1, 1]][Math.floor(r() * 4)], ['#ffffff', '#e3c4d4', '#f6e2ec'][Math.floor(r() * 3)], mid, r); }
  return L.o;
}
/** Mast tree (Ashoka): a tall column of hanging leaves. */
function mast(seed) {
  const r = rng(seed), L = leaves(), H = 9.5, wood = { p: [], n: [], u: [], i: [] }; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 7; j++) { const A = j / 7 * Math.PI * 2, R = .16 * (1 - i / 8); wood.p.push(Math.cos(A) * R, i / 6 * H * .95 - .1, Math.sin(A) * R); wood.n.push(Math.cos(A), 0, Math.sin(A)); wood.u.push(j / 7, i * 1.1); } for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const o = i * 8 + j; wood.i.push(o, o + 8, o + 1, o + 1, o + 8, o + 9); }
  // Leaves hang in ragged skirts, with gaps where the trunk shows.
  const lump = Array.from({ length: 40 }, () => .55 + r() * .75);
  for (let i = 0; i < 620; i++) { const t = Math.pow(r(), .8), y = 2.3 + t * (H - 2.2), A = r() * Math.PI * 2, k = lump[(Math.floor(A / 6.284 * 5) + Math.floor(t * 8) * 5) % 40], R = (1.0 - t * .72) * k * (.35 + r() * .7); L.card(V(Math.cos(A) * R, y, Math.sin(A) * R), V(Math.cos(A) * .42 + (r() - .5) * .3, -1, Math.sin(A) * .42 + (r() - .5) * .3).normalize(), .7 + r() * .55, r() < .5 ? [0, 1] : [1, 1], ['#a9b57e', '#8b9a62', '#c3c48c', '#76875a'][Math.floor(r() * 4)], V(0, y - .4, 0), r); }
  return { wood, leaf: L.o };
}
/** Areca palm: a clump of arching fronds. */
function palm(seed) {
  const r = rng(seed), o = leaves().o, col = new THREE.Color();
  for (let f = 0; f < 15; f++) { const A = f * 2.4 + r(), L = 1.7 + r() * 1.1, el = .75 + r() * .6, cx = Math.cos(A), cz = Math.sin(A), b = o.p.length / 3, ph = r(); col.set(['#a8b878', '#c2c987', '#8fa267'][f % 3]).multiplyScalar(1.1);
    for (let i = 0; i <= 7; i++) { const t = i / 7, d = L * t * Math.cos(el) + t * t * L * .35, y = .5 + L * t * Math.sin(el) * 1.35 - t * t * L * .75; for (const s of [-1, 0, 1]) { const w = .42 * s; o.p.push(cx * (d + .08) - cz * w, y - Math.abs(s) * .13, cz * (d + .08) + cx * w); o.n.push(cx * .3, .9, cz * .3); o.u.push(.505 + t * .49, 1 - (.523 + (s + 1) / 2 * .21)); o.c.push(col.r, col.g, col.b); o.w.push(t, ph); } }
    for (let i = 0; i < 7; i++) for (const s of [0, 1]) { const q = b + i * 3 + s; o.i.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } }
  const wood = { p: [], n: [], u: [], i: [] }; for (let k = 0; k < 5; k++) { const x = (r() - .5) * .4, z = (r() - .5) * .4, b = wood.p.length / 3; for (const y of [-.1, .9]) for (let j = 0; j <= 5; j++) { const A = j / 5 * Math.PI * 2; wood.p.push(x + Math.cos(A) * .035, y, z + Math.sin(A) * .035); wood.n.push(Math.cos(A), 0, Math.sin(A)); wood.u.push(j / 5, y); } for (let j = 0; j < 5; j++) wood.i.push(b + j, b + j + 6, b + j + 1, b + j + 1, b + j + 6, b + j + 7); }
  return { wood, leaf: o };
}
function leaves(sheet = 4) {
  const o = { p: [], n: [], u: [], c: [], w: [], i: [] }, col = new THREE.Color();
  return { o, card(p, up, s, cell, tint, centre, r) { // two crossed quads would double the cost; one bent quad reads well enough
    const side = V(r() - .5, (r() - .5) * .5, r() - .5).cross(up).normalize(), fw = side.clone().cross(up).normalize(), n = p.clone().sub(centre); n.y = n.y * .8 + s * .7; n.normalize(); const b = o.p.length / 3, f = .72 + r() * .42; col.set(tint).multiplyScalar(f * 1.45); const ph = r();
    for (const [u, v] of [[0, 0], [.5, 0], [1, 0], [0, 1], [.5, 1], [1, 1]]) { const k = (u - .5) * s, bow = (.25 - (u - .5) ** 2) * s * .55; o.p.push(p.x + side.x * k + up.x * v * s + fw.x * bow, p.y + side.y * k + up.y * v * s + fw.y * bow, p.z + side.z * k + up.z * v * s + fw.z * bow); o.n.push(n.x, n.y, n.z); o.u.push((cell[0] + .01 + u * .98) / sheet, 1 - (cell[1] + .995 - v * .985) / sheet); o.c.push(col.r, col.g, col.b); o.w.push(v * .8 + .2, ph); }
    o.i.push(b, b + 1, b + 4, b, b + 4, b + 3, b + 1, b + 2, b + 5, b + 1, b + 5, b + 4); } };
}
/** The crown from a distance: one card in three, larger, each a plain quad. */
const sparse = a => { const o = { p: [], n: [], u: [], c: [], w: [], i: [] }, n = a.p.length / 18; for (let k = 0; k < n; k += 3) { const b = k * 6, base = o.p.length / 3, C = [0, 1, 2].map(e => (a.p[b * 3 + e] + a.p[(b + 2) * 3 + e] + a.p[(b + 3) * 3 + e] + a.p[(b + 5) * 3 + e]) / 4); for (const v of [0, 2, 3, 5]) { for (let e = 0; e < 3; e++) { o.p.push(C[e] + (a.p[(b + v) * 3 + e] - C[e]) * 1.62); o.n.push(a.n[(b + v) * 3 + e]); o.c.push(a.c[(b + v) * 3 + e]); } o.u.push(a.u[(b + v) * 2], a.u[(b + v) * 2 + 1]); o.w.push(a.w[(b + v) * 2], a.w[(b + v) * 2 + 1]); } o.i.push(base, base + 1, base + 3, base, base + 3, base + 2); } return o; };
const geom = a => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); if (a.c) g.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3)); if (a.w) g.setAttribute('sway', new THREE.Float32BufferAttribute(a.w, 2)); g.setIndex(a.i); return g; };

export function plantTrees(scene, loader, list, aniso) {
  const load = (n, s) => { const t = loader.load(`assets/tex/${n}.webp`); t.anisotropy = aniso; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; }, wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const bark = new THREE.MeshStandardMaterial({ map: wrap(load('bark', true)), normalMap: wrap(load('bark-nor')), roughness: .95, color: '#b9ab98' });
  const dress = (map, green) => { const leaf = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .8 });
  const sway = 'float sw=uWind; vec3 wo=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;\n#ifdef USE_INSTANCING\n wo=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;\n#endif\n transformed+=sway.x*vec3(sin(sw*1.3+wo.x+position.y*.6+sway.y*6.3),.5*sin(sw*2.1+sway.y*9.),cos(sw*1.1+wo.z+position.x*.5+sway.y*5.))*.055;';
  leaf.onBeforeCompile = s => { s.uniforms.uWind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sway;uniform float uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + sway);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=${green ? 'mix(vec3(l)*vec3(1.14,1.03,.72),diffuseColor.rgb,.36)*vec3(.9,.86,.78)' : 'mix(vec3(l),diffuseColor.rgb,1.16)*.62'}; }`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
      // Sunlight through leaves: the far side of the crown still glows yellow-green.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n{ vec3 L=directionalLights[0].direction; float back=max(0.,dot(-normal,L))*.55+.12*pow(max(0.,dot(-geometryViewDir,L)),3.); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*${green ? 'vec3(1.1,1.08,.6)' : 'vec3(1.2)'}*back*.24; }\n#endif\n reflectedLight.directSpecular*=.12; reflectedLight.indirectSpecular*=.0;`); }; leaf.customProgramCacheKey = () => 'leaf' + green;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .42, side: THREE.DoubleSide }); return { leaf, depth }; }, plain = dress(load('foliage', true), true), pink = dress(bloomSheet(), false);
  list = [...list, ...BLOOMS.map(([x, z, s, r], v) => ({ kind: 'bloom', x, z, s, r, v }))]; petals(scene, wind);
  const groups = new Map(); for (const t of list) { const k = `${t.kind}:${t.v % (t.kind === 'rain' ? 4 : 3)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (const [k, ts] of groups) { const [kind, v] = k.split(':'), g = kind === 'mast' ? mast(+v * 13 + 5) : kind === 'palm' ? palm(+v * 17 + 2) : grow(kind, +v * 31 + 9);
    const { leaf, depth } = kind === 'bloom' ? pink : plain, wood = geom(g.wood), crown = geom(g.leaf), light = kind === 'palm' ? crown : geom(sparse(g.leaf)), trunk = g.wood.far?.length ? wood.clone().setIndex(g.wood.far) : wood; crown.computeBoundingSphere(); const B = crown.boundingSphere;
    const put = (t => { const s = t.s * Math.max(t.sw || 1, t.sy || 1), y = (t.y ?? .15) + rise(t.x); q.setFromAxisAngle(up, t.r); return { m: m.compose(V(t.x, y, t.z), q, V(t.s * (t.sw || 1), t.s * (t.sy || 1), t.s * (t.sw || 1))).clone(), x: t.x, y: y + B.center.y * t.s * (t.sy || 1), z: t.z, r: (B.radius + Math.hypot(B.center.x, B.center.z)) * s + .5 }; }); plant(scene, ts.map(put), [[wood, bark], [crown, leaf]], [[trunk, bark], [light, leaf]], [[trunk, undefined], [light, depth]]);
    for (const t of ts) { const c = CLIMBS.find(([x, z]) => x === t.x && z === t.z); if (!c) continue; const o = climb(g, c[2], Math.round(t.x * 10) + 700, V(-t.x, 0, 1 - t.z).normalize().applyAxisAngle(up, -t.r)), thin = geom(sparse(o)); plant(scene, [put(t)], [[geom(o), pink.leaf]], [[thin, pink.leaf]], [[thin, pink.depth]]); } }
}
