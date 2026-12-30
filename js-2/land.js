// The lie of the land. Flat everywhere except 2nd Cross, which climbs from the jeep at the junction to Chats Point.
const FROM = 107, TO = 147, RISE = 5, B = .18, K = RISE / ((TO - FROM) * (1 - B));
/** Height of the ground at x, in metres above the back gate. */
export const rise = x => { if (x <= FROM) return 0; if (x >= TO) return RISE; const L = TO - FROM, e = L * B, t = x - FROM; return t < e ? K * t * t / (2 * e) : t > L - e ? RISE - K * (L - t) ** 2 / (2 * e) : K * (t - e / 2); };
/** How steep it is there, going east. */
export const slope = x => { if (x <= FROM || x >= TO) return 0; const L = TO - FROM, e = L * B, t = x - FROM; return K * Math.min(1, t / e, (L - t) / e); };
/** Cuts an outline into strips one metre wide where the ground bends, so that its surface can follow. */
export function strips(p) {
  let a = 1e9, z = -1e9; for (const q of p) { a = Math.min(a, q[0]); z = Math.max(z, q[0]); } if (z <= FROM || a >= TO) return [p];
  const half = (q, x, s) => { const o = []; for (let i = 0; i < q.length; i++) { const u = q[i], v = q[(i + 1) % q.length], iu = (u[0] - x) * s >= 0, iv = (v[0] - x) * s >= 0; if (iu) o.push(u); if (iu !== iv) { const t = (x - u[0]) / (v[0] - u[0]); o.push([x, u[1] + (v[1] - u[1]) * t]); } } return o; };
  const out = [], cuts = [-1e4]; for (let x = FROM; x <= TO; x++) cuts.push(x); cuts.push(1e4); for (let i = 0; i < cuts.length - 1; i++) { const q = half(half(p, cuts[i], 1), cuts[i + 1], -1); if (q.length > 2) out.push(q); } return out;
}
