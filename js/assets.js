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
    g.setAttribute('position', at(a, 3, 0)); g.setAttribute('normal', at(b, 3, 8)); g.setAttribute('aCol', at(c, 4, 12)); g.setAttribute('aMat', at(c, 4, 16)); if (/^([zhwdf]\d|n\d$)/.test(k)) g.setAttribute('aSkin', at(c, 3, 20, false));
    g.setIndex(new THREE.BufferAttribute(w === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer), 1)); if (head[k].i2) { const p4 = v => (v + 3) & ~3; let q = o + p4(l[0]) + p4(l[1]); g.userData.lod = head[k].i2.map((c, j) => { const lx = new Uint8Array(c * w); MeshoptDecoder.decodeIndexBuffer(lx, c, w, new Uint8Array(bin, q, l[j + 2])); q += p4(l[j + 2]); return new THREE.BufferAttribute(w === 2 ? new Uint16Array(lx.buffer) : new Uint32Array(lx.buffer), 1); }); } geos[k] = g; scaleOf[k] = s;
  }
}
/* 细节纹理：RG 是凹凸斜率，B 是高度，A 是大块斑驳。可无缝平铺 */
export function detailTexture(S = 512) {
  const lat = (n, seed) => { const a = new Float32Array(n * n); let s = seed; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return (x, y) => { x *= n; y *= n; const X = Math.floor(x), Y = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), q = (i, j) => a[((Y + j) % n) * n + (X + i) % n]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; }; };
  const L = [[8, 11], [17, 23], [37, 5], [79, 91], [163, 7]].map(([n, s]) => lat(n, s)), M = [[5, 3], [11, 29], [23, 41], [61, 13]].map(([n, s]) => lat(n, s)), H = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, r = 1 - Math.abs(L[1](u, v) * 2 - 1); H[y * S + x] = L[0](u, v) * .2 + r * .16 + L[2](u, v) * .24 + L[3](u, v) * .24 + L[4](u, v) * .16; d[(y * S + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, ((M[0](u, v) * .4 + M[1](u, v) * .3 + M[2](u, v) * .2 + M[3](u, v) * .1) - .22) * 1.8)); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const h = (a, b) => H[((y + b + S) % S) * S + (x + a + S) % S], i = (y * S + x) * 4, c = v => Math.min(255, Math.max(0, 128 + v * 900)); d[i] = c(h(1, 0) - h(-1, 0)); d[i + 1] = c(h(0, 1) - h(0, -1)); d[i + 2] = h(0, 0) * 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LITE ? 2 : 4; t.needsUpdate = true; return t;
}
export const U = { stu: { value: new THREE.Vector4(0, 0, 0, 0) }, tDet: { value: null }, tBone: { value: null }, uT: { value: 0 }, lampK: { value: 1 }, floodR: { value: 7 }, xD: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) }, tLM: { value: null }, amb: { value: .3 }, xC: { value: .98 }, dawn: { value: 0 }, fogC: { value: new THREE.Color(.03, .05, .08) }, tMoon: { value: null }, tSpot: { value: null }, mMoon: { value: null }, mSpot: { value: null }, bD: { value: new THREE.Vector3(0, 0, 1) }, bC: { value: new THREE.Vector2(.96, .98) }, bK: { value: 1 }, lite: { value: 0 }, bCol: { value: new THREE.Color(1, .82, .55) }, aT: { value: new THREE.Vector3(1, 1, 1) }, gT: { value: new THREE.Color(1, 1, 1) }, swR: { value: 99 }, red: { value: 0 } };
export const BONE = `attribute vec3 aSkin;attribute vec4 aInst;uniform highp sampler2D tBone;
mat4 bone(float b){int r=int(aInst.x),c=int(b)*3;vec4 x=texelFetch(tBone,ivec2(c,r),0),y=texelFetch(tBone,ivec2(c+1,r),0),z=texelFetch(tBone,ivec2(c+2,r),0);return transpose(mat4(x,y,z,vec4(0.,0.,0.,1.)));}
mat4 skinM(){float w=aSkin.z/255.;return bone(aSkin.x)*w+bone(aSkin.y)*(1.-w);}`;
/* 一种自写的光照：天光、月光、主灯、副灯、岛灯一次算完，直接画到屏幕上。影子用显卡自带的比较，一次取样就是软边 */
export const LIGHT = `uniform float dawn,amb,red;uniform vec3 fogC,aT;uniform sampler2D tLM;
vec3 lmap(vec3 w){return texture2D(tLM,w.xz/76.+.5).rgb*exp(-max(0.,w.y-1.6)*.33);}
vec3 skyAmb(float y){return mix(mix(vec3(.22,.28,.33),vec3(.58,.84,1.2),y*.5+.5),mix(vec3(.75,.55,.45),vec3(1.5,1.2,1.15),y*.5+.5),dawn)*amb*aT;}
vec3 skyRef(vec3 r,float g){vec3 c=mix(vec3(.05,.07,.09),mix(vec3(.55,.8,1.15),vec3(1.5,.95,.7),dawn),smoothstep(-.35-g*.5,.55+g*.4,r.y));return amb*c*aT+amb*1.5*vec3(.75,.9,1.15)*pow(max(0.,dot(r,vec3(-.525,.625,-.575))),mix(70.,3.,g))*mix(3.2,.35,g);}
const vec3 MOON=vec3(-.525,.625,-.575);vec3 moonC(){return mix(vec3(1.5,1.9,2.5),vec3(2.7,1.75,1.05),dawn)*mix(amb*1.25,1.,dawn)*aT*mix(vec3(1.),vec3(2.1,.5,.42),red);}`;
export const TONE = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
export function material({ skin = false, scale = 1, det = 1, freq = 1.6, sway = false, flat = false, age = false, crew = false, hot = null, side = THREE.FrontSide } = {}) {
  const def = { DET: (crew ? det * .4 : det).toFixed(2), FREQ: freq.toFixed(2) }; if (skin) def.SKIN = 1; if (sway) def.SWAY = 1; if (flat) def.FLAT = 1; if (age) def.AGE = 1; if (crew) def.CREW = 1; if (hot) def.HOT = 1;
  return new THREE.ShaderMaterial({ side, defines: def, uniforms: { ...U, uS: { value: scale }, heat: hot || { value: 0 } }, vertexShader: `
    attribute vec4 aCol,aMat;varying vec4 vC,vM;varying vec3 vO,vOn,vW,vN;varying mat3 vR;uniform float uS,uT;
    #ifdef AGE
    attribute vec4 aCol2;uniform float swR;
    #endif
    #ifdef SKIN
    ${BONE} varying vec3 vI;
    #endif
    void main(){vec3 lp=position*uS;mat3 rot=mat3(1.);vO=lp;vOn=normal;vC=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);vM=aMat;
    #ifdef AGE
      vC=mix(vC,vec4(pow(aCol2.rgb,vec3(2.2)),aCol2.a),step(length(position.xz),swR));
    #endif
    #ifdef SKIN
      mat4 sk=skinM();rot=mat3(sk);rot[0]=normalize(rot[0]+1e-6);rot[1]=normalize(rot[1]+1e-6);rot[2]=normalize(rot[2]+1e-6);vI=aInst.yzw;vec3 wp=(sk*vec4(lp,1.)).xyz;
    #else
      mat4 mm=modelMatrix;
      #ifdef USE_INSTANCING
      mm=modelMatrix*instanceMatrix;vO+=instanceMatrix[3].xyz*1.7;
      #endif
      #ifdef SWAY
      float sw=sin(uT*1.7+mm[3].x*.7+mm[3].z*.5)+.5*sin(uT*3.9+mm[3].x*2.);lp.xz+=vec2(.09,.05)*sw*lp.y;
      #endif
      rot=mat3(normalize(mm[0].xyz),normalize(mm[1].xyz),normalize(mm[2].xyz));vec3 wp=(mm*vec4(lp,1.)).xyz;
    #endif
      vR=rot;vN=rot*normal;vW=wp;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`, fragmentShader: `
    varying vec4 vC,vM;varying vec3 vO,vOn,vW,vN;varying mat3 vR;uniform sampler2D tDet;uniform highp sampler2DShadow tMoon,tSpot;uniform mat4 mMoon,mSpot;uniform vec3 bCol,gT;uniform float lampK,xC,bK,lite,heat;uniform vec4 xD[3],stu;uniform vec3 bD;uniform vec2 bC;
    #ifdef SKIN
    varying vec3 vI;
    #endif
    ${LIGHT}
    float satu(vec3 c){float a=max(c.r,max(c.g,c.b));return smoothstep(.55,.95,1.-min(c.r,min(c.g,c.b))/(a+1e-4));}
    void main(){vec4 gD,gM;vec3 gG;
    #ifdef FLAT
      gD=texture2D(tDet,vO.xz*FREQ);gM=texture2D(tDet,vO.xz*.13+.37);gG=vec3(gD.r-.502,0.,gD.g-.502);
    #else
      vec3 p=vO*FREQ,an=abs(vOn);
      if(lite>.5){gD=texture2D(tDet,p.xy+p.z);gM=gD;gG=vec3(0.);}else{vec3 w=an*an;w*=w;w/=w.x+w.y+w.z+1e-4;vec4 a=texture2D(tDet,p.zy),b=texture2D(tDet,p.xz),c=texture2D(tDet,p.xy);gD=a*w.x+b*w.y+c*w.z;vec2 A=a.rg-.502,B=b.rg-.502,C=c.rg-.502;gG=vec3(0.,A.y,A.x)*w.x+vec3(B.x,0.,B.y)*w.y+vec3(C.x,C.y,0.)*w.z;gM=gD;
      #ifndef SKIN
      vec3 q=vO*.21+.37;gM=texture2D(tDet,q.xz+q.y);
      #endif
      }
    #endif
      vec3 base=vC.rgb;float met=vM.r,rgh=vM.g,ao=vC.a;
    #ifdef CREW
      base*=vec3(1.75,1.4,1.2)*(.8+gD.b*.4);
    #elif defined(SKIN)
      base*=mix(vec3(1.),vec3(.72+vI.x*.5,.8+fract(vI.x*7.3)*.35,.78+fract(vI.x*3.7)*.4),1.-step(.2,vM.b));base*=.95+gD.b*.75;rgh*=.62+gD.a*.55;if(vI.y<-1.5)base*=.1;
    #else
      float th=vM.a,wear=smoothstep(1.-th*.62,1.-th*.62+.07,gD.a*.55+gM.a*.4+gD.b*.28+(1.-vC.a)*.12)*step(.01,th);
      vec3 rust=mix(vec3(.085,.032,.014),vec3(.2,.085,.036),gD.b)*(.55+gD.a*.7),bare=mix(vec3(.2,.13,.095),vec3(.34,.25,.19),gD.b);
      base*=(.7+gD.b*.6)*(.82+gM.a*.36);base=mix(base,mix(bare,rust,smoothstep(.15,.35,met)),wear);rgh=mix(rgh,.92,wear);met*=1.-.85*wear;rgh*=.8+gD.b*.4;
    #endif
      rgh=clamp(rgh,.08,1.);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 gv=vR*gG;gv-=N*dot(gv,N);N=normalize(N-gv*DET*(1.-vM.b));
    #ifdef SWAY
      N=normalize(vec3(N.x*.3,1.,N.z*.3));base*=2.6*gT;ao=1.;
    #endif

      vec3 V=normalize(cameraPosition-vW),R=reflect(-V,N),dif=base*(1.-met),f0=mix(vec3(.04),base,met);float nv=max(.02,dot(N,V)),a2=rgh*rgh;a2*=a2;
      // 天光
      vec4 r=rgh*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 ab=vec2(-1.04,1.04)*a4+r.zw;vec3 fr=f0*ab.x+ab.y;
      vec3 lmp=lmap(vW),col=dif*skyAmb(N.y)*ao+skyRef(R,rgh)*fr*ao*ao+dif*lmp*(.62+.38*N.y)*ao*1.15+f0*lmp*.35*ab.x;
      // 月光
      vec4 m=mMoon*vec4(vW+N*.06,1.);float ms=(abs(m.x-.5)<.5&&abs(m.y-.5)<.5)?texture(tMoon,vec3(m.xy,m.z-.0012)):1.,nl=max(0.,dot(N,MOON));vec3 H=normalize(V+MOON);float nh=max(0.,dot(N,H)),dn=nh*nh*(a2-1.)+1.;vec3 mc=moonC()*ms*nl*mix(1.,ao,.6);col+=mc*(dif*.75+f0*min(4.,a2/(dn*dn))*.25);
      // 灯
      vec3 F=vec3(0.,7.3,0.)-vW;float fd=length(F),gr=dot(vW.xz,vW.xz);F/=fd;float cn=0.,c=dot(-F,bD);
      if(gr>4.84){if(c>bC.x&&bK>.01){vec4 s=mSpot*vec4(vW+N*.05,1.);s.xyz/=s.w;float t=.0009;cn=(texture(tSpot,vec3(s.xy+vec2(-t,-t*.4),s.z-.0012))+texture(tSpot,vec3(s.xy+vec2(t*.4,-t),s.z-.0012))+texture(tSpot,vec3(s.xy+vec2(t,t*.4),s.z-.0012))+texture(tSpot,vec3(s.xy+vec2(-t*.4,t),s.z-.0012)))*.25*smoothstep(bC.x,bC.y,c)*bK;}
        for(int i=0;i<3;i++)if(xD[i].w>.01)cn+=smoothstep(xC,mix(xC,1.,.45),dot(-F,xD[i].xyz))*xD[i].w*.85;cn=min(cn,1.5);
        if(cn>.003){float fl=max(0.,dot(N,F));vec3 h=normalize(V+F);float q=max(0.,dot(N,h)),dq=q*q*(a2-1.)+1.;col+=bCol*cn*min(4.6,58./fd)*(dif*(.16+.84*fl)*mix(1.,ao,.6)+f0*min(3.,a2/(dq*dq))*.2*fl);}}
      // 拍头像时才开的摄影棚灯：左前上方主光，右后方一道人物颜色的轮廓光
      if(stu.w>0.){vec3 K=vec3(-.545,.52,.657),h=normalize(V+K);float kd=max(0.,dot(N,K)*.86+.14),q=max(0.,dot(N,h)),dq=q*q*(a2-1.)+1.;col+=vec3(3.5,3.05,2.55)*stu.w*(dif*kd*mix(1.,ao,.75)+f0*min(3.,a2/(dq*dq))*.22*kd);float e=1.-nv;col+=stu.rgb*stu.w*e*e*3.2*max(0.,dot(N,vec3(.86,.25,-.1))+.12)*(.35+base);}
      // 发光与轮廓
    #ifdef SKIN
      col+=base*vM.b*mix(9.,2.6,satu(base))*vI.z+(vI.y<-1.5?vec3(.3,.12,.62)*(.12+1.1*(1.-nv)*(1.-nv)):vI.y<0.?vec3(.05,.42,.9)*-vI.y*.34:vec3(1.,.4,.18)*vI.y*.1);float rm=1.-nv;rm*=rm*rm;
      #ifdef CREW
      col+=vec3(.16,.13,.09)*rm*ao;
      #else
      col+=vec3(.05,.1,.12)*rm*ao;
      #endif
    #else
      col+=base*vM.b*mix(7.,2.4,satu(base))*lampK;
      #ifdef HOT
      col+=vec3(1.6,.32,.04)*heat*smoothstep(.55,1.45,vO.z)*(.5+gD.b);
      #endif
    #endif
      vec3 w=cameraPosition-vW;col=mix(col,fogC,1.-exp(-dot(w,w)*.000008));gl_FragColor=vec4(col,1.);${TONE}}` });
}
export function skinDepth(scale) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.uniforms.tBone = U.tBone; s.uniforms.uS = { value: scale }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uS;' + BONE).replace('#include <begin_vertex>', 'vec3 transformed=(skinM()*vec4(position*uS,1.)).xyz;'); };
  m.customProgramCacheKey = () => 'skd'; return m;
}
const depths = {}; export function plainDepth(scale) { return depths[scale] ??= (() => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uS = { value: scale }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uS;').replace('#include <begin_vertex>', 'vec3 transformed=position*uS;'); }; m.customProgramCacheKey = () => 'pd'; return m; })(); } // 模型顶点是压缩过的，影子也要按比例放大
export function model(k, o = {}) { const s = new THREE.Mesh(geos[k], material({ scale: scaleOf[k], ...o })); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; return s; }
/* 影子图带上深度比较，让显卡一次取样就给出软边 */
export function shadowMap(light, key) { const n = light.shadow.mapSize, d = new THREE.DepthTexture(n.x, n.y, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; light.shadow.map = new THREE.WebGLRenderTarget(n.x, n.y, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); light.shadow.camera.updateProjectionMatrix(); U['t' + key].value = d; U['m' + key].value = light.shadow.matrix; }
export function boneTexture(rows) { const d = new Float32Array(NB * 3 * rows * 4), t = new THREE.DataTexture(d, NB * 3, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U.tBone.value = t; return t; }

// 给普通几何体补上颜色和材质，和雕出来的模型用同一种光照
export function plain(g, [r, gg, b], rough = .8, met = 0) { const n = g.attributes.position.count, c = new Float32Array(n * 4), m = new Float32Array(n * 4); for (let i = 0; i < n; i++) { c.set([r, gg, b, 1], i * 4); m.set([met, rough, 0, 0], i * 4); } g.setAttribute('aCol', new THREE.BufferAttribute(c, 4)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4)); return g; }
