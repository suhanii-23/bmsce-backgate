// Jumping and waving, laid over the walk and run.
import * as THREE from 'three';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), t = new THREE.Quaternion(), d = new THREE.Vector3();
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, WAVE = 2.6;
export class Moves {
  constructor(her) { this.her = her; this.air = 0; this.vy = 0; this.up = false; this.w = 0; this.land = 0; this.wave = 0; this.t = 0; this.tw = -1.5; her.extra = (Q, dt) => this.pose(Q, dt); // where each arm bone points at rest
    const r = her.rest, dir = (a, b) => r[b].clone().sub(r[a]).normalize(); this.bone = { 16: dir(16, 18), 18: dir(18, 20), 20: dir(18, 20), 17: dir(17, 19), 19: dir(19, 21), 21: dir(19, 21) }; }
  jump(fast) { if (this.up || this.land > .12) return false; this.up = true; this.vy = fast ? 4.1 : 3.7; return true; }
  hello() { if (this.wave <= 0) this.wave = WAVE; }
  /** Moves her through the air. True at the moment she lands. */
  step(dt) { this.wave = Math.max(0, this.wave - dt); this.land = Math.max(0, this.land - dt); if (!this.up) return false; this.vy -= 11.5 * dt; this.air += this.vy * dt; if (this.air > 0) return false; this.air = this.vy = 0; this.up = false; this.land = .26; return true; }
  aim(Q, j, x, y, z, k, twist = 0) { t.setFromUnitVectors(this.bone[j], d.set(x, y, z).normalize()); if (twist) t.premultiply(q.setFromAxisAngle(d, twist)); Q[j].slerp(t, k); }
  pose(Q, dt) {
    const her = this.her; this.t += dt; her.lift = this.vy; let low = 0; this.w += ((this.up ? 1 : 0) - this.w) * (1 - Math.exp(-dt * (this.up ? 16 : 12))); const w = this.w;
    if (w > .01) { // knees come up; at a run the legs stay split in a stride
      const r = Math.min(1, her.w), fall = Math.max(0, Math.min(1, -this.vy / 3.5)), bend = (j, a) => Q[j].slerp(t.setFromAxisAngle(X, a), w); const tuck = 1 - fall * .55;
      bend(2, -(.75 + r * .3) * tuck - .1); bend(5, .75 * tuck); bend(8, .55 * tuck); bend(13, .6 * tuck); bend(3, (r ? -.62 + 1.0 * r : -.62) * tuck - .05); bend(6, (.95 + r * .35) * tuck); bend(9, (.7 + r * .4) * tuck); bend(14, .7 * tuck);
      const h = .1 + fall * .25; this.aim(Q, 16, .8, -.45 + h, .15 + r * .3, w); this.aim(Q, 18, .5, -.1 + h, .75, w); this.aim(Q, 20, .5, -.1 + h, .75, w); this.aim(Q, 17, -.8, -.45 + h, .15 - r * .3, w); this.aim(Q, 19, -.5, -.1 + h, .75, w); this.aim(Q, 21, -.5, -.1 + h, .75, w);
    }
    if (this.land > 0) { const k = Math.sin((1 - this.land / .26) * Math.PI) * (1 - her.w * .6), a = .5 * k; for (const j of [2, 3]) Q[j].premultiply(q.setFromAxisAngle(X, -a)); for (const j of [5, 6]) Q[j].premultiply(q.setFromAxisAngle(X, a)); for (const j of [1, 4, 7]) Q[j].premultiply(q.setFromAxisAngle(X, a * .3)); low = -.86 * (1 - Math.cos(a)); }
    if (this.wave > 0) { // left arm, since the phone is in the right hand
      const k = smooth((WAVE - this.wave) / .35) * smooth(this.wave / .4), s = Math.sin(this.t * 10.5), a = .2 + s * .34; this.aim(Q, 16, .86, .12, .32, k, -.5); this.aim(Q, 18, a, 1, .16, k, this.tw * .7); this.aim(Q, 20, a + s * .16, 1, .1, k, this.tw); for (const [j, f] of [[10, .4], [15, 1]]) Q[j].slerp(t.identity(), k * .85).premultiply(q.setFromAxisAngle(Z, -.12 * k * f)); }
    return low;
  }
}
