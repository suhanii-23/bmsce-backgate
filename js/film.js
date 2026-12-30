// Photographic finish: contact shadows where things meet, then film-like colour, soft corners and a little grain.
import * as THREE from 'three';
const quad = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const VIEW = 'uniform sampler2D tDepth;uniform mat4 iP;vec3 P(vec2 uv){vec4 v=iP*vec4(uv*2.-1.,texture2D(tDepth,uv).r*2.-1.,1.);return v.xyz/v.w;}';
export class Film {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.s = scene; this.c = camera; this.on = true; const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth }); this.half = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const D = { value: depth }, iP = { value: camera.projectionMatrixInverse };
    this.ao = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tDepth: D, iP, px: { value: new THREE.Vector2() }, zoom: { value: new THREE.Vector2() } }, vertexShader: quad, fragmentShader: `varying vec2 vUv;uniform vec2 px,zoom;${VIEW}
      vec3 C(vec2 uv){return P((floor(uv/px+.25)+.5)*px);} // always from the middle of a pixel, or rows of the road disagree and show as stripes
      void main(){vec3 p=C(vUv);float z=-p.z;if(z>70.){gl_FragColor=vec4(1.);return;}
      vec3 r=C(vUv+vec2(px.x,0.))-p,l=p-C(vUv-vec2(px.x,0.)),u=C(vUv+vec2(0.,px.y))-p,d=p-C(vUv-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
      vec2 g=mod(floor(gl_FragCoord.xy),4.);float a=6.2832*fract((g.x*4.+g.y)*.618034+.13),o=0.;const float R=.85;vec2 k=min(R*zoom*.5/z,vec2(.16));
      for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,A=a+float(i)*2.39996;vec3 v=C(vUv+vec2(cos(A),sin(A))*k*t)-p;float q=dot(v,v);o+=max(0.,dot(v,n)-.03-.007*z)/(q+.04)*max(0.,1.-q/(R*R));}
      gl_FragColor=vec4(vec3(mix(clamp(1.-o*.1,0.,1.),1.,smoothstep(35.,70.,z))),1.);}` });
    this.out = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: D, iP, tCol: { value: this.full.texture }, tAO: { value: this.half.texture }, px: { value: new THREE.Vector2() }, t: { value: 0 } }, vertexShader: quad, fragmentShader: `varying vec2 vUv;uniform sampler2D tCol,tAO;uniform vec2 px;uniform float t;${VIEW}
      void main(){vec3 c=texture2D(tCol,vUv).rgb;float z=-P(vUv).z,s=0.,w=0.;
      for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=vUv+(vec2(x,y)+.5)*px*2.;float k=exp(-abs(-P(q).z-z)*6./(1.+z*.1));s+=texture2D(tAO,q).r*k;w+=k;}
      float a=w>.001?s/w:1.;a=mix(a,1.,.45*smoothstep(1.,4.,dot(c,vec3(.33))));c*=mix(vec3(.05,.045,.04),vec3(1.),a);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 g=gl_FragColor.rgb;float l=dot(g,vec3(.299,.587,.114));g=mix(vec3(l),g,1.06);g=mix(g,g*g*(3.-2.*g),.55);vec2 e=vUv-.5;g*=1.-.34*dot(e,e);
      vec3 h=fract(vec3(gl_FragCoord.xyx)*.1031+t*.0137);h+=dot(h,h.yzx+33.33);g+=(fract((h.x+h.y)*h.z)-.5)*.024*(1.-l*.6);gl_FragColor.rgb=g;}` });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.q.frustumCulled = false; this.sc.add(this.q);
  }
  size() { const v = this.r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, v.x), h = Math.max(2, v.y); this.full.setSize(w, h); this.half.setSize(w >> 1, h >> 1); this.ao.uniforms.px.value.set(1 / w, 1 / h); this.out.uniforms.px.value.set(1 / w, 1 / h); }
  render() {
    const { r } = this; if (!this.on) return r.render(this.s, this.c);
    r.setRenderTarget(this.full); r.render(this.s, this.c); const e = this.c.projectionMatrix.elements; this.ao.uniforms.zoom.value.set(e[0], e[5]);
    this.q.material = this.ao; r.setRenderTarget(this.half); r.render(this.sc, this.cam); this.out.uniforms.t.value = (this.out.uniforms.t.value + 17.3) % 997; this.q.material = this.out; r.setRenderTarget(null); r.render(this.sc, this.cam);
  }
}
