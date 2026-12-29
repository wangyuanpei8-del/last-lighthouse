// 读取烤好的模型；一种“全能材质”：颜色、金属、粗糙、发光、磨损、遮蔽都在顶点里，细节凹凸由一张程序生成的纹理补上。
import * as THREE from 'three';
import { MeshoptDecoder } from '../vendor/meshoptimizer/meshopt_decoder.js';
import { NB } from './rig.js';
export const LITE = matchMedia('(pointer:coarse)').matches;
export const geos = {}, scaleOf = {};
export async function loadAssets(on = () => {}) {
  const r = await fetch(new URL('../assets/models.json', import.meta.url)); if (!r.ok) throw new Error('models');
  const { head, bin: b64 } = await r.json(), bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; on(.5); await MeshoptDecoder.ready;
  for (const k in head) {
    const { s, n, i, w, o, l } = head[k], v = new Uint8Array(n * 24), ix = new Uint8Array(i * w); MeshoptDecoder.decodeVertexBuffer(v, n, 24, new Uint8Array(bin, o, l[0])); MeshoptDecoder.decodeIndexBuffer(ix, i, w, new Uint8Array(bin, o + l[0] + (4 - l[0] % 4) % 4, l[1]));
    const g = new THREE.BufferGeometry(), at = (q, sz, off, norm = true) => new THREE.InterleavedBufferAttribute(q, sz, off, norm), a = new THREE.InterleavedBuffer(new Int16Array(v.buffer), 12), b = new THREE.InterleavedBuffer(new Int8Array(v.buffer), 24), c = new THREE.InterleavedBuffer(v, 24);
    g.setAttribute('position', at(a, 3, 0)); g.setAttribute('normal', at(b, 3, 8)); g.setAttribute('aCol', at(c, 4, 12)); g.setAttribute('aMat', at(c, 4, 16)); if (/^[zg]\d/.test(k)) g.setAttribute('aSkin', at(c, 3, 20, false));
    g.setIndex(new THREE.BufferAttribute(w === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer), 1)); if (head[k].i2) { const p4 = v => (v + 3) & ~3; let q = o + p4(l[0]) + p4(l[1]); g.userData.lod = head[k].i2.map((c, j) => { const lx = new Uint8Array(c * w); MeshoptDecoder.decodeIndexBuffer(lx, c, w, new Uint8Array(bin, q, l[j + 2])); q += p4(l[j + 2]); return new THREE.BufferAttribute(w === 2 ? new Uint16Array(lx.buffer) : new Uint32Array(lx.buffer), 1); }); } geos[k] = g; scaleOf[k] = s;
  }
}
/* 细节纹理：RG 是凹凸斜率，B 是高度，A 是大块斑驳。可无缝平铺 */
export function detailTexture(S = 512) {
  const lat = (n, seed) => { const a = new Float32Array(n * n); let s = seed; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return (x, y) => { x *= n; y *= n; const X = Math.floor(x), Y = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), q = (i, j) => a[((Y + j) % n) * n + (X + i) % n]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; }; };
  const L = [[8, 11], [17, 23], [37, 5], [79, 91], [163, 7]].map(([n, s]) => lat(n, s)), M = [[5, 3], [11, 29], [23, 41], [61, 13]].map(([n, s]) => lat(n, s)), H = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, r = 1 - Math.abs(L[1](u, v) * 2 - 1); H[y * S + x] = L[0](u, v) * .2 + r * .16 + L[2](u, v) * .24 + L[3](u, v) * .24 + L[4](u, v) * .16; d[(y * S + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, ((M[0](u, v) * .4 + M[1](u, v) * .3 + M[2](u, v) * .2 + M[3](u, v) * .1) - .22) * 1.8)); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const h = (a, b) => H[((y + b + S) % S) * S + (x + a + S) % S], i = (y * S + x) * 4, c = v => Math.min(255, Math.max(0, 128 + v * 900)); d[i] = c(h(1, 0) - h(-1, 0)); d[i + 1] = c(h(0, 1) - h(0, -1)); d[i + 2] = h(0, 0) * 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LITE ? 2 : 8; t.needsUpdate = true; return t;
}
export const U = { tDet: { value: null }, tBone: { value: null }, uT: { value: 0 }, lampP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 1)) }, lampC: { value: new THREE.Color(1, .55, .22) }, lampK: { value: 1 }, floodR: { value: 7 }, xD: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] }, xC: { value: .98 } };
export const BONE = `attribute vec3 aSkin;attribute vec4 aInst;uniform highp sampler2D tBone;
mat4 bone(float b){int r=int(aInst.x),c=int(b)*3;vec4 x=texelFetch(tBone,ivec2(c,r),0),y=texelFetch(tBone,ivec2(c+1,r),0),z=texelFetch(tBone,ivec2(c+2,r),0);return transpose(mat4(x,y,z,vec4(0.,0.,0.,1.)));}
mat4 skinM(){float w=aSkin.z/255.;return bone(aSkin.x)*w+bone(aSkin.y)*(1.-w);}`;
export function material({ skin = false, scale = 1, det = 1, freq = 1.6, sway = false, flat = false, crew = false, side = THREE.FrontSide, wet = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 1, side }), own = { uS: { value: scale } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCol,aMat;varying vec4 vC,vM;varying vec3 vO,vOn,vAx,vAy,vAz,vW;uniform float uS,uT;${skin ? BONE + 'varying vec3 vI;' : ''}`)
      .replace('#include <beginnormal_vertex>', `mat3 rot=mat3(1.);${skin ? 'mat4 sk=skinM();rot=mat3(sk);vI=aInst.yzw;' : ''}
        #ifdef USE_INSTANCING
        rot=mat3(instanceMatrix);rot[0]=normalize(rot[0]);rot[1]=normalize(rot[1]);rot[2]=normalize(rot[2]);
        #endif
        vec3 objectNormal=${skin ? 'rot*normal' : 'normal'};vOn=normal;vAx=normalMatrix*rot[0];vAy=normalMatrix*rot[1];vAz=normalMatrix*rot[2];`)
      .replace('#include <begin_vertex>', `vec3 lp=position*uS;vO=lp;vC=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);vM=aMat;
        ${skin ? 'vec3 transformed=(sk*vec4(lp,1.)).xyz;vec3 wp=transformed;' : `vec3 transformed=lp;
        #ifdef USE_INSTANCING
        vO+=instanceMatrix[3].xyz*1.7;
        ${sway ? 'float sw=sin(uT*1.7+instanceMatrix[3].x*.7+instanceMatrix[3].z*.5)+.5*sin(uT*3.9+instanceMatrix[3].x*2.);transformed.xz+=vec2(.09,.05)*sw*lp.y;' : ''}
        #endif
        vec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
        #endif
        vec3 wp=(modelMatrix*wq).xyz;`}
        vW=wp;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vC,vM;varying vec3 vO,vOn,vAx,vAy,vAz,vW;uniform sampler2D tDet;uniform vec4 lampP[4];uniform vec3 lampC;uniform float lampK,floodR,xC;uniform vec4 xD[2];${skin ? 'varying vec3 vI;' : ''}
      vec4 gD,gM;vec3 gG;float gWear;
      void detail(){${flat ? 'gD=texture2D(tDet,vO.xz*' + freq.toFixed(2) + ');gM=texture2D(tDet,vO.xz*.13+.37);gG=vec3(gD.r-.502,0.,gD.g-.502);return;' : ''}vec3 w=pow(abs(vOn),vec3(5.));w/=w.x+w.y+w.z+1e-4;vec3 p=vO*${freq.toFixed(2)};vec4 a=texture2D(tDet,p.zy),b=texture2D(tDet,p.xz),c=texture2D(tDet,p.xy);gD=a*w.x+b*w.y+c*w.z;
        vec2 A=a.rg-.502,B=b.rg-.502,C=c.rg-.502;gG=vec3(0.,A.y,A.x)*w.x+vec3(B.x,0.,B.y)*w.y+vec3(C.x,C.y,0.)*w.z;
        ${skin ? 'gM=gD;' : 'vec3 q=vO*.21+.37;gM=texture2D(tDet,q.xz+q.y);'}}`)
      .replace('#include <color_fragment>', `detail();vec3 base=vC.rgb;float met=vM.r,rgh=vM.g;
        ${crew ? 'int cl=int(vI.x),rk=int(fract(vI.x)*10.+.5);vec3 kc=cl==0?vec3(.86,.15,.012):cl==1?vec3(.55,.012,.01):cl==2?vec3(.03,.2,.075):cl==3?vec3(.95,.52,.03):vec3(.8,.8,.76),hc=rk<2?vec3(.72,.35,.014):rk==2?vec3(.62,.66,.72):rk==3?vec3(1.,.6,.1):vec3(.45,.1,.8);base*=vM.a>.9?kc:vM.a>.4?hc:vec3(1.);base*=.72+gD.b*.6;' : skin ? `base*=mix(vec3(1.),vec3(.72+vI.x*.5,.8+fract(vI.x*7.3)*.35,.78+fract(vI.x*3.7)*.4),1.-step(.2,vM.b));base*=.72+gD.b*.6;rgh*=.62+gD.a*.55;` : `
        float th=vM.a;gWear=smoothstep(1.-th*.62,1.-th*.62+.07,gD.a*.55+gM.a*.4+gD.b*.28+(1.-vC.a)*.12);
        vec3 rust=mix(vec3(.085,.032,.014),vec3(.2,.085,.036),gD.b)*(.55+gD.a*.7),bare=mix(vec3(.2,.13,.095),vec3(.34,.25,.19),gD.b);float isM=smoothstep(.15,.35,met);
        base*=(.7+gD.b*.6)*(.82+gM.a*.36);base=mix(base,mix(bare,rust,isM),gWear*step(.01,th));rgh=mix(rgh,.92,gWear*step(.01,th));met=mix(met,met*.15,gWear*step(.01,th));rgh=clamp(rgh*(.8+gD.b*.4),.05,1.);`}
        diffuseColor.rgb*=base;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', `vec3 gv=vAx*gG.x+vAy*gG.y+vAz*gG.z;gv-=normal*dot(gv,normal);normal=normalize(normal-gv*${(det * 1.0).toFixed(2)}*(1.-vM.b));`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=base*vM.b*${skin ? '5.*vI.z' : '7.*lampK'};${skin ? 'totalEmissiveRadiance+=vec3(1.,.4,.18)*vI.y*.07;' : ''}`)
      .replace('#include <aomap_fragment>', `float ao=vC.a;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.6);reflectedLight.directSpecular*=ao;
        {vec3 wn=inverseTransformDirection(normal,viewMatrix);for(int i=0;i<4;i++){vec3 L=lampP[i].xyz-vW;float d2=dot(L,L);if(d2>30.)continue;L*=inversesqrt(d2);reflectedLight.directDiffuse+=diffuseColor.rgb*lampC*lampK*lampP[i].w*max(0.,dot(wn,L)*.8+.2)*ao*pow(max(0.,1.-d2/30.),2.)/(.35+d2);}
          vec3 F=vec3(0.,7.3,0.)-vW;float fd=length(F),gr=length(vW.xz);F/=fd;float fl=(1.-smoothstep(floodR*.55,floodR,gr))*step(gr,30.)*lampK*(vW.y<6.?1.:0.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.62,.32)*fl*(.25+.75*max(0.,dot(wn,F)))*ao*1.9;
          for(int i=0;i<2;i++){if(xD[i].w<.01)continue;float cn=smoothstep(xC,mix(xC,1.,.45),dot(-F,xD[i].xyz))*xD[i].w*step(2.2,gr);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.8,.52)*cn*(.12+.88*max(0.,dot(wn,F)))*mix(1.,ao,.6)*min(3.4,30./fd);}}
        ${skin ? 'float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=vec3(.05,.085,.13)*fr*ao;' : ''}`);
  };
  m.customProgramCacheKey = () => 'm' + [skin, det, freq, sway, flat, crew].join(); return m;
}
export function skinDepth(scale) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.uniforms.tBone = U.tBone; s.uniforms.uS = { value: scale }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uS;' + BONE).replace('#include <begin_vertex>', 'vec3 transformed=(skinM()*vec4(position*uS,1.)).xyz;'); };
  m.customProgramCacheKey = () => 'skd'; return m;
}
export function model(k, o = {}) { const s = new THREE.Mesh(geos[k], material({ scale: scaleOf[k], ...o })); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; return s; }
export function boneTexture(rows) { const d = new Float32Array(NB * 3 * rows * 4), t = new THREE.DataTexture(d, NB * 3, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U.tBone.value = t; return t; }
