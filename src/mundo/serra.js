import * as THREE from 'three';
import { GLSL_CEU } from './ceu.js';

// A Serra do Mar em camadas, como recortes de papel na névoa. Cada camada é uma
// fita vertical em arco; quanto mais longe, mais perto da cor do céu.
const CAMADAS = [
  { raio: 2300, altura: 430, cor: '#6E8F92', mistura: 0.62, fase: 3.1, detalhe: 1 },
  { raio: 1850, altura: 300, cor: '#4F7776', mistura: 0.42, fase: 9.7, detalhe: 1.3 },
  { raio: 1400, altura: 170, cor: '#34605A', mistura: 0.26, fase: 5.3, detalhe: 1.7 },
  { raio: 1050, altura: 62, cor: '#274F47', mistura: 0.16, fase: 1.9, detalhe: 2.6 },
];

function crista(a, fase, detalhe) {
  let y = 0;
  for (const [f, p] of [[3, 0.5], [7, 0.26], [17, 0.13], [41, 0.07], [97, 0.035]]) {
    y += (1 - Math.abs(Math.sin(a * f * detalhe * 0.5 + fase * f))) * p;
  }
  return y;
}

export function criarSerra(uniformesCeu) {
  const grupo = new THREE.Group();
  for (const c of CAMADAS) {
    const N = 420;
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = ((i / N) * 2 - 1) * Math.PI;                // a emenda fica do lado do mar
      const dir = [Math.sin(a), -Math.cos(a)];               // a = 0 aponta para trás do porto
      const frente = 0.16 + 0.84 * Math.max(0, Math.cos(a)) ** 0.7; // mais alta atrás do porto
      const h = c.altura * (0.25 + 0.95 * crista(a, c.fase, c.detalhe)) * frente;
      pos.push(dir[0] * c.raio, -10, dir[1] * c.raio, dir[0] * c.raio, h, dir[1] * c.raio);
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...uniformesCeu, uCor: { value: new THREE.Color(c.cor) }, uMistura: { value: c.mistura }, uAltura: { value: c.altura } },
      vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
      fragmentShader: /* glsl */ `varying vec3 vP; uniform vec3 uCor; uniform float uMistura, uAltura; ${GLSL_CEU}
        void main(){
          vec3 d = normalize(vP - cameraPosition);
          vec3 ceu = corDoCeu(vec3(d.x, max(d.y, 0.) * .4, d.z));
          float baixo = 1. - smoothstep(0., uAltura * .62, vP.y);  // névoa presa no pé da serra
          gl_FragColor = vec4(mix(uCor, ceu, clamp(uMistura + baixo * .75, 0., .97)), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    grupo.add(m);
  }
  return grupo;
}
