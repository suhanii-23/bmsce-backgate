// What the player wears: a cropped tee, high-waisted cargos, sneakers, and a high ponytail that swings as she moves.
// Cut from the plain tee-and-jeans body (Rocketbox, MIT) when the page loads, so everyone else in the street keeps their own clothes.
import * as THREE from 'three';
import { rng } from './core.js';

const TOP = '#eee6d6', CARGO = '#6d7150', CARGO2 = '#5f6345', SKIN = '#c4966c', GUM = '#a9713c', BELT = '#1f1f1f', HEM = 1.035, WAIST = .955;
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t)), ramp = (y, k) => { if (y <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (y <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k.at(-1)[1]; };
const legX = y => ramp(y, [[.09, .11], [.47, .1], [.86, .08]]), legZ = y => ramp(y, [[.09, -.05], [.47, -.03], [.86, -.012]]);
const BAGGY = [[.05, .008], [.1, .012], [.17, .036], [.34, .044], [.6, .034], [.74, .02], [.86, 0]];

export function dress(her) {
  const src = her.p.k.geos[0], A = n => src.attributes[n], N = A('position').count, V = [], keep = new Int32Array(N).fill(-1), idx = [], S = src.index.array;
  // --- sort the body into parts; the backpack and the old low ponytail go
  const part = i => { const d = A('kind').getX(i), y = A('kind').getY(i), hair = A('kind').getW(i) > 127, z = A('position').getZ(i); if (y === 204 || y === 216 || (hair && z < -.1) || (y === 127 && A('uv').getY(i) > .875 && z < -.12)) return -1; return d === 1 ? 1 : d === 2 ? 2 : y === 140 ? 3 : 0; };
  const add = (p, n, uv, si, sw, kind, pt, tint = [1, 1, 1], rest = p) => { V.push({ p, n, uv, si, sw, kind, pt, tint, rest }); return V.length - 1; };
  for (let t = 0; t < S.length; t += 3) {
    const q = [S[t], S[t + 1], S[t + 2]]; if (q.some(i => part(i) < 0)) continue; const Y = q.map(i => A('position').getY(i)); if (part(q[0]) === 1 && Math.max(...Y) < .912) continue; // the old shirt tail
    for (const i of q) { if (keep[i] < 0) { const a = A('position'), p = [a.getX(i), a.getY(i), a.getZ(i)], n = [A('normal').getX(i), A('normal').getY(i), A('normal').getZ(i)], g = (nm, k) => [0, 1, 2, 3].slice(0, k).map(c => A(nm).getComponent(i, c)); keep[i] = add(p, n, g('uv', 2), g('skinIndex', 4), g('skinWeight', 4), g('kind', 4), part(i), undefined, [...p]); } idx.push(keep[i]); }
  }
  // --- new shapes: loose legs, a neat waist, chunkier shoes
  for (const v of V) {
    const [x, y, z] = v.p;
    if (v.pt === 2) { const s = Math.sign(x) || 1, dx = x - s * legX(y), dz = z - legZ(y), r = Math.hypot(dx, dz) || 1, inner = dx * s < 0 ? (y > .55 ? .3 : .6) : 1; let w = ramp(y, BAGGY); w += y < .5 && y > .1 ? .005 * Math.sin(y * 70 + dx * 25) : 0; v.p = [x + dx / r * w * inner, y, z + dz / r * w]; }
    else if (v.pt === 1 && Math.abs(x) < .2 && y < 1.06) { const w = ramp(y, [[.9, -.012], [.96, -.007], [1.03, -.005], [1.06, 0]]), r = Math.hypot(x, z + .02) || 1; v.p = [x + x / r * w, y, z + (z + .02) / r * w]; }
  }
  const cloth = idx.slice(), body = V.length;
  // --- where a ray from the middle of a limb leaves the cloth, and which vertices hold it there
  const hit = (parts, side, cx, cz, y, th) => {
    const dx = Math.sin(th), dz = Math.cos(th); let best = null, far = 0;
    for (let t = 0; t < cloth.length; t += 3) {
      const q = [cloth[t], cloth[t + 1], cloth[t + 2]], a = V[q[0]]; if (!parts.includes(a.pt) || (side && a.p[0] * side < -.005) || Math.abs(a.p[0]) > .21) continue; const c = [];
      for (let e = 0; e < 3; e++) { const i = q[e], j = q[(e + 1) % 3], u = V[i].p, v = V[j].p; if ((u[1] - y) * (v[1] - y) < 0) { const f = (y - u[1]) / (v[1] - u[1]); c.push([u[0] + (v[0] - u[0]) * f - cx, u[2] + (v[2] - u[2]) * f - cz, i, j, f]); } }
      if (c.length < 2) continue; const [p, r] = c, ex = r[0] - p[0], ez = r[1] - p[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const R = (p[0] * ez - p[1] * ex) / D, f = (p[0] * dz - p[1] * dx) / D; if (R > far && f > -.02 && f < 1.02) { far = R; best = [[p[2], (1 - p[4]) * (1 - f)], [p[3], p[4] * (1 - f)], [r[2], (1 - r[4]) * f], [r[3], r[4] * f]]; }
    }
    if (!best) return null; const W = {}; for (const [i, w] of best) V[i].si.forEach((j, k) => { W[j] = (W[j] || 0) + w * V[i].sw[k]; }); const top = Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, 4), T = top.reduce((s, q) => s + q[1], 0) || 1; while (top.length < 4) top.push([0, 0]);
    return { R: far, si: top.map(q => +q[0]), sw: top.map(q => q[1] / T) };
  };
  const col = c => new THREE.Color(c).toArray();
  /** A piece of cloth lying on the body: rows are [height, distance off the surface]. */
  const patch = (parts, side, centre, from, to, n, rows, c, closed) => {
    const g = [], tint = col(c); for (const [y, off] of rows) { const [cx, cz] = centre(y), row = []; const hs = Array.from({ length: n + 1 }, (_, i) => hit(parts, side, cx, cz, y, from + (to - from) * i / n)); if (!hs.some(Boolean)) continue; for (let i = 0; i <= n; i++) { const th = from + (to - from) * i / n; let h = hs[i]; for (let k = 1; !h; k++) h = hs[i - k] || hs[i + k]; const edge = !closed && (i === 0 || i === n) ? .001 : off; row.push(add([cx + Math.sin(th) * (h.R + edge), y, cz + Math.cos(th) * (h.R + edge)], [Math.sin(th), 0, Math.cos(th)], [0, 0], h.si, h.sw, [0, 0, 255, 0], 4, tint)); } g.push(row); }
    const first = idx.length; for (let j = 0; j < g.length - 1; j++) for (let i = 0; i < n; i++) { const a = g[j][i], b = g[j][i + 1], d = g[j + 1][i], e = g[j + 1][i + 1]; idx.push(a, b, d, b, e, d); }
    // Smooth normals of the new piece.
    const s = new Map(); for (let t = first; t < idx.length; t += 3) { const [a, b, d] = [idx[t], idx[t + 1], idx[t + 2]].map(i => new THREE.Vector3(...V[i].p)), m = b.sub(a).cross(d.sub(a)); for (let k = 0; k < 3; k++) { const i = idx[t + k]; s.set(i, (s.get(i) || new THREE.Vector3()).add(m)); } } for (const [i, m] of s) if (m.lengthSq() > 0) V[i].n = m.normalize().toArray(); if (closed) for (const r of g) { const m = new THREE.Vector3(...V[r[0]].n).add(new THREE.Vector3(...V[r[n]].n)).normalize().toArray(); V[r[0]].n = V[r[n]].n = m; }
  };
  /** Adidas Samba, set over the foot: a gum sole and a low upper lofted from heel to toe. The shader paints the leather by [length, height, across]. */
  const samba = s => {
    const f = V.slice(0, body).filter(v => v.pt === 3 && v.p[0] * s > 0), P = f.map(v => [v.p[0], v.p[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && cr(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, H = [...half(P), ...half([...P].reverse())];
    let heel, toe, D = 0; for (const a of H) for (const b of H) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > D && a[1] < b[1]) { D = d; heel = a; toe = b; } } const ax = (toe[0] - heel[0]) / D, az = (toe[1] - heel[1]) / D, first = idx.length;
    const wide = t => { let lo = 1, hi = -1; for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], ta = ((a[0] - heel[0]) * ax + (a[1] - heel[1]) * az) / D, tb = ((b[0] - heel[0]) * ax + (b[1] - heel[1]) * az) / D; if ((ta - t) * (tb - t) > 0 || ta === tb) continue; const k = (t - ta) / (tb - ta), x = a[0] + (b[0] - a[0]) * k - heel[0], z = a[1] + (b[1] - a[1]) * k - heel[1], w = x * az - z * ax; lo = Math.min(lo, w); hi = Math.max(hi, w); } return [lo, hi]; };
    const hold = (x, y, z) => { let b = f[0], d = 9; for (const v of f) { const q = Math.hypot(v.p[0] - x, (v.p[1] - y) * .6, v.p[2] - z); if (q < d) { d = q; b = v; } } return b; }, put = (t, w, y, off, tint, rest) => { const L = t * D + off * (t - .5) * 2, x = heel[0] + ax * L + az * w, z = heel[1] + az * L - ax * w, h = hold(x, y, z); return add([x, y, z], [0, 1, 0], [0, 0], h.si, h.sw, [0, 0, 255, 0], rest ? 5 : 4, tint, rest); };
    const M = 30, K = 20, ts = Array.from({ length: M + 1 }, (_, i) => .5 - .5 * Math.cos(Math.PI * (.03 + .94 * i / M))), top = t => ramp(t, [[0, .07], [.05, .088], [.28, .09], [.4, .086], [.56, .071], [.72, .056], [.86, .049], [.95, .043], [1, .032]]), rows = [];
    for (const t of ts) { const [lo, hi] = wide(t), c = (lo + hi) / 2, w = (hi - lo) / 2 + .002, row = []; for (let i = 0; i <= K; i++) { const u = i / K * 2 - 1, a = u * Math.PI / 2, y = .02 + (top(t) - .02) * Math.cos(a) ** .62, slim = t < .5 ? 1 - .3 * Math.max(0, (y - .04) / .05) : 1; row.push(put(t, c + w * Math.sign(u) * Math.abs(Math.sin(a)) ** .8 * slim, y, .003, [1, 1, 1], [t, y, u])); } rows.push(row); }
    const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c); for (let j = 0; j < M; j++) for (let i = 0; i < K; i++) quad(rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j + 1][i + 1]); for (const r of [rows[0], rows[M]]) for (let i = 0; i < K / 2; i++) quad(r[i], r[i + 1], r[K - i], r[K - i - 1]);
    // Gum sole, a rounded strip all the way round and closed underneath.
    const ring = [...ts.map(t => [t, 1]), ...[...ts].reverse().map(t => [t, 0])], sole = [[0, .001], [.004, .006], [.018, .0065], [.024, .004], [.025, -.004]].map(([y, o]) => ring.map(([t, k]) => put(t, wide(t)[k] + (k ? o : -o), y, .004 + o, col(y < .003 ? '#7d5128' : GUM)))); for (let j = 0; j < sole.length - 1; j++) for (let i = 0; i < ring.length; i++) { const n = (i + 1) % ring.length; quad(sole[j][i], sole[j][n], sole[j + 1][i], sole[j + 1][n]); }
    // Face every triangle outwards, then smooth.
    const C = new THREE.Vector3((heel[0] + toe[0]) / 2, .03, (heel[1] + toe[1]) / 2), sum = new Map(); for (let t = first; t < idx.length; t += 3) { const [a, b, d] = [idx[t], idx[t + 1], idx[t + 2]].map(i => new THREE.Vector3(...V[i].p)), m = b.clone().sub(a).cross(d.clone().sub(a)), L = Math.max(.12, Math.min(.88, ((a.x - heel[0]) * ax + (a.z - heel[1]) * az) / D)) * D, from = new THREE.Vector3(heel[0] + ax * L, C.y - .004, heel[1] + az * L); if (m.dot(a.add(b).add(d).divideScalar(3).sub(from)) < 0) { m.negate(); [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]]; } for (let k = 0; k < 3; k++) sum.set(idx[t + k], (sum.get(idx[t + k]) || new THREE.Vector3()).add(m)); } for (const [i, m] of sum) if (m.lengthSq() > 0) V[i].n = m.normalize().toArray();
  };
  const TAU = Math.PI * 2, mid = () => [0, -.02];
  patch([1], 0, mid, 0, TAU, 48, [[HEM - .006, -.003], [HEM - .006, .008], [HEM + .008, .0085], [HEM + .02, .006], [HEM + .022, .0075], [HEM + .045, .004], [HEM + .07, -.001]], '#ddd5c6', true); // hem of the crop top, standing off the waist
  patch([1, 2], 0, mid, 0, TAU, 48, [[WAIST - .064, .001], [WAIST - .06, .009], [WAIST - .046, .01], [WAIST - .036, .01], [WAIST - .024, .01], [WAIST - .012, .009], [WAIST - .002, .008], [WAIST, -.002]], CARGO2, true); // waistband
  patch([1, 2], 0, mid, 0, TAU, 48, [[WAIST - .046, .009], [WAIST - .046, .0145], [WAIST - .036, .015], [WAIST - .024, .015], [WAIST - .012, .014], [WAIST - .012, .008]], BELT, true); patch([1, 2], 0, mid, -.16, .16, 6, [[WAIST - .05, .008], [WAIST - .049, .019], [WAIST - .036, .02], [WAIST - .024, .02], [WAIST - .009, .018], [WAIST - .008, .008]], '#b9b7ae');
  for (const s of [-1, 1]) {
    const leg = y => [s * legX(y), legZ(y)], out = s * Math.PI / 2;
    const span = (a, b) => s > 0 ? [out - a, out + b] : [out - b, out + a];
    patch([2], s, leg, ...span(.72, .95), 12, [[.5, .001], [.502, .02], [.56, .027], [.66, .023], [.675, .001]], CARGO2); // the big side pocket
    patch([2], s, leg, ...span(.8, 1.03), 12, [[.632, .02], [.634, .032], [.68, .03], [.7, .004]], CARGO); // and its flap
    patch([2], s, leg, ...span(.02, .3), 4, [[.642, .03], [.643, .037], [.658, .036], [.659, .03]], '#2a2a26'); // press stud
    patch([2], s, leg, ...span(.55, .75), 10, [[.255, .001], [.257, .014], [.34, .015], [.352, .001]], CARGO2); // small pocket on the calf
    patch([2], s, leg, 0, TAU, 22, [[.066, -.004], [.068, .008], [.092, .012], [.116, .009], [.12, -.002]], CARGO2, true); // elastic cuff
    samba(s);
  }
  // --- put it together
  for (let t = idx.length - 3; t >= 0; t -= 3) if (V[idx[t]].pt === 3) idx.splice(t, 3); // the old flats
  const g = new THREE.BufferGeometry(), F = (n, k, f) => g.setAttribute(n, new THREE.Float32BufferAttribute(V.flatMap(f), k)); F('position', 3, v => v.p); F('normal', 3, v => v.n); F('uv', 2, v => v.uv); F('skinWeight', 4, v => v.sw); F('kind', 4, v => v.kind); F('tint', 3, v => v.tint); F('rest', 4, v => [...v.rest, v.pt]); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(V.flatMap(v => v.si), 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.6);
  const m = new THREE.MeshStandardMaterial({ map: her.p.k.tex, roughness: .8, alphaTest: .4, side: THREE.DoubleSide }), C = c => ({ value: new THREE.Color(c) });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { cTop: C(TOP), cCargo: C(CARGO), cSkin: C(SKIN) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kind,rest;attribute vec3 tint;varying vec4 vRest;varying vec3 vTint;varying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=rest;vTint=tint;vK=vec2(kind.w/255.,kind.z/255.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRest;varying vec3 vTint;varying vec2 vK;uniform vec3 cTop,cCargo,cSkin;').replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);float pt=floor(vRest.w+.5),lum=dot(tx.rgb,vec3(.33));vec3 c=tx.rgb;
      if(pt==1.){ bool arm=abs(vRest.x)>.2; if(arm||vRest.y>${HEM.toFixed(3)}) c=mix(tx.rgb,cTop*mix(.62,1.12,lum),tx.a); else if(vRest.y>${(WAIST - .004).toFixed(3)}){ float n=length((vRest.xy-vec2(0.,.987))*vec2(1.5,1.)); c=cSkin*mix(.93,1.02,lum); if(vRest.z>0.) c*=mix(.62,1.,smoothstep(.002,.0065,n)); } else c=cCargo*.9; }
      else if(pt==2.) c=cCargo*mix(.5,1.25,lum); else if(pt==4.) c=vTint; else if(pt==5.){ float t=vRest.x,h=vRest.y,u=abs(vRest.z); c=vec3(.84,.83,.79);
        float q=t-2.3*(h-.03)+.004*abs(fract(h*260.)-.5); if(u>.36&&u<.97) for(int i=0;i<3;i++) if(abs(q-(.355+float(i)*.088))<.021) c=vec3(.012);
        float edge=.80-.05*smoothstep(.55,1.,u); if(t>edge||(t>.70&&u<.17)) c=vec3(.42,.40,.36)*(.94+.06*sin(t*900.)*sin(vRest.z*160.)); if(abs(t-edge)<.004&&u>.17) c*=.6;
        if(t<.075&&h>.045) c=vec3(.012); if(t<.4&&u<.3) c=vec3(.03);
        if(t>.42&&t<.70&&u<.34){ c=u<.21?vec3(.72,.71,.67):vec3(.8,.79,.75); float l=fract((t-.42)/.047); if(l<.5&&u<.29) c=vec3(.93,.92,.89)*(.72+.28*sin(l*6.283)); else if(u<.21) c*=.72; if(abs(u-.34)<.02) c*=.7; } }
      diffuseColor.rgb=c*mix(.5,1.,vK.y);diffuseColor.a=vK.x>.5?tx.a:1.;`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=vK.x>.5?.06:.6;reflectedLight.indirectSpecular*=vK.x>.5?.2:1.;');
  }; m.customProgramCacheKey = () => 'player';
  her.k = her.p.k = { ...her.k, geos: [g, g] }; her.mesh.geometry = g; her.mesh.material = m; hair(her);
}

/** High ponytail, two loose strands at the temples and gold hoops, all riding on the head joint. */
function hair(her) {
  const head = her.p.bones[15], o = her.rest[15], R = rng(17), pos = [], nor = [], cs = [], ix = [], c0 = new THREE.Color(), dark = new THREE.Color('#17100e'), brown = new THREE.Color('#4b2f20'), gold = new THREE.Color('#8a5c38');
  const lock = (pts, r, hue, flat = 1) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = 16, k = 6, fr = c.computeFrenetFrames(n), b = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), w = r * (.55 + 1.1 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) * (1 - t ** 3 * .92); for (let j = 0; j < k; j++) { const a = j / k * Math.PI * 2, v = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a) * flat); pos.push(p.x + v.x * w, p.y + v.y * w, p.z + v.z * w); nor.push(v.x, v.y, v.z); c0.copy(dark).lerp(hue, Math.max(0, t - .12) * .95).multiplyScalar(.8 + (j % 3) * .16); cs.push(c0.r, c0.g, c0.b); if (i < n) { const q = b + i * k + j, z = b + i * k + (j + 1) % k; ix.push(q, z, q + k, z, z + k, q + k); } } } };
  const make = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.splice(0), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor.splice(0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs.splice(0), 3)); g.setIndex(ix.splice(0)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const tail = new THREE.Group(); tail.position.set(0, 1.588 - o.y, -.128 - o.z); head.add(tail);
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, s = Math.sqrt((i * .618) % 1), x = Math.cos(a * 5) * s, z = Math.sin(a * 5) * s, L = .33 + R() * .07 - s * .04, w = (R() - .5) * .022; lock([[x * .012, z * .01, 0], [x * .022, .022 + z * .014, -.038], [x * .036, -.012 + z * .012, -.078 - z * .012], [x * .046 + w, -.12, -.092 - z * .024], [x * .044 - w, -L * .66, -.08 - z * .024], [x * .03 + w * 1.6, -L, -.066 - z * .016]], .0085, R() < .3 ? gold : brown); }
  tail.add(make());
  const tie = new THREE.Mesh(new THREE.TorusGeometry(.019, .011, 10, 26), new THREE.MeshStandardMaterial({ color: '#8f3f38', roughness: .75 })); { const p = tie.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + .12 * Math.sin(a * 11); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } tie.geometry.computeVertexNormals(); } tie.position.set(0, .008, -.014); tie.rotation.x = -.45; tie.castShadow = true; tail.add(tie);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock([[s * (.04 + i * .004), 1.592 - o.y, .018 - i * .008 - o.z], [s * (.055 + i * .004), 1.576 - o.y, .036 - i * .008 - o.z], [s * (.069 + i * .003), 1.545 - o.y, .044 - i * .008 - o.z], [s * (.075 + i * .003), 1.5 - o.y, .044 - i * .006 - o.z], [s * (.07 + i * .004), 1.455 - o.y + i * .012, .046 - i * .004 - o.z]], .0032, brown, .7);
  head.add(make());
  const G = new THREE.MeshStandardMaterial({ color: '#d9a93f', metalness: .9, roughness: .25 }); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.017, .0018, 6, 26), G); h.position.set(s * .078, 1.468 - o.y, -.012 - o.z); h.rotation.y = Math.PI / 2 - s * .25; h.castShadow = true; head.add(h); }
  // The tail lags behind each step and lifts when she runs.
  const up = her.update.bind(her); let x = 0, vx = 0, z = 0, vz = 0, face = her.mesh.rotation.y; her.update = (dt, v) => {
    up(dt, v); const a = her.phase * Math.PI * 2, f = her.mesh.rotation.y, turn = dt ? Math.atan2(Math.sin(f - face), Math.cos(f - face)) / dt : 0; face = f; const tx = Math.max(-.25, Math.min(.7, -(her.lift || 0) * .16)) + .22 * her.r + .05 * her.w + Math.sin(a * 2) * (.05 * her.w + .1 * her.r), tz = Math.sin(a) * (.1 * her.w + .1 * her.r) + Math.max(-.35, Math.min(.35, turn * .09)), h = Math.min(dt, .033);
    vx += ((tx - x) * 90 - vx * 9) * h; x += vx * h; vz += ((tz - z) * 90 - vz * 9) * h; z += vz * h; tail.rotation.set(x, 0, z);
  };
}
