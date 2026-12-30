// People: Microsoft Rocketbox bodies and movements (MIT). See assets/licences.
import { textBytes } from './bytes.js';
import * as THREE from 'three';
import { view } from './lod.js';
const JOINTS = 22, kinds = {}, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
export const CAST = ['student-tee', 'student-check', 'student-hoodie', 'girl-tee', 'girl-shirt', 'girl-cardigan', 'kurti', 'salwar', 'polo', 'sweater', 'office', 'office-woman', 'uncle', 'aunty', 'kurta', 'hijab', 'guard', 'rider', 'girl-rider', 'courier', 'auto-driver'];
export async function loadPeople(loader, onEach) {
  await Promise.all(CAST.map(async n => {
    const d = await textBytes(`assets/people/${n}.txt`), len = new DataView(d).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, len))), at = 4 + len, tex = await loader.loadAsync(`assets/people/${n}.webp`); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4;
    const geos = h.levels.map(l => { const q = new Uint16Array(d, at + l.pos, l.verts * 3), p = new Float32Array(q.length), g = new THREE.BufferGeometry(); for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]); const U = (T, o, c, norm) => new THREE.BufferAttribute(new T(d, at + o, l.verts * c).slice(), c, norm);
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', U(Int8Array, l.normal, 3, true)); g.setAttribute('uv', U(Uint16Array, l.uv, 2, true)); g.setAttribute('skinIndex', U(Uint8Array, l.joint, 4)); g.setAttribute('skinWeight', U(Uint8Array, l.weight, 4, true)); g.setAttribute('kind', U(Uint8Array, l.kind, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(d, at + l.index, l.tris * 3), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.6); return g; });
    geos.push(coarse(geos.at(-1), .034), coarse(geos.at(-1), .06));
    const clips = {}; for (const [c, o] of Object.entries(h.clips)) clips[c] = { n: o.frames, s: o.seconds, v: new Int16Array(d, at + o.at, o.frames * JOINTS * 7) };
    kinds[n] = { h, geos, clips, tex, mats: {}, inv: Array.from({ length: JOINTS }, (_, j) => new THREE.Matrix4().makeTranslation(-h.rest[j * 3], -h.rest[j * 3 + 1], -h.rest[j * 3 + 2])) }; onEach?.();
  }));
}
/** The same body with fewer triangles: every point is stood in for by the first one found in its small cell. */
function coarse(g, cell) {
  const P = g.attributes.position, K = g.attributes.kind, U = g.attributes.uv, own = new Map(), at = new Map(), rep = [], spot = [], I = g.index.array, out = [];
  for (let i = 0; i < P.count; i++) { const k = `${Math.floor(P.getX(i) / cell)},${Math.floor(P.getY(i) / cell)},${Math.floor(P.getZ(i) / cell)}`, w = `${k},${K.getX(i)},${K.getW(i) > 127},${Math.floor(U.getX(i) * 9)},${Math.floor(U.getY(i) * 9)}`; if (!at.has(k)) at.set(k, at.size); spot.push(at.get(k)); if (!own.has(w)) own.set(w, i); rep.push(own.get(w)); }
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; if (spot[a] !== spot[b] && spot[b] !== spot[c] && spot[a] !== spot[c]) out.push(rep[a], rep[b], rep[c]); }
  const h = new THREE.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); h.boundingSphere = g.boundingSphere; return h;
}
function material(k, dye) {
  return k.mats[dye] ??= (() => { const m = new THREE.MeshStandardMaterial({ map: k.tex, roughness: .8, alphaTest: .4, side: THREE.DoubleSide }), D = k.h.dyes[dye % k.h.dyes.length].map(c => new THREE.Color(c).multiplyScalar(1.1));
    // The picture's alpha says how much of the dye to take; on hair it is a cut-out instead.
    m.onBeforeCompile = s => { s.uniforms.uDye = { value: D }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kind;uniform vec3 uDye[3];varying vec3 vDye;varying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nint dy=int(kind.x+.5);vDye=dy==1?uDye[0]:dy==2?uDye[1]:dy==3?uDye[2]:vec3(1.);vK=vec2(kind.w/255.,kind.z/255.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDye;varying vec2 vK;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);diffuseColor.rgb=tx.rgb*(vK.x>.5?vec3(1.):mix(vec3(1.),vDye,tx.a))*mix(.5,1.,vK.y);diffuseColor.a=vK.x>.5?tx.a:1.;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=vK.x>.5?.06:.6;reflectedLight.indirectSpecular*=vK.x>.5?.2:1.;'); }; m.customProgramCacheKey = () => 'dyed'; return m; })();
}
// Parent of each joint, from the pelvis out.
const PARENT = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 7, 8, 9, 10, 11, 12, 16, 17, 18, 19], v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
/** The player: a woman whose walk and run are blended by speed. The run is borrowed from the Motion Lab clip on a skeleton with the same joints. */
export class Walker {
  constructor(scene, name, dye, gltf) {
    this.p = new Person(scene, name, dye, 'idle'); this.mesh = this.p.mesh; this.k = this.p.k; const rest = this.k.h.rest; this.rest = Array.from({ length: JOINTS }, (_, j) => new THREE.Vector3(rest[j * 3], rest[j * 3 + 1], rest[j * 3 + 2])); this.off = this.rest.map((r, j) => j ? r.clone().sub(this.rest[PARENT[j]]) : r.clone());
    this.run = this.bake(gltf, 'jog'); this.idleT = 0; this.phase = 0; this.w = 0; this.r = 0; this.q = Array.from({ length: JOINTS }, () => new THREE.Quaternion()); const w = this.k.clips.walk; this.walk = this.read(w); this.idle = this.read(this.k.clips.idle);
    // Line both cycles up on the moment the left foot is furthest forward.
    const lead = c => { let m = -1e9, at = 0; c.q.forEach((Q, i) => { this.fk(Q, c.y[i]); const z = this.pos[8].z - this.pos[9].z; if (z > m) { m = z; at = i / c.q.length; } }); return at; }; this.walk.lead = lead(this.walk); this.run.lead = lead(this.run);
  }
  read(c) { const q = [], y = []; for (let f = 0; f < c.n; f++) { q.push(Array.from({ length: JOINTS }, (_, j) => { const o = (f * JOINTS + j) * 7; return new THREE.Quaternion(c.v[o], c.v[o + 1], c.v[o + 2], c.v[o + 3]).normalize(); })); y.push(c.v[f * JOINTS * 7 + 5] / 8000 - this.rest[0].y); } return { q, y, s: c.s }; }
  bake(gltf, name) {
    const root = gltf.scene, clip = gltf.animations.find(a => a.name === name), mix = new THREE.AnimationMixer(root); let sk; root.updateMatrixWorld(true); root.traverse(o => { if (o.isSkinnedMesh) sk ??= o.skeleton; });
    const names = ['pelvis', 'spine_01', 'thigh_l', 'thigh_r', 'spine_02', 'calf_l', 'calf_r', 'spine_03', 'foot_l', 'foot_r', 'neck_01', 'clavicle_l', 'clavicle_r', 'ball_l', 'ball_r', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r'], bones = names.map(n => root.getObjectByName(n));
    // Rest pose of the source, taken from its bind matrices.
    const bind = bones.map(o => sk.boneInverses[sk.bones.indexOf(o)].clone().invert()), bp = bind.map(m => new THREE.Vector3().setFromMatrixPosition(m)), bq = bind.map(m => { const q = new THREE.Quaternion(); m.decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; });
    // Turn each limb of ours from its own rest direction to theirs first, so arms hang the same way.
    const child = PARENT.map((_, j) => PARENT.indexOf(j)), align = child.map((c, j) => { const lone = [2, 3, 5, 6, 16, 17, 18, 19].includes(j); return lone && c > 0 ? new THREE.Quaternion().setFromUnitVectors(v0.copy(this.rest[c]).sub(this.rest[j]).normalize(), v1.copy(bp[c]).sub(bp[j]).normalize()).clone() : new THREE.Quaternion(); }); align[20].copy(align[18]); align[21].copy(align[19]);
    const act = mix.clipAction(clip); act.play(); const N = 24, q = [], y = [], k = this.rest[0].y / bp[0].y, wq = new THREE.Quaternion();
    for (let f = 0; f < N; f++) { mix.setTime(clip.duration * f / N); root.updateMatrixWorld(true); q.push(bones.map((o, j) => o.getWorldQuaternion(wq).clone().multiply(bq[j].clone().invert()).multiply(align[j]))); y.push((bones[0].getWorldPosition(v0).y - bp[0].y) * k); } act.stop(); return { q, y, s: clip.duration };
  }
  /** Places every joint from the hips outwards. */
  fk(Q, y) { this.pos ??= this.rest.map(() => new THREE.Vector3()); for (let j = 0; j < JOINTS; j++) { if (!j) this.pos[0].copy(this.rest[0]).setY(this.rest[0].y + y); else this.pos[j].copy(this.off[j]).applyQuaternion(Q[PARENT[j]]).add(this.pos[PARENT[j]]); } }
  sample(c, t) { const f = (((t % 1) + 1) % 1) * c.q.length, i = Math.floor(f) % c.q.length, j = (i + 1) % c.q.length, a = f - Math.floor(f); return [c.q[i], c.q[j], a, c.y[i] + (c.y[j] - c.y[i]) * a]; }
  update(dt, speed) {
    const e = 1 - Math.exp(-dt * 9), run = Math.max(0, Math.min(1, (speed - 1.7) / 2.3)); this.w += (Math.min(1, speed / .9) - this.w) * e; this.r += (run - this.r) * e; this.idleT += dt / this.idle.s;
    this.phase += speed * dt / (1.5 + 1.25 * this.r + Math.max(0, speed - 4) * .32); // metres covered in one full cycle
    const I = this.sample(this.idle, this.idleT), W = this.sample(this.walk, this.phase + this.walk.lead), J = this.sample(this.run, this.phase + this.run.lead), Q = this.q;
    for (let j = 0; j < JOINTS; j++) { Q[j].copy(I[0][j]).slerp(I[1][j], I[2]); q0.copy(W[0][j]).slerp(W[1][j], W[2]); q1.copy(J[0][j]).slerp(J[1][j], J[2]); q0.slerp(q1, this.r); Q[j].slerp(q0, this.w); }
    let y = I[3] + (W[3] + (J[3] - W[3]) * this.r - I[3]) * this.w; if (this.extra) y += this.extra(Q, dt); this.fk(Q, y); this.k.geos[0] && (this.mesh.geometry = this.k.geos[0]); this.p.bones.forEach((B, j) => { B.quaternion.copy(Q[j]); B.position.copy(this.pos[j]); });
  }
}
export class Person {
  constructor(scene, name, dye = 0, move = 'idle') {
    const k = this.k = kinds[name]; this.name = name; this.bones = Array.from({ length: JOINTS }, () => new THREE.Bone()); this.mesh = new THREE.SkinnedMesh(k.geos[0], material(k, dye)); for (const b of this.bones) this.mesh.add(b); this.mesh.bind(new THREE.Skeleton(this.bones, k.inv), new THREE.Matrix4()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7); this.mesh.name = 'person'; scene.add(this.mesh); this.t = Math.random() * 20; this.move = this.prev = move; this.mix = 1; this.pose();
  }
  play(m) { if (m !== this.move && this.k.clips[m]) { this.prev = this.move; this.move = m; this.mix = 0; } }
  pose() { const w = this.mix < 1 ? [[this.prev, 1], [this.move, this.mix]] : [[this.move, 1]]; w.forEach(([m, k], pass) => { const c = this.k.clips[m] || this.k.clips.idle, f = (this.t / c.s % 1) * c.n, i = Math.floor(f) % c.n, j = (i + 1) % c.n, a = f - Math.floor(f), v = c.v; for (let b = 0; b < JOINTS; b++) { const p = (i * JOINTS + b) * 7, q = (j * JOINTS + b) * 7, B = this.bones[b]; q0.set(v[p], v[p + 1], v[p + 2], v[p + 3]); q1.set(v[q], v[q + 1], v[q + 2], v[q + 3]); q0.normalize(); q1.normalize(); q0.slerp(q1, a); const x = (v[p + 4] + (v[q + 4] - v[p + 4]) * a) / 8000, y = (v[p + 5] + (v[q + 5] - v[p + 5]) * a) / 8000, z = (v[p + 6] + (v[q + 6] - v[p + 6]) * a) / 8000; if (pass) { B.quaternion.slerp(q0, k); B.position.lerp(new THREE.Vector3(x, y, z), k); } else { B.quaternion.copy(q0); B.position.set(x, y, z); } } }); }
  update(dt, rate = 1, dist = 0) { this.t += dt * rate; if (this.mix < 1) this.mix = Math.min(1, this.mix + dt * 4); this.mesh.visible = dist < view.folk; if (dist > view.folk) return; this.mesh.castShadow = dist < view.folkShade; const g = this.k.geos[dist < view.face ? 0 : dist < view.face * 1.7 + 3 ? 1 : dist < view.face * 2 + 22 ? 2 : 3]; if (this.mesh.geometry !== g) this.mesh.geometry = g; this.skip = (this.skip || 0) + 1; const P = this.mesh.position; if (dist > 35 && this.skip % 3 || this.skip % 5 && !view.sees(P.x, P.y + .9, P.z, 1.3)) return; this.pose(); }
  at(x, y, z, ry) { this.mesh.position.set(x, y, z); this.mesh.rotation.y = ry; return this; }
  get stride() { return this.k.h.cycle; }
}
