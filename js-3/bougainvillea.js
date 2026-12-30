// Pink bougainvillea beside the back gate: the painted sprays, petals drifting down now and then, and the ones already on the ground.
import * as THREE from 'three';
import { rng } from './core.js';
import { tiles } from './lod.js';

/** The trees: x, z, size, turn. They stand just inside the railing and lean out over it. */
export const BLOOMS = [[-6.1, -1.5, 1, 3.3], [-10.6, -1.8, .85, 1.2], [7.6, -1.9, .95, 4.1]];
/** Big street trees across the road with bougainvillea climbing through the crown: x, z, how much of the crown is pink. */
export const CLIMBS = [[-20.8, 13.8, .62], [2.5, 13.2, .55], [-29, 13.6, .34]];
// Where petals come from: x, z, how far out they start, lowest and highest start, amount.
const FROM = [...BLOOMS.map(([x, z, s]) => [x, z + 1, 2.3 * s, 2.5 * s, 3.9 * s, 1]), [-20.8, 10.2, 4.4, 4.6, 6.2, 1], [2.5, 10, 4, 4.6, 6.2, .8]];
const road = z => z > .95 && z < 8.85; // whether a petal lands on the road or the pavement
const PINK = ['#e0348f', '#d4237f', '#e54a9c', '#ea62aa', '#c21a70'];

function bract(c, r, s, col) { // one papery petal, pointing up from 0,0
  const g = c.createLinearGradient(0, 0, 0, -s); g.addColorStop(0, '#f19cc8'); g.addColorStop(.3, col); g.addColorStop(1, col); c.fillStyle = g; const w = s * (.42 + r() * .1);
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w, -s * .15, -w * 1.1, -s * .72, 0, -s); c.bezierCurveTo(w * 1.1, -s * .72, w, -s * .15, 0, 0); c.fill();
  c.strokeStyle = 'rgba(120,10,70,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * .9); for (const k of [.3, .5, .7]) for (const e of [-1, 1]) { c.moveTo(0, -s * k); c.lineTo(e * w * .55, -s * (k + .16)); } c.stroke();
}
/** Four sprays on one sheet: three of flowers, one mostly leaves. */
export function bloomSheet() {
  const S = 1024, H = S / 2, cv = document.createElement('canvas'), r = rng(515); cv.width = cv.height = S; const c = cv.getContext('2d');
  for (let q = 0; q < 4; q++) {
    c.save(); c.translate((q % 2) * H + H / 2, (q >> 1) * H + H - 6); const leafy = q === 3, at = [];
    c.strokeStyle = '#5b4a34'; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 1.75 + (r() - .5) * .2, L = H * (.55 + r() * .33) * (1 - Math.abs(a) * .22); let x = 0, y = 0; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); for (let k = 1; k <= 5; k++) { const b = a * (.55 + k * .12); x += Math.sin(b) * L / 5; y -= Math.cos(b) * L / 5; c.lineTo(x, y); for (let n = 0; n < 2 + k; n++) at.push([x + (r() - .5) * 62, y + (r() - .5) * 58, k]); } c.stroke(); }
    const safe = ([x, y]) => Math.abs(x) < H / 2 - 34 && y > -H + 44 && y < -20; for (const p of at.filter(safe)) if (r() < (leafy ? .9 : .28)) { c.save(); c.translate(p[0], p[1]); c.rotate(r() * 6.3); const s = 26 + r() * 16; c.fillStyle = ['#4f7a2e', '#3d6526', '#6a9340'][Math.floor(r() * 3)]; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-s * .5, -s * .5, 0, -s); c.quadraticCurveTo(s * .5, -s * .5, 0, 0); c.fill(); c.restore(); }
    for (const p of at.filter(safe)) if (r() < (leafy ? .14 : .86)) { const col = PINK[Math.floor(r() * 5)], s = 21 + r() * 11, t = r() * 6.3; for (let k = 0; k < 3; k++) { c.save(); c.translate(p[0], p[1]); c.rotate(t + k * 2.094 + (r() - .5) * .3); bract(c, r, s, col); c.restore(); } c.fillStyle = '#fbf3dc'; for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(p[0] + (r() - .5) * 9, p[1] + (r() - .5) * 9, 2.6, 0, 7); c.fill(); } }
    c.restore();
  }
  // Colour carries on under the clear parts, so that edges do not turn dark from a distance.
  const im = c.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 12) { const g = i / 4 % S >= H && i / 4 / S >= H; d[i] = g ? 78 : 214; d[i + 1] = g ? 116 : 52; d[i + 2] = g ? 48 : 140; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), S, S); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; const row = new Uint8Array(S * 4), D = t.image.data; for (let y = 0; y < H; y++) { const a = y * S * 4, b = (S - 1 - y) * S * 4; row.set(D.subarray(a, a + S * 4)); D.copyWithin(a, b, b + S * 4); D.set(row, b); } t.needsUpdate = true; return t;
}

