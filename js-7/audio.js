// Street sound (Freesound recordings, CC0) plus birds and footsteps made in code.
export class Sound {
  constructor() { this.on = true; }
  async start() {
    if (this.c) return; const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); c.resume?.(); this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; this.out.connect(c.destination); const get = async n => c.decodeAudioData(await (await fetch(`assets/sounds/${n}.mp3`)).arrayBuffer());
    this.buf = {}; const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    await Promise.all(['street-1', 'street-3', 'engine-auto', 'engine-bike', 'horn-1', 'horn-2', 'horn-4'].map(async k => { try { this.buf[k] = await get(k); } catch { /* that sound is simply missing */ } }));
    this.bed = ['street-1', 'street-3'].map(k => this.loop(k, 0)); this.eng = [this.loop('engine-auto', 0), this.loop('engine-bike', 0)];
  }
  loop(k, g) { if (!this.buf[k]) return null; const s = this.c.createBufferSource(), a = this.c.createGain(), p = this.c.createStereoPanner(); s.buffer = this.buf[k]; s.loop = true; a.gain.value = g; s.connect(a).connect(p).connect(this.out); s.start(0, Math.random() * 3); return { s, a, p }; }
  mute(v) { this.on = !v; if (this.c) this.out.gain.setTargetAtTime(v ? 0 : .8, this.c.currentTime, .1); }
  step(run) { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.playbackRate.value = .7 + Math.random() * .3; f.type = 'bandpass'; f.frequency.value = 420 + Math.random() * 260; f.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(run ? .2 : .11, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .13); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * .5, .16); }
  horn(d) { if (!this.c || d > 45) return; const b = this.buf[['horn-1', 'horn-2', 'horn-4'][Math.random() * 3 | 0]]; if (!b) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; g.gain.value = .35 / (1 + d * .15); s.connect(g).connect(this.out); s.start(); }
  bird() { const c = this.c, t = c.currentTime, p = c.createStereoPanner(); p.pan.value = Math.random() * 1.6 - .8; p.connect(this.out); const n = 2 + Math.random() * 4 | 0, f0 = 2400 + Math.random() * 1800; for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), a = t + i * (.11 + Math.random() * .05); o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f0 * (.75 + Math.random() * .6), a + .08); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.018, a + .015); g.gain.linearRampToValueAtTime(0, a + .09); o.connect(g).connect(p); o.start(a); o.stop(a + .1); } }
  update(dt, me, yaw, cars, night) {
    if (!this.bed) return; const t = this.c.currentTime, w = Math.max(0, Math.min(1, (-me.x - 20) / 50)); this.bed[0]?.a.gain.setTargetAtTime(.1 + w * .22, t, .5); this.bed[1]?.a.gain.setTargetAtTime(.12, t, .5);
    for (const [i, ks] of [[0, ['auto']], [1, ['scooter', 'motorbike']]]) { const L = this.eng[i]; if (!L) continue; let b = null, D = 40; for (const c of cars) if (ks.includes(c.k)) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < D) { D = d; b = c; } } L.a.gain.setTargetAtTime(b ? .42 / (1 + D * D * .03) : 0, t, .12); if (b) { L.s.playbackRate.setTargetAtTime(.8 + b.v * .05, t, .2); const a = Math.atan2(b.x - me.x, b.z - me.z) - yaw; L.p.pan.setTargetAtTime(-Math.sin(a) * .7, t, .1); } }
    this.nb = (this.nb ?? 2) - dt; if (this.nb < 0) { this.nb = 1.5 + Math.random() * 5; if (!night) this.bird(); }
  }
}
