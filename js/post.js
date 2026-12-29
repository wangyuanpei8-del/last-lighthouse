// 画面合成：抗锯齿 → 泛光 → 色调、锐化、暗角
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
const finish = () => new THREE.RawShaderMaterial({
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 }, time: { value: 0 }, hurt: { value: 0 }, fade: { value: 0 }, px: { value: new THREE.Vector2() } },
  vertexShader: 'precision highp float;attribute vec3 position;attribute vec2 uv;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tDiffuse;uniform float time,hurt,fade;uniform vec2 px;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 d=vUv-.5;vec3 c=texture2D(tDiffuse,vUv).rgb,a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb,b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb,e=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb,f=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;
      vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f)));c=clamp(c+(c*4.-a-b-e-f)*.2,lo*.85,hi*1.06);
      c=sRGBTransferOETF(vec4(ACESFilmicToneMapping(c),1.)).rgb;c=mix(c,c*c*(3.-2.*c),.3);
      float v=smoothstep(.35,.95,length(d));c*=1.-v*.5;c=mix(c,vec3(.45,.03,.02),v*hurt*.8);c+=(n(gl_FragCoord.xy+fract(time)*97.)-.5)*.007;gl_FragColor=vec4(c*(1.-fade),1.);}`,
});
export function buildPost(renderer, scene, camera, samples) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .55, 1.1), fin = new ShaderPass(finish());
  const size = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => size(w * .5, h * .5);
  const hp = bloom.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); if(!(texel.r+texel.g+texel.b<900.)) texel = vec4(0.); texel.rgb = min(texel.rgb, vec3(5.));');
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(fin); return { composer, bloom, fin: fin.uniforms };
}
export function buildEnv(renderer) { // 夜空环境光：冷月、天光、海面反光
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), put = (r, g, b, p, q) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...q); s.add(m); };
  put(.09, .14, .22, [0, 5, 0], [40, 30, 40]); put(.03, .045, .06, [0, -6, 0], [38, .2, 38]); put(3.4, 4.6, 6.4, [-10, 12, -9], [7, 4, 5]); put(.8, 1.1, 1.6, [12, 6, -12], [10, 5, 1]); put(.55, .42, .3, [0, 1, 17], [26, 3, .3]); put(.5, .7, 1, [15, 9, 8], [.3, 8, 10]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}
