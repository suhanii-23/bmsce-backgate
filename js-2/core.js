// Building blocks shared by everything: surfaces, a geometry batcher, sign painting and collision.
import { rise } from './land.js';
import { detail } from './lod.js';
import * as THREE from 'three';

export const night = { value: 0 };            // 0 day, 1 night. Shared by every glowing surface.
const TILE = { asphalt: 4, paving: 2.4, slab: 3, rubble: 2.6, brick: 1.7, plaster: 3, concrete: 3, dirt: 4, shutter: 2, cement: 3, litter: 2.5, bark: 1.5 };
// Average linear colour of each photo, so that a tint given in code is the colour you see.
let MEAN = {};
export const mats = {};

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function noiseTexture() {
  const N = 256, r = rng(7), d = new Uint8Array(N * N * 4), f = new Float32Array(N * N);
  for (const [cells, amp] of [[4, .45], [8, .27], [16, .16], [32, .12]]) {
    const g = Array.from({ length: cells * cells }, r), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * cells, v = y / N * cells, i = u | 0, j = v | 0, a = s(u - i), b = s(v - j), G = (p, q) => g[(q % cells) * cells + (p % cells)];
      f[y * N + x] += amp * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b);
    }
  }
  for (let i = 0; i < N * N; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.max(0, Math.min(255, (f[i] - .2) / .6 * 255)); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Adds dirt, damp streaks and broad patches of colour, placed by world position so nothing looks tiled. */
function weather(m, noise, mean, grime) {
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = { value: noise }; s.uniforms.uMean = { value: new THREE.Vector3(...mean) }; s.uniforms.uGrime = { value: grime };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform sampler2D uNoise;uniform vec3 uMean;uniform float uGrime;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb/=uMean;
        { float n=texture2D(uNoise,vWP.xz*.023+vWP.y*.017).r; diffuseColor.rgb*=mix(.8,1.16,n);
          if(uGrime<0.){ float A=texture2D(uNoise,vWP.xz*.061).r,B=texture2D(uNoise,vWP.zx*.19+.37).r,C=texture2D(uNoise,vWP.xz*.71).r; diffuseColor.rgb*=1.-.34*smoothstep(.56,.8,B)*C*1.6; diffuseColor.rgb*=1.-.4*smoothstep(.014,.002,abs(A-.5))*smoothstep(.4,.6,C)-.32*smoothstep(.01,.002,abs(B-.62))*smoothstep(.5,.62,A); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.12),.42*smoothstep(.52,.75,C*.5+A*.5)); }
          if(uGrime>0.){ float s=texture2D(uNoise,vec2((vWP.x+vWP.z)*.31,vWP.y*.028)).r, q=texture2D(uNoise,vec2((vWP.x-vWP.z)*.09,vWP.y*.09)).r;
            diffuseColor.rgb*=1.-uGrime*(.5*smoothstep(.5,.85,s)+.3*smoothstep(.55,.9,q));
            diffuseColor.rgb*=mix(vec3(1.-uGrime*.55,1.-uGrime*.6,1.-uGrime*.66),vec3(1.),smoothstep(0.,1.1,vWP.y+q*.6-.3)); } }`);
  };
  m.customProgramCacheKey = () => 'weather';
  return m;
}

export async function makeMaterials(loader, aniso) {
  MEAN = await (await fetch('assets/tex/means.json')).json();
  const noise = noiseTexture(), tex = (n, srgb) => { const t = loader.load(`assets/tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const photo = (n, rough, grime, ns = 1) => { mats[n] = weather(new THREE.MeshStandardMaterial({ map: tex(n + '-diff', true), normalMap: tex(n + '-nor'), normalScale: new THREE.Vector2(ns, ns), roughness: rough, vertexColors: true }), noise, MEAN[n], grime); };
  photo('asphalt', .95, -1, 1); photo('paving', .9, .15); photo('slab', .9, .2); photo('rubble', .95, .5, 1.3); photo('brick', .92, .35); photo('plaster', .9, .55, .6); photo('concrete', .92, .6); photo('dirt', 1, 0); photo('shutter', .6, .3); photo('cement', .85, .3, .5);
  mats.litter = weather(new THREE.MeshStandardMaterial({ map: tex('litter-diff', true), roughness: 1, vertexColors: true }), noise, MEAN.litter, 0);
  const plain = (n, o, g = .12) => { mats[n] = weather(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), noise, [1, 1, 1], g); };
  plain('plain', { roughness: .85 }, .38); plain('cloth', { roughness: .97, side: THREE.DoubleSide }, .35); plain('metal', { roughness: .52, metalness: .55 }, .35); plain('gloss', { roughness: .46 }, .18); plain('iron', { roughness: .62, metalness: .25 }, 0);
  mats.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .09, metalness: .4, envMapIntensity: 1.1 });
  mats.lit = glow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), .25, 3.2);     // lamps, tube lights, shop ceilings
  mats.litwin = glow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .1, metalness: .3 }), 0, 1.1, .2); // windows with someone home
  return mats;
}
/** Emits its own colour: `day` strength by day, `dark` strength at night. */
export function glow(m, day, dark, dim = 1) { // `dim` darkens the surface itself by day, as an unlit room behind glass
  m.onBeforeCompile = s => { s.uniforms.uNight = night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ndiffuseColor.rgb*=mix(${dim.toFixed(3)},1.,min(1.,uNight*3.));\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(${day.toFixed(3)},${dark.toFixed(3)},uNight);`); };
  m.customProgramCacheKey = () => `glow${day}/${dark}/${dim}`; return m;
}

const colour = new THREE.Color(), cache = new Map();
const lin = c => { let v = cache.get(c); if (!v) { colour.set(c); v = [colour.r, colour.g, colour.b]; cache.set(c, v); } return v; };
// The six faces of a box: normal, then the two directions that span it.
const FACES = [[0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1]];

export class Builder {
  constructor() { this.chunks = new Map(); this.solids = []; this.plats = []; this.pages = []; this.lamps = []; }
  chunk(mat, x, z) { const k = `${mat}|${Math.round(x / 45)}|${Math.round(z / 45)}`; let c = this.chunks.get(k); if (!c) this.chunks.set(k, c = { mat, p: [], n: [], u: [], c: [], i: [] }); return c; }
  /** Copies a geometry in. UVs are in metres (box-mapped) unless `keep`. */
  add(mat, g, m, col, keep, flat) { // flat: a fixed lift for things built level; otherwise every point follows the ground
    const e = m.elements, c = this.chunk(mat, e[12], e[14]), base = c.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, t = 1 / (TILE[mat] || 1), k = lin(col ?? '#fff');
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), d = N.getZ(i);
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      c.p.push(wx, wy + (flat ?? rise(wx)), wz); c.n.push(e[0] * a + e[4] * b + e[8] * d, e[1] * a + e[5] * b + e[9] * d, e[2] * a + e[6] * b + e[10] * d);
      if (keep) c.u.push(U.getX(i), U.getY(i)); else if (Math.abs(b) > .7) c.u.push(x * t, z * t); else if (Math.abs(a) > Math.abs(d)) c.u.push(z * t, y * t); else c.u.push(x * t, y * t);
      if (C) c.c.push(C.getX(i), C.getY(i), C.getZ(i)); else c.c.push(k[0], k[1], k[2]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) c.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) c.i.push(base + i);
  }
  build(scene) {
    for (const { mat, p, n, u, c, i } of this.chunks.values()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i);
      const m = new THREE.Mesh(g, mats[mat]); m.castShadow = !/^(asphalt|litter|lit|glass|paint\d+)$/.test(mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = mat; scene.add(m); if (/^(metal|iron|cloth|litter)$/.test(mat)) detail(m);
    }
    this.chunks.clear();
  }
  // Signs share big pictures, so a street full of shop boards costs a handful of draw calls.
  paint(w, h, fn) {
    const S = 4096; w = Math.min(S - 8, Math.ceil(w)); h = Math.min(S - 8, Math.ceil(h));
    let pg = this.pages.at(-1), spot = null;
    const fit = pg => { for (const s of pg.shelves) if (h <= s.h && h > s.h * .6 && s.x + w + 4 <= S) { const r = [s.x, s.y]; s.x += w + 4; return r; } if (pg.y + h + 4 <= S) { pg.shelves.push({ y: pg.y, h: h + 2, x: w + 4 }); const r = [0, pg.y]; pg.y += h + 6; return r; } return null; };
    if (pg) spot = fit(pg);
    if (!spot) { const cv = document.createElement('canvas'); cv.width = cv.height = S; pg = { cv, c: cv.getContext('2d'), y: 0, shelves: [], key: this.pages.length }; this.pages.push(pg); spot = fit(pg); }
    const [x, y] = spot, c = pg.c; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); fn(c, w, h); c.restore();
    return { page: pg.key, uv: [(x + 1) / S, 1 - (y + h - 1) / S, (x + w - 1) / S, 1 - (y + 1) / S] };
  }
  finishSigns(aniso, small) { // small: half-size pictures, for devices with little graphics memory
    const r = rng(41);
    for (const pg of this.pages) {
      const c = pg.c; c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(158,146,126,.24)'; c.fillRect(0, 0, 4096, 4096);
      for (let i = 0; i < 2600; i++) { const x = r() * 4096, y = r() * 4096; c.fillStyle = `rgba(${r() < .6 ? '74,62,48' : '196,186,168'},${.03 + r() * .07})`; if (r() < .5) c.fillRect(x, y, 1 + r() * 5, 30 + r() * 150); else { c.beginPath(); c.ellipse(x, y, 5 + r() * 50, 4 + r() * 22, r() * 3, 0, 7); c.fill(); } }
      c.globalCompositeOperation = 'source-over';
      if (small) { const h = document.createElement('canvas'); h.width = h.height = 2048; const x = h.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(pg.cv, 0, 0, 2048, 2048); pg.cv.width = pg.cv.height = 1; pg.cv = h; }
      const t = new THREE.CanvasTexture(pg.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
      mats['sign' + pg.key] = new THREE.MeshStandardMaterial({ map: t, alphaTest: .3, vertexColors: true, roughness: .55, side: THREE.DoubleSide });
      mats['paint' + pg.key] = new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor });
      mats['glow' + pg.key] = glow(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .45, side: THREE.DoubleSide }), .04, 1.15);
    }
  }
}

const M = () => new THREE.Matrix4(), E3 = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
const trs = (x, y, z, rx, ry, rz) => M().compose(V.set(x, y, z), Q.setFromEuler(E3.set(rx, ry, rz, 'YXZ')), ONE);

/** A place to draw from: x runs right along a front, y up, z out towards the viewer. */
export class At {
  constructor(b, x = 0, y = 0, z = 0, ry = 0, up) { this.b = b; this.flat = up ? up.flat : b.flat; this.m = trs(x, y, z, 0, ry, 0); if (up) this.m.premultiply(up.m); }
  at(x, y, z, ry = 0) { return new At(this.b, x, y, z, ry, this); }
  geo(mat, col, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, keep) { this.b.add(mat, g, this.m.clone().multiply(trs(x, y, z, rx, ry, rz)), col, keep, this.flat); return this; }
  /** From here on this frame stands level, at the height of the ground `dx` metres along it, on a footing w by d. */
  level(dx = 0, w = 0, d = 0, x = 0, z = 0) { const e = this.m.elements; this.flat = rise(e[0] * dx + e[12]); if (w) this.box('concrete', '#8b857a', x, -1.3, z, w, 1.32, d); if (w) this.box('concrete', '#8b857a', x, -4, z, w, 2.72, d); return this; }
  /** Box standing on y, centred on x and z. */
  box(mat, col, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    if (this.flat === undefined && w > 2.4 && !rx && !rz) { // long walls bend with the slope
      const q = this.m.clone().multiply(trs(x, y, z, 0, ry, 0)).elements, X = q[0] * w / 2; if (rise(q[12] - X) !== rise(q[12] + X)) { const n = Math.ceil(w / 1.5), v = w / n; for (let i = 0; i < n; i++) { const u = (i + .5) * v - w / 2; this.box(mat, col, x + u * Math.cos(ry), y, z - u * Math.sin(ry), v, h, d, ry); } return this; }
    }
    const m = this.m.clone().multiply(trs(x, y + h / 2, z, rx, ry, rz)), e = m.elements, c = this.b.chunk(mat, e[12], e[14]), t = 1 / (TILE[mat] || 1), k = lin(col), H = [w / 2, h / 2, d / 2];
    for (const f of FACES) {
      const base = c.p.length / 3, hn = Math.abs(f[0]) * H[0] + Math.abs(f[1]) * H[1] + Math.abs(f[2]) * H[2], hu = Math.abs(f[3]) * H[0] + Math.abs(f[4]) * H[1] + Math.abs(f[5]) * H[2], hv = Math.abs(f[6]) * H[0] + Math.abs(f[7]) * H[1] + Math.abs(f[8]) * H[2];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = f[0] * hn + f[3] * hu * a + f[6] * hv * b, py = f[1] * hn + f[4] * hu * a + f[7] * hv * b, pz = f[2] * hn + f[5] * hu * a + f[8] * hv * b;
        const X = e[0] * px + e[4] * py + e[8] * pz + e[12]; c.p.push(X, e[1] * px + e[5] * py + e[9] * pz + e[13] + (this.flat ?? rise(X)), e[2] * px + e[6] * py + e[10] * pz + e[14]);
        c.n.push(e[0] * f[0] + e[4] * f[1] + e[8] * f[2], e[1] * f[0] + e[5] * f[1] + e[9] * f[2], e[2] * f[0] + e[6] * f[1] + e[10] * f[2]);
        c.u.push((x + z + hu * a) * t, (y + hv * b) * t); c.c.push(k[0], k[1], k[2]);
      }
      c.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }
  /** Same as box, and people cannot walk through it. */
  wall(mat, col, x, y, z, w, h, d, ry = 0) { this.box(mat, col, x, y, z, w, h, d, ry); return this.solid(x, z, w, d, ry, y, y + h); }
  solid(x, z, w, d, ry = 0, y0 = 0, y1 = 9) {
    if (this.flat === undefined && w > 2.4) { // on the slope a long wall is stopped piece by piece, so that each follows the ground
      const m = this.m.clone().multiply(trs(x, 0, z, 0, ry, 0)).elements, X = m[0] * w / 2; if (rise(m[12] - X) !== rise(m[12] + X)) { const n = Math.ceil(w / 1.5), q = w / n; for (let i = 0; i < n; i++) { const u = (i + .5) * q - w / 2; this.solid(x + u * Math.cos(ry), z - u * Math.sin(ry), q + .02, d, ry, y0, y1); } return this; }
    }
    const e = this.m.clone().multiply(trs(x, y0, z, 0, ry, 0)).elements, g = this.flat ?? rise(e[12]); this.b.solids.push({ g, x: e[12], z: e[14], c: e[0], s: e[2], hw: w / 2, hd: d / 2, y0: g + e[13] - (this.flat !== undefined && !y0 && y1 > 3 ? 4 : 0), y1: g + e[13] + y1 - y0 }); return this;
  }
  /** A raised floor you can step onto. */
  plat(x, z, w, d, h) { const e = this.m.clone().multiply(trs(x, h, z, 0, 0, 0)).elements; this.b.plats.push({ x: e[12], z: e[14], c: e[0], s: e[2], hw: w / 2, hd: d / 2, y: e[13] + (this.flat ?? rise(e[12])) }); return this; }
  cyl(mat, col, x, y, z, r0, r1, h, seg = 10, rx = 0, rz = 0) { return this.geo(mat, col, new THREE.CylinderGeometry(r1, r0, h, seg, 1), x, y + (rx || rz ? 0 : h / 2), z, rx, 0, rz); }
  ball(mat, col, x, y, z, r, sy = 1) { const g = new THREE.SphereGeometry(r, 12, 8); if (sy !== 1) g.scale(1, sy, 1); return this.geo(mat, col, g, x, y, z); }
  tube(mat, col, pts, r = .02, seg = 5, steps) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return this.geo(mat, col, new THREE.TubeGeometry(c, steps || Math.max(2, (pts.length - 1) * 4), r, seg)); }
  /** Straight rod between two points. */
  rod(mat, col, a, b, r = .02, seg = 6) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.geo(mat, col, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
  /** A painted board, centred on x, standing on y. `fn(c, w, h)` paints it in pixels. */
  sign(x, y, z, w, h, fn, o = {}) {
    const ppm = o.ppm || 150, { page, uv } = this.b.paint(w * ppm, h * ppm, fn), g = new THREE.PlaneGeometry(w, h); g.attributes.uv.setXY(0, uv[0], uv[3]); g.attributes.uv.setXY(1, uv[2], uv[3]); g.attributes.uv.setXY(2, uv[0], uv[1]); g.attributes.uv.setXY(3, uv[2], uv[1]);
    this.geo((o.paint ? 'paint' : o.glow ? 'glow' : 'sign') + page, '#fff', g, x, y + h / 2, z + (o.lift ?? .012), o.rx || 0, o.ry || 0, o.rz || 0, true);
    if (o.depth) { const r = o.rx || 0; this.box('plain', o.edge || '#555', x, y + Math.sin(r) * o.depth / 2, z - Math.cos(r) * o.depth / 2, w, h, o.depth, o.ry || 0, r); }
    if (o.both) this.geo((o.glow ? 'glow' : 'sign') + page, '#fff', g, x, y + h / 2, z - (o.depth || 0) - .012, 0, Math.PI + (o.ry || 0), 0, true);
    return this;
  }
  lamp(x, y, z, col, power, range = 9) { V.set(x, y, z).applyMatrix4(this.m); this.b.lamps.push({ x: V.x, y: V.y + (this.flat ?? rise(V.x)), z: V.z, col, power, range }); return this; }
}

export const KN = '"Baloo Tamma 2","Noto Sans Kannada",sans-serif', EN = 'Poppins,Arial,sans-serif', TALL = '"Bebas Neue",Impact,sans-serif', FAT = 'Anton,Impact,sans-serif', SCRIPT = 'Pacifico,cursive';
/** One line of lettering, shrunk to fit `max` pixels. */
export function T(c, s, x, y, size, font, fill, o = {}) {
  const w = o.weight || 700; c.font = `${w} ${size}px ${font}`; const max = o.max || 1e9, m = c.measureText(s).width; if (m > max) { size *= max / m; c.font = `${w} ${size}px ${font}`; }
  c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.sw || size * .14; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y);
}
export const bg = (c, w, h, a, b) => { if (b) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; } else c.fillStyle = a; c.fillRect(0, 0, w, h); };
