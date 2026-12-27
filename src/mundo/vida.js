import * as THREE from 'three';
import { CORES } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura } from '../nucleo/materiais.js';

// Gaivotas: um só desenho para o bando. O bater de asas é feito no shader.
function criarGaivotas(quantas) {
  const asa = (l) => [0, 0, 0.35, 1.0 * l, 0.12, 0.25, 0, 0, -0.35, 0, 0, -0.35, 1.0 * l, 0.12, 0.25, 1.0 * l, 0.12, -0.2,
    1.0 * l, 0.12, 0.25, 2.1 * l, 0, -0.35, 1.0 * l, 0.12, -0.2];
  const pos = [...asa(1), ...asa(-1), -0.13, 0, 0, 0.13, 0, 0, 0, 0.02, 0.9, 0.13, 0, 0, -0.13, 0, 0, 0, 0.02, -0.9];
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fase', new THREE.InstancedBufferAttribute(Float32Array.from({ length: quantas }, (_, i) => i * 1.7), 1));
  const mat = new THREE.MeshBasicMaterial({ color: '#E8ECE8', side: THREE.DoubleSide });
  const tempo = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = tempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo; attribute float fase;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float forca = .35 + .65*smoothstep(-.2,.5,sin(uTempo*.6+fase*2.)); // alterna bater e planar
        transformed.y += abs(position.x)*sin(uTempo*7.+fase)*.38*forca;`);
  };
  const malha = new THREE.InstancedMesh(g, mat, quantas);
  malha.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), escala = new THREE.Vector3();
  return {
    malha,
    avancar(t, camera) {
      tempo.value = t;
      for (let i = 0; i < quantas; i++) {
        const bando = i % 3, r = 26 + (i * 13) % 38, w = 0.16 + (i % 4) * 0.022, a = t * w + i * 1.3;
        const cx = [-40, 62, 10][bando], cz = [66, 40, 100][bando];
        p.set(cx + Math.cos(a) * r * 1.5, 20 + (i * 7) % 22 + Math.sin(t * 0.4 + i) * 3, cz + Math.sin(a) * r);
        // some aos poucos perto da câmera, para não tapar a vista
        escala.setScalar(1.25 * THREE.MathUtils.smoothstep(p.distanceTo(camera), 22, 45));
        e.set(0, Math.atan2(-Math.sin(a) * 1.5, Math.cos(a)), 0.35);
        malha.setMatrixAt(i, m.compose(p, q.setFromEuler(e), escala));
      }
      malha.instanceMatrix.needsUpdate = true;
    },
  };
}

function criarRebocador() {
  const m = new Montador();
  const casco = new THREE.Shape([[-13, -4.4], [6, -4.4], [11, -2.6], [13.5, 0], [11, 2.6], [6, 4.4], [-13, 4.4]].map((p) => new THREE.Vector2(...p)));
  m.forma(new THREE.ExtrudeGeometry(casco, { depth: 3.6, bevelEnabled: false }).rotateX(-Math.PI / 2), '#20302F', 0, -1, 0);
  m.forma(new THREE.ExtrudeGeometry(casco, { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2), CORES.oxido, 0, 2.6, 0);
  m.caixa(9, 3, 6, 1, 4.6, 0, CORES.branco);
  m.caixa(5, 2.6, 5, 2, 7.3, 0, CORES.branco);
  m.caixa(5.1, 1.2, 5.1, 2, 7.7, 0, '#20343A');
  m.caixa(5.8, 0.3, 5.8, 2, 8.7, 0, CORES.oxido);
  m.viga([1, 8.8, 0], [1, 14, 0], 0.3, CORES.branco);
  for (const z of [-1.8, 1.8]) m.cilindro(0.6, 0.7, 3.6, -4, 6.4, z, CORES.amarelo, 10);
  for (let x = -11; x <= 9; x += 2.5) for (const z of [-4.6, 4.6]) if (x < 7) m.cilindro(0.75, 0.75, 0.4, x, 2, z, '#151919', 10, true);
  return m.pronto();
}

// Catraia: o barquinho que cruza o canal levando gente
function criarCatraia() {
  const m = new Montador();
  const casco = new THREE.Shape([[-5, -1.3], [3, -1.3], [5.4, 0], [3, 1.3], [-5, 1.3]].map((p) => new THREE.Vector2(...p)));
  m.forma(new THREE.ExtrudeGeometry(casco, { depth: 1.2, bevelEnabled: false }).rotateX(-Math.PI / 2), '#2F6B66', 0, -0.2, 0);
  m.caixa(6.4, 0.15, 2.7, -1, 3, 0, CORES.branco);
  for (const x of [-4, -1, 2]) for (const z of [-1.1, 1.1]) m.caixa(0.1, 2, 0.1, x, 2, z, CORES.branco);
  for (const x of [-3, -1.6, 0]) m.caixa(0.5, 0.8, 0.5, x, 1.4, 0.3, '#A8452F');
  return m.pronto();
}

export function criarVida({ gaivotas }) {
  const grupo = new THREE.Group();
  const barco = (geo) => { const m = new THREE.Mesh(geo, pintura); m.castShadow = true; grupo.add(m); return m; };
  const rebocador = barco(criarRebocador());
  const catraia = barco(criarCatraia());
  const bando = gaivotas ? criarGaivotas(16) : null;
  if (bando) grupo.add(bando.malha);
  return {
    grupo, rebocador,
    avancar(t, camera) {
      bando?.avancar(t, camera);
      // vai e volta cruzando o canal, com um respiro em cada margem
      const f = (t * 0.018 + 0.1) % 1, ida = f < 0.5, k = ida ? f * 2 : 2 - f * 2;
      catraia.position.set(128 + k * 26, Math.sin(t * 1.9) * 0.12, 24 + k * 380);
      catraia.rotation.set(Math.sin(t * 1.4) * 0.03, ida ? -Math.PI / 2 + 0.07 : Math.PI / 2 + 0.07, 0);
      rebocador.position.y = Math.sin(t * 1.3) * 0.12;
      rebocador.rotation.z = Math.sin(t * 1.1) * 0.012;
    },
  };
}
