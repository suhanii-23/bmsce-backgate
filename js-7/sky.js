// Sun, sky and light for four times of day. Sky photographs: Poly Haven (CC0).
import * as THREE from 'three';
import { night } from './core.js';
const V = THREE.Vector3;
export const TIMES = {
  morning: { label: 'Morning', pic: 'evening', sunU: .6383, az: 132, el: 40, sun: '#ffdca6', power: 7.4, sky: 1.0, env: 1.05, fill: .4, wash: .4, tint: '#f8f4f4', fog: '#dde4e8', far: 270, exp: .95, night: 0 },
  day: { label: 'Afternoon', pic: 'day', sunU: .5951, az: 243, el: 44, sun: '#ffe9c8', power: 6.6, sky: 1.0, env: .95, fill: .4, wash: .62, tint: '#fff6ea', fog: '#eceeec', far: 330, exp: 1.02, night: 0 },
  evening: { label: 'Evening', pic: 'evening', sunU: .6383, az: 256, el: 21, sun: '#ffa552', power: 7.2, sky: 1.0, env: 1.05, fill: .3, wash: .2, tint: '#ffe2c0', fog: '#d9b795', far: 300, exp: .86, night: .3 },
  night: { label: 'Night', pic: 'evening', sunU: .6383, az: 120, el: 50, sun: '#8ea6d8', power: .75, sky: .05, env: .3, fill: .04, wash: 0, tint: '#7f9ae0', fog: '#141a28', far: 260, exp: 1.0, night: 1 },
};
export class Sky {
  constructor(scene, renderer, loader) {
    this.scene = scene; this.r = renderer; this.pm = new THREE.PMREMGenerator(renderer); this.pics = {}; for (const n of ['day', 'evening']) { const t = loader.load(`assets/sky/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.pics[n] = t; }
    this.u = { map: { value: null }, turn: { value: 0 }, gain: { value: 1 }, tint: { value: new THREE.Color() }, ground: { value: new THREE.Color('#8a7d6a') }, haze: { value: new THREE.Color() }, stars: { value: 0 }, wash: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `uniform sampler2D map;uniform float turn,gain,stars,wash;uniform vec3 tint,ground,haze;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
      void main(){vec3 n=normalize(d);float u=atan(n.z,n.x)/6.2831853+turn,v=acos(clamp(n.y,-1.,1.))/3.14159265;vec3 c=textureGrad(map,vec2(u,1.-min(v/.50781,.995)),vec2(0.),vec2(0.)).rgb*6.*gain*tint;c=mix(c,haze*mix(1.25,.95,smoothstep(0.,.9,n.y)),wash);c=mix(c,haze,smoothstep(.13,-.01,n.y)*.75);
      if(stars>0.&&n.y>0.){vec3 q=floor(n*170.);c+=stars*step(.9985,h(q))*h(q+3.)*vec3(.9,.95,1.)*smoothstep(0.,.35,n.y);}
      c=mix(c,ground*gain*1.1,smoothstep(0.,-.06,n.y));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat); this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome);
    this.fill = new THREE.HemisphereLight('#e6ecf0', '#8f8474', 0); scene.add(this.fill); this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(4096, 4096); Object.assign(s.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); s.bias = -.0004; s.normalBias = .035; s.radius = 2.4; scene.add(this.sun, this.sun.target); scene.fog = new THREE.Fog('#fff', 30, 400);
    this.lamps = Array.from({ length: 7 }, () => { const l = new THREE.PointLight('#fff', 0, 14, 1.7); scene.add(l); return l; });
  }
  set(name) {
    const T = this.T = TIMES[name]; this.name = name; const az = T.az * Math.PI / 180, el = T.el * Math.PI / 180; this.dir = new V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); // compass bearing: north is -z
    this.u.map.value = this.pics[T.pic]; this.u.turn.value = T.sunU - Math.atan2(this.dir.z, this.dir.x) / (Math.PI * 2); this.u.gain.value = T.sky; this.u.tint.value.set(T.tint); this.u.haze.value.set(T.fog); if (name === 'night') this.u.haze.value.set('#1c2233'); this.u.stars.value = name === 'night' ? .8 : 0;
    this.fill.intensity = T.fill; this.u.wash.value = T.wash; this.sun.color.set(T.sun); this.sun.intensity = T.power; night.value = T.night; this.scene.fog.color.set(T.fog); this.scene.fog.near = T.far * .12; this.scene.fog.far = T.far * 1.6; this.r.toneMappingExposure = T.exp;
    const s = new THREE.Scene(), d = this.dome.clone(); s.add(d); const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.env?.dispose(); this.env = this.pm.fromScene(s, 0, .1, 1000); this.r.toneMapping = tm; this.scene.environment = this.env.texture; this.scene.environmentIntensity = T.env;
  }
  /** Shadow picture: size in pixels, and how far it reaches either way. */
  shade(n, half) { const s = this.sun.shadow; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } Object.assign(s.camera, { left: -half, right: half, top: half, bottom: -half }); s.camera.updateProjectionMatrix(); }
  follow(p, lamps) {
    this.dome.position.copy(p); const sh = this.sun.shadow, step = sh.camera.right * 2 / sh.mapSize.x * 8, x = Math.round(p.x / step) * step, z = Math.round(p.z / step) * step; this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).addScaledVector(this.dir, 120);
    const k = this.T.night; if (k) { const near = lamps.map(l => [Math.hypot(l.x - p.x, l.z - p.z) - l.range, l]).sort((a, b) => a[0] - b[0]); this.lamps.forEach((L, i) => { const e = near[i]?.[1]; if (!e) return; L.position.set(e.x, e.y, e.z); L.color.set(e.col); L.distance = e.range; const edge = near[this.lamps.length]?.[0] ?? 99, f = Math.min(1, Math.max(0, (edge - near[i][0]) / 4)); L.intensity = e.power * k * 2.1 * f; }); } else this.lamps.forEach(L => L.intensity = 0);
  }
}
