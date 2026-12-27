// Renderer, the one glossy material, sky, water with real reflections.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp } from './util.js';
export const U = { uTime: { value: 0 }, uGlow: { value: 0.5 }, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0.3, 0.5, -0.8).normalize() }, uSunC: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uLite: { value: new THREE.Color() }, uStar: { value: 0 }, uEdge: { value: 1 } };
export const LOOK = [
  { top: '#2fb4d8', mid: '#8fdcd8', hor: '#ffd3b8', cloud: '#fff0ea', sun: '#fff0cf', si: 3.1, dir: [-0.55, 0.62, 0.35], deep: '#0b6f86', lite: '#35c9b8', glow: 0.35, env: 0.85, fog: [90, 260], star: 0 },
  { top: '#241056', mid: '#7a2a9e', hor: '#ff6f9f', cloud: '#c24fb0', sun: '#ffb0d8', si: 1.5, dir: [0.5, 0.6, 0.4], deep: '#1a0f4a', lite: '#7a2fb8', glow: 1.7, env: 0.75, fog: [80, 250], star: 1 },
  { top: '#3f8fd0', mid: '#ffd98a', hor: '#ff9a5c', cloud: '#ffe6b8', sun: '#ffd08a', si: 3.4, dir: [-0.7, 0.42, 0.3], deep: '#1f7a6c', lite: '#5fb58a', glow: 0.5, env: 0.8, fog: [90, 270], star: 0 },
  { top: '#1748b8', mid: '#5aa6f0', hor: '#ffe3c4', cloud: '#ffffff', sun: '#fff4dd', si: 3.5, dir: [0.45, 0.8, 0.3], deep: '#0d5a9a', lite: '#3fc0d8', glow: 0.35, env: 0.85, fog: [90, 280], star: 0 },
];
export function material(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = s => {
    s.uniforms.uGlow = U.uGlow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM; uniform float uGlow;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat fz = 1. - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.01,.42,.27), vec3(.45,.03,.42), smoothstep(.12,.75,fz + normal.y*.25)), vM.w * .92);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vM.z * uGlow;');
  }; return m;
}
// what glossy things mirror: sky, a bright window, warm ground
export function envOf(r, i) {
  const L = LOOK[i], s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(), b = new THREE.Color(); for (let j = 0; j < p.count; j++) { const y = p.getY(j) / 20; if (y > 0.35) a.set(L.mid).lerp(b.set(L.top), (y - 0.35) / 0.65); else if (y > 0) a.set(L.hor).lerp(b.set(L.mid), y / 0.35); else a.set(L.hor).lerp(b.set(L.deep).lerp(new THREE.Color('#d9824a'), 0.6), Math.min(1, -y * 1.6)); c.set([a.r, a.g, a.b], j * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = (x, y, z, w, h, k, col = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; lamp(-9, 9, 7, 6, 9, i === 1 ? 5 : 7, i === 1 ? '#ffb0e0' : '#fff'); lamp(10, 6, 6, 3, 8, 5, i === 1 ? '#6fe8ff' : '#fff'); lamp(0, 13, -8, 12, 3, 4);
  const pm = new THREE.PMREMGenerator(r), t = pm.fromScene(s, 0.02).texture; return t;
}
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
export class Gfx {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1.02; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0xffffff, 80, 260); this.cam = new THREE.PerspectiveCamera(60, 1, 0.3, 900); this.mat = material(); this.envs = []; this.dpr = Math.min(window.devicePixelRatio || 1, 2); this.q = 1; this.ft = 16; this.slow = 0; this.frame = 0; this.mirror = 1;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.06; const c = this.sun.shadow.camera; c.left = -26; c.right = 26; c.top = 40; c.bottom = -30; c.near = 1; c.far = 160; this.scene.add(this.sun, this.sun.target); this.sky(); this.water(); this.look(0);
  }
  look(i, now = true) { if (this.li !== i) { this.li = i; this.scene.environment = this.envs[i] ||= envOf(this.r, i); this.mix = now ? 1 : 0; } if (now) this.blend(1); }
  blend(k) { const L = LOOK[this.li], c = new THREE.Color(), n = (o, key, v) => { o[key] = lerp(o[key], v, k); }; for (const [u, q] of [['uTop', 'top'], ['uMid', 'mid'], ['uHor', 'hor'], ['uSunC', 'sun'], ['uCloud', 'cloud'], ['uDeep', 'deep'], ['uLite', 'lite']]) U[u].value.lerp(c.set(L[q]), k); n(U.uGlow, 'value', L.glow); n(U.uStar, 'value', L.star); U.uSun.value.lerp(new THREE.Vector3(...L.dir).normalize(), k).normalize(); this.sun.color.lerp(c.set(L.sun), k); n(this.sun, 'intensity', L.si); this.scene.fog.color.lerp(c.set(L.hor), k); n(this.scene.fog, 'near', L.fog[0]); n(this.scene.fog, 'far', L.fog[1]); n(this.scene, 'environmentIntensity', L.env); }
  sky() {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }', fragmentShader: `varying vec3 vD; uniform vec3 uTop,uMid,uHor,uCloud,uSunC; uniform float uTime,uStar; ${NOISE}
      void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 c=mix(uHor,uMid,smoothstep(0.,.22,h)); c=mix(c,uTop,smoothstep(.15,.75,h));
        vec2 p=vec2(atan(d.x,-d.z)*3.2,h*7.)+vec2(uTime*.012,0.); float n=vn(p*1.3)*.55+vn(p*2.9+3.)*.28+vn(p*6.1)*.17; float n2=vn((p+vec2(.0,.13))*1.3)*.55+vn((p+vec2(0.,.13))*2.9+3.)*.28+vn((p+vec2(0.,.13))*6.1)*.17;
        float a=smoothstep(.5,.58,n)*smoothstep(.02,.1,h)*smoothstep(.62,.3,h); vec3 cl=mix(uCloud,mix(uHor,uMid,.35)*.92,clamp((n2-n)*5.+.35,0.,1.)); c=mix(c,cl,a*.95);
        vec2 q=vec2(d.x,d.y-.17)*vec2(1.,1.); float r=length(q); if(d.z<0.){ c=mix(c,mix(vec3(1.,.96,.82),uSunC,.35)*1.15,smoothstep(.088,.084,r)*(1.-a*.9)); c+=uSunC*.22*exp(-r*6.); }
        if(uStar>0.){ vec2 g=vec2(atan(d.x,-d.z)*22.,d.y*34.); vec2 id=floor(g); float s=step(.93,h2(id)); c+=vec3(1.,.9,.95)*s*smoothstep(.22,.0,length(fract(g)-.5))*smoothstep(.15,.5,h)*(1.-a)*(.6+.4*sin(uTime*2.+h2(id+3.)*30.)); }
        gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include') })); this.dome.frustumCulled = false; this.dome.renderOrder = -5; this.scene.add(this.dome);
  }
  water() {
    this.rt = new THREE.WebGLRenderTarget(256, 512, { type: THREE.HalfFloatType }); this.mc = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4(); const g = new THREE.PlaneGeometry(900, 1100); g.rotateX(-Math.PI / 2);
    this.wm = new THREE.ShaderMaterial({ uniforms: { ...U, tR: { value: this.rt.texture }, uTM: { value: this.tm }, uMir: { value: 1 }, uRip: { value: [...Array(6)].map(() => new THREE.Vector4(0, 0, -99, 0)) } }, vertexShader: 'varying vec3 vP; varying vec4 vR; uniform mat4 uTM; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vR=uTM*vec4(vP,1.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: `varying vec3 vP; varying vec4 vR; uniform sampler2D tR; uniform vec3 uDeep,uLite,uHor,uMid,uSun,uSunC; uniform float uTime,uMir,uEdge; uniform vec4 uRip[6]; ${NOISE}
      void main(){ vec3 V=cameraPosition-vP; float far=length(V); V/=far; vec2 p=vP.xz; float t=uTime; float k=1./(1.+far*.03);
        vec2 n=vec2(vn(p*.55+vec2(t*.6,t*.3))+.5*vn(p*1.5-vec2(t*.7,t*.2)), vn(p*.55+vec2(9.-t*.5,t*.5))+.5*vn(p*1.5+vec2(4.,t*.8)))-.75; float foam=0.;
        for(int i=0;i<6;i++){ float a=t-uRip[i].z; if(a<2.2){ vec2 q=p-uRip[i].xy; float r=length(q), w=r-a*7.; float e=exp(-w*w*.9)*(1.-a/2.2)*uRip[i].w; n+=q/max(r,.1)*e*1.4; foam=max(foam,smoothstep(.35,.8,e)); } }
        vec3 N=normalize(vec3(n.x*.5*k,1.,n.y*.5*k)); vec2 uv=vR.xy/vR.w+n*vec2(.045,.09)*(.3+k); vec3 rf=mix(mix(uHor,uMid,.5),texture2D(tR,clamp(uv,.002,.998)).rgb,uMir);
        float f=.1+.9*pow(1.-max(dot(N,V),0.),3.2); vec3 c=mix(uDeep,uLite,smoothstep(-.35,.5,n.x+n.y)*.75+.1); c=mix(c,rf,clamp(f+.18,0.,.86)); float sp=pow(max(dot(reflect(-uSun,N),V),0.),90.); c+=uSunC*sp*.9;
        float band=smoothstep(.62,.66,vn(p*.9+n*1.6+t*.12))*k; c=mix(c,uLite*1.25+.1,band*.35); float edge=smoothstep(.55,.0,abs(abs(vP.x)-9.6)+vn(vec2(vP.z*1.3,t*.7))*.4); c=mix(c,vec3(1.,.98,.95),max(edge*.75*uEdge,foam*.85)); c=mix(c,uHor,smoothstep(110.,330.,far)*.9);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); this.wat = new THREE.Mesh(g, this.wm); this.wat.frustumCulled = false; this.scene.add(this.wat); this.rip = 0;
  }
  ripple(x, z, s = 1) { this.wm.uniforms.uRip.value[this.rip++ % 6].set(x, z, U.uTime.value, s); }
  reflect() {
    const c = this.cam, m = this.mc; m.fov = c.fov; m.aspect = c.aspect; m.near = c.near; m.far = 420; m.updateProjectionMatrix(); const e = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), d = new THREE.Vector3(); c.getWorldDirection(d); m.position.set(e.x, -e.y, e.z); m.up.set(0, 1, 0); m.lookAt(e.x + d.x, -e.y - d.y, e.z + d.z); m.updateMatrixWorld();
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); const s = this.r.shadowMap.autoUpdate; this.wat.visible = false; this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(null); this.wat.visible = true; this.r.shadowMap.autoUpdate = s;
  }
  size(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(this.dpr * this.q); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const k = 360 / Math.max(w, h) * (this.q > 0.7 ? 1.5 : 1); this.rt.setSize(Math.round(w * k), Math.round(h * k)); }
  // lower the resolution when frames come late, then drop the mirror
  pace(ms) { this.ft = lerp(this.ft, ms, 0.06); if (this.ft > 23) this.slow++; else this.slow = Math.max(0, this.slow - 2); if (this.slow > 70) { this.slow = 0; this.ft = 16; if (this.q > 0.55) { this.q *= 0.82; this.size(this.w, this.h); } else if (this.mirror) { this.mirror = 0; } else this.sun.castShadow = false; } }
  render(focus) { const L = U.uSun.value; this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(L, 70); this.wat.position.set(0, 0, focus.z - 300); this.cam.updateMatrixWorld(); this.wm.uniforms.uMir.value = this.mirror; if (this.mirror && (this.q > 0.8 || this.frame % 2 === 0)) this.reflect(); this.frame++; this.r.render(this.scene, this.cam); }
}
