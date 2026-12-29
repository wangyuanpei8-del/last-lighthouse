// 光图：从正上方看的一张小图，所有路灯、火光、爆炸、枪口火都画成光斑叠进去。地面和人物只取样一次，灯再多也不变慢
import * as THREE from 'three';
import { U } from './assets.js';
const S = 76, MAX = 200;
export class LightMap {
  constructor(renderer) {
    this.r = renderer; this.n = 0; this.t = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, depthBuffer: false }); U.tLM.value = this.t.texture; this.cam = new THREE.Camera(); this.scene = new THREE.Scene();
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); this.c = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); for (const x of [this.a, this.c]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('c', this.c); this.g = g;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `attribute vec3 a,c;varying vec2 u;varying vec3 k;void main(){u=position.xy;k=c;gl_Position=vec4((a.xy+u*a.z)/${(S / 2).toFixed(1)},0.,1.);}`, fragmentShader: 'varying vec2 u;varying vec3 k;void main(){float d=max(0.,1.-dot(u,u));gl_FragColor=vec4(k*d*d,1.);}' })); m.frustumCulled = false; this.scene.add(m);
  }
  add(x, z, r, R, G, B) { if (this.n >= MAX) return; const i = this.n++ * 3, a = this.a.array, c = this.c.array; a[i] = x; a[i + 1] = z; a[i + 2] = r; c[i] = R; c[i + 1] = G; c[i + 2] = B; }
  draw() { this.a.needsUpdate = this.c.needsUpdate = true; this.g.instanceCount = this.n; const o = this.r.toneMapping; this.r.setRenderTarget(this.t); this.r.setClearColor(0, 1); this.r.clear(); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); this.r.toneMapping = o; }
  reset() { this.n = 0; }
}
