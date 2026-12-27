import * as THREE from 'three';
import { GLSL_RUIDO } from '../nucleo/materiais.js';

// Uma única função define a cor do céu em qualquer direção. O céu, a serra e a
// água usam a mesma, então a névoa e os reflexos sempre combinam entre si.
export const GLSL_CEU = /* glsl */ `
uniform vec3 uZenite, uMeio, uHorizonte, uBrilho, uSolCeu;
vec3 corDoCeu(vec3 d){
  float h = max(d.y, 0.);
  vec3 c = mix(uHorizonte, uMeio, smoothstep(0., .2, h));
  c = mix(c, uZenite, smoothstep(.12, .75, h));
  float lado = max(dot(normalize(d.xz + 1e-5), normalize(uSolCeu.xz)), 0.);
  c = mix(c, uBrilho, pow(lado, 3.) * (1. - smoothstep(0., .42, h)) * .8);
  float s = max(dot(d, uSolCeu), 0.);
  return c + uBrilho * (pow(s, 900.) * 3. + pow(s, 40.) * .35);
}`;

export function criarUniformesCeu(h) {
  const cor = (c) => ({ value: new THREE.Color(c) });
  return {
    uZenite: cor(h.zenite), uMeio: cor(h.meio), uHorizonte: cor(h.horizonte), uBrilho: cor(h.brilho),
    uSolCeu: { value: new THREE.Vector3(...h.solCeu).normalize() },
    uTempo: { value: 0 },
  };
}

export function criarCeu(uniformes) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: uniformes,
    vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `varying vec3 vDir; uniform float uTempo; ${GLSL_RUIDO} ${GLSL_CEU}
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = corDoCeu(d);
        // nuvens finas e esticadas, iluminadas pelo lado do sol
        vec2 p = d.xz / (max(d.y, 0.) + .13);
        vec3 q = vec3(p.x * .9 + uTempo * .004, p.y * 2.6, uTempo * .006);
        float n = ruido(q) * .55 + ruido(q * 2.3) * .28 + ruido(q * 5.1) * .17;
        float v = smoothstep(.48, .82, n) * smoothstep(.02, .16, d.y) * (1. - smoothstep(.5, .95, d.y));
        vec3 luz = mix(uMeio * 1.1, uBrilho * 1.12, .25 + .75 * pow(max(dot(d, uSolCeu), 0.), 2.));
        gl_FragColor = vec4(mix(c, luz, v * .62), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), mat);
  ceu.frustumCulled = false;
  ceu.renderOrder = -10;
  return ceu;
}