/** A few petals in the air at any time, each on its own slow round: let go, drift down, lie a while, fade. */
export function petals(scene, wind) {
  const r = rng(909), n = FROM.length * 13, g = new THREE.PlaneGeometry(.05, .062, 2, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, (P.getX(i) ** 2 + P.getY(i) ** 2) * 9); for (const i of [0, 2]) P.setX(i, P.getX(i) * .35); for (const i of [6, 8]) P.setX(i, P.getX(i) * .55); g.computeVertexNormals(); // a cupped petal
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }), I = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), c = new THREE.Color(), fall = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const [x, z, R, lo, hi] = FROM[i % FROM.length], a = r() * 6.3, d = Math.sqrt(r()) * R, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = lo + r() * (hi - lo), v = .42 + r() * .24; I.setMatrixAt(i, M.makeTranslation(X, y, Z)); I.setColorAt(i, r() < .12 ? c.set('#7d9148') : c.set(PINK[Math.floor(r() * 5)])); fall.set([r(), y / v + 5 + r() * 10, v, y - (road(Z) ? .03 : .225)], i * 4); } // start in the round, its length in seconds, speed, height to fall
  g.setAttribute('fall', new THREE.InstancedBufferAttribute(fall, 4)); m.onBeforeCompile = s => { s.uniforms.uWind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute vec4 fall;uniform float uWind;vec3 pw;mat3 pr;mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    void drift(){float q=fract(uWind/fall.y+fall.x)*fall.y,land=fall.w/fall.z,t=min(q,land),k=fall.x*40.,ease=smoothstep(0.,.8,q),air=1.-smoothstep(land-.5,land,q);
      pw=vec3(sin(t*1.5+k)*.2*ease+t*.035,-t*fall.z+sin(t*3.+k)*.03*air*ease,cos(t*1.2+k)*.17*ease+t*.03);pr=ry(k+t*1.1)*rx(mix(-1.5708,sin(t*2.1+k)*1.1-.7+t*.5,air));
      pr*=smoothstep(0.,.35,q)*(1.-smoothstep(fall.y-.8,fall.y,q));}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ndrift();objectNormal=pr*objectNormal+vec3(0.,1e-5,0.);').replace('#include <begin_vertex>', 'vec3 transformed=pr*position+pw;'); }; m.customProgramCacheKey = () => 'petal';
  I.boundingSphere = new THREE.Sphere(new THREE.Vector3(-1, 1.5, 5), 20); I.receiveShadow = true; I.name = 'petals'; scene.add(I);
  // Those that fell earlier: scattered under each tree, thinning outwards.
  const L = [], q = new THREE.Quaternion(), e = new THREE.Euler(), V = new THREE.Vector3(), k = new THREE.Vector3(); for (const [x, z, R, , , k0] of FROM) for (let i = 0; i < 90 * k0; i++) { const a = r() * 6.3, d = r() ** .8 * R * 1.4, X = x + Math.cos(a) * d, Z = z + .3 + Math.sin(a) * d * .8, w = .7 + r() * .5; if (Math.min(Math.abs(Z - 1.08), Math.abs(Z - 8.92)) < .22) continue; q.setFromEuler(e.set(-Math.PI / 2 + (r() - .5) * .5, 0, r() * 7)); L.push({ m: new THREE.Matrix4().compose(V.set(X, road(Z) ? .016 : .222, Z), q, k.set(w, w, w)), c: PINK[Math.floor(r() * 5)] }); }
  const flat = g.clone(); flat.deleteAttribute('fall'); tiles(scene, flat, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), L, { reach: 40 });
}
