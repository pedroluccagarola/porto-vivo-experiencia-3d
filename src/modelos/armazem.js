import * as THREE from 'three';
import { CAIS_Y, ARMAZEM as A, CORES } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura, letreiro } from '../nucleo/materiais.js';
import { ESTANTE as E, PALETES, vagaEstante } from '../operacao/recebimento.js';

// ARMAZÉM: uma caixa de maquete. O telhado levanta e some para mostrar o
// interior, que só é desenhado quando a tampa está aberta.
const { x: X, z: Z, largura: L, fundo: F, altura: H, piso: P } = A;
const ABERTAS = [A.docaDaCarga, 5];
const frente = Z + F / 2, topo = CAIS_Y + H;

function criarParedes() {
  const m = new Montador();
  const parede = '#BCC4BE', y = CAIS_Y;
  m.caixa(L + 0.4, P - y, F + 0.4, X, (P + y) / 2, Z, '#8B8D84');                      // base elevada
  m.caixa(L, topo - P, 0.5, X, (topo + P) / 2, Z - F / 2, parede);
  for (const l of [-1, 1]) m.caixa(0.5, topo - P, F, X + (l * L) / 2, (topo + P) / 2, Z, parede);
  const alturaPorta = 5, yv = P + alturaPorta;
  m.caixa(L, topo - yv, 0.5, X, (topo + yv) / 2, frente, parede);                       // acima das portas
  let x0 = X - L / 2;
  for (let i = 0; i <= 8; i++) {                                                       // entre as portas
    const x1 = i < 8 ? A.doca(i) - 2.3 : X + L / 2;
    if (x1 - x0 > 0.1) m.caixa(x1 - x0, alturaPorta, 0.5, (x0 + x1) / 2, P + alturaPorta / 2, frente, parede);
    x0 = i < 8 ? A.doca(i) + 2.3 : x1;
  }
  for (let i = 0; i <= 26; i++) m.caixa(0.35, topo - yv - 1, 0.3, X - L / 2 + (i * L) / 26, (topo + yv) / 2 + 0.5, frente + 0.35, '#A4AEA8');
  for (let i = 0; i < 8; i++) {
    const cx = A.doca(i);
    if (!ABERTAS.includes(i)) m.caixa(4.6, alturaPorta, 0.3, cx, P + alturaPorta / 2, frente, '#D9DDD6');
    m.caixa(5.4, 0.5, 2.6, cx, yv + 0.5, frente + 1.4, CORES.oxido);
    for (const d of [-2.6, 2.6]) m.caixa(0.45, 5, 0.9, cx + d, y + 3.9, frente + 0.5, '#1C2020');
    m.caixa(0.12, 0.05, 15, cx - 4.6, y + 0.06, frente + 8.5, '#D6D3C2');
  }
  return m.pronto();
}

function criarTelhado() {
  const m = new Montador();
  const y = topo, w = L / 6;
  m.caixa(L + 1, 1.5, F + 1, X, y - 0.4, Z, CORES.canal);
  for (let i = 0; i < 6; i++) { // em dentes, com vidro voltado para a luz
    const cx = X - L / 2 + (i + 0.5) * w;
    m.viga([cx - w / 2, y + 0.2, Z], [cx + w / 2, y + 4, Z], F, '#8D9A95', 0.35);
    m.caixa(0.3, 3.7, F - 1, cx + w / 2, y + 2, Z, '#34525A');
    const dente = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, 4]].map((p) => new THREE.Vector2(...p)));
    m.forma(new THREE.ExtrudeGeometry(dente, { depth: 0.3, bevelEnabled: false }), '#A4AEA8', cx, y, frente - 0.2);
  }
  return m.pronto();
}

function criarInterior() {
  const m = new Montador();
  const y = P + 0.02, azul = '#2A5673', viga = '#C8622D';
  m.caixa(L - 1, 0.04, F - 1, X, y, Z, '#A7A89E');
  // área de conferência, pintada no chão
  const cx = A.doca(A.docaDaCarga) + 8.6;
  for (const [sx, sz, dx, dz] of [[10, 0.2, 0, 3], [10, 0.2, 0, -5], [0.2, 8, -5, -1], [0.2, 8, 5, -1]]) m.caixa(sx, 0.05, sz, cx + dx, y + 0.03, -54 + dz, CORES.amarelo);
  for (const z of [-63.2, -73, -81]) m.caixa(L - 6, 0.05, 0.16, X, y + 0.03, z + 3.4, '#E4E2D2');
  // mesa com o computador onde se registra a entrada
  m.caixa(2.4, 1, 1.2, cx + 8.5, y + 0.5, -52, '#7A6A55');
  m.caixa(1, 0.8, 0.12, cx + 8.5, y + 1.5, -52, '#16302F');
  m.caixa(0.6, 1.5, 0.45, cx + 8.5, y + 0.75, -50.6, '#E0672A');
  m.caixa(0.36, 0.36, 0.36, cx + 8.5, y + 1.7, -50.6, '#E9E6D4');
  // porta-paletes
  const larg = E.colunas * E.passoX;
  for (const z of E.fileiras) {
    for (let c = 0; c <= E.colunas; c += 2) for (const d of [-0.7, 0.7]) m.caixa(0.16, E.niveis * E.passoY, 0.16, E.x0 + (c - 0.5) * E.passoX, P + (E.niveis * E.passoY) / 2, z + d, azul);
    for (let n = 1; n < E.niveis; n++) for (const d of [-0.7, 0.7]) m.caixa(larg, 0.2, 0.14, E.x0 + larg / 2 - E.passoX / 2, P + n * E.passoY - 0.1, z + d, viga);
  }
  return m.pronto();
}

// Palete: estrado de madeira e a carga em cima. Branco recebe a cor da cópia.
function criarPalete() {
  const m = new Montador();
  m.caixa(1.7, 0.18, 1.4, 0, 0.09, 0, '#A98658');
  m.caixa(1.55, 1.55, 1.25, 0, 0.98, 0, '#FFFFFF');
  m.caixa(1.57, 0.14, 1.27, 0, 1.25, 0, '#C9C9C9');
  m.caixa(0.6, 0.45, 1.28, 0.25, 0.8, 0, '#F4F4F4');
  return m.pronto();
}

function criarEmpilhadeira() {
  const m = new Montador();
  const am = CORES.amarelo, esc = CORES.escuro;
  m.caixa(2.1, 0.9, 1.3, -0.3, 0.75, 0, am);
  m.caixa(0.6, 0.6, 1.25, -1.2, 1.3, 0, esc);
  for (const z of [-0.55, 0.55]) { m.viga([0.5, 1, z], [0.1, 2.5, z], 0.09, esc); m.viga([-1, 1.4, z], [-0.8, 2.5, z], 0.09, esc); m.caixa(0.12, 3, 0.12, 0.85, 1.6, z * 0.7, esc); }
  m.caixa(1.3, 0.08, 1.3, -0.35, 2.5, 0, esc);
  m.caixa(0.45, 0.75, 0.5, -0.4, 1.5, 0, '#E0672A');
  m.caixa(0.3, 0.3, 0.3, -0.4, 2.05, 0, '#E9E6D4');
  for (const x of [0.45, -0.95]) for (const z of [-0.6, 0.6]) m.cilindro(0.33, 0.33, 0.25, x, 0.33, z, esc, 12, true);
  const g = new Montador();
  for (const z of [-0.32, 0.32]) g.caixa(1.4, 0.08, 0.14, 1.6, 0.05, z, esc);
  g.caixa(0.1, 0.7, 1.1, 0.93, 0.4, 0, esc);
  return { corpo: m.pronto(), garfo: g.pronto() };
}

const M = new THREE.Matrix4();

export class Armazem {
  constructor(sorteio) {
    this.grupo = new THREE.Group();
    const malha = (geo, mat = pintura, pai = this.grupo) => {
      const o = new THREE.Mesh(geo, mat);
      o.castShadow = o.receiveShadow = true;
      pai.add(o);
      return o;
    };
    this.paredes = malha(criarParedes());
    const matTelhado = pintura.clone();
    matTelhado.onBeforeCompile = pintura.onBeforeCompile; // a cópia não leva o shader junto
    this.telhado = malha(criarTelhado(), matTelhado);
    if (typeof document !== 'undefined') {
      const placa = letreiro('ARMAZÉM 4', 2.9, '#1F4A47');
      placa.position.set(X - 26, CAIS_Y + 9.3, frente + 0.55);
      this.grupo.add(placa);
    }

    this.dentro = new THREE.Group();
    this.dentro.visible = false;
    this.grupo.add(this.dentro);
    malha(criarInterior(), pintura, this.dentro);
    const { corpo, garfo } = criarEmpilhadeira();
    this.corpo = malha(corpo, pintura, this.dentro);
    this.garfo = malha(garfo, pintura, this.dentro);
    this.#criarEstoque(sorteio, malha);

    this.abrir = false;   // o que se quer
    this.abertura = 0;    // onde a tampa está, de 0 a 1
  }

  #criarEstoque(sorteio, malha) {
    const daCarga = new Set(Array.from({ length: PALETES }, (_, i) => { const v = vagaEstante(i); return `${v.z},${v.coluna},${v.nivel}`; }));
    const vagas = [];
    for (const z of E.fileiras) for (let c = 0; c < E.colunas; c++) for (let n = 0; n < E.niveis; n++) {
      if (!daCarga.has(`${z},${c},${n}`) && sorteio.num() < 0.72) vagas.push([E.x0 + c * E.passoX, P + n * E.passoY, z]);
    }
    const geo = criarPalete();
    const estoque = new THREE.InstancedMesh(geo, pintura, vagas.length);
    const cor = new THREE.Color();
    vagas.forEach((v, i) => {
      estoque.setMatrixAt(i, M.makeTranslation(...v));
      estoque.setColorAt(i, cor.set(sorteio.um(['#B59A74', '#A88D69', '#8FA09B', '#C2B59C', '#7F9399'])));
    });
    estoque.castShadow = estoque.receiveShadow = true;
    this.dentro.add(estoque);
    // os paletes da carga acompanhada, em amarelo para não se perderem
    this.paletes = Array.from({ length: PALETES }, () => {
      const p = malha(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: '#FFC445', roughness: 0.7 }), this.dentro);
      p.visible = false;
      return p;
    });
  }

  aplicar(recebimento, dt, direto) {
    const alvo = this.abrir ? 1 : 0;
    this.abertura = direto ? alvo : this.abertura + Math.max(-dt / 1.3, Math.min(dt / 1.3, alvo - this.abertura));
    const a = this.abertura;
    this.telhado.position.y = 16 * a * a;
    this.telhado.visible = a < 0.98;
    this.telhado.castShadow = a < 0.3;
    this.telhado.material.transparent = a > 0.02;
    this.telhado.material.opacity = 1 - a * a;
    this.dentro.visible = a > 0.02;
    if (!this.dentro.visible) return;
    const { maquina: m, paletes } = recebimento;
    this.corpo.position.set(m.x, P + 0.04, m.z);
    this.garfo.position.set(m.x, P + 0.04 + m.garfo, m.z);
    this.corpo.rotation.y = this.garfo.rotation.y = m.giro;
    paletes.forEach((p, i) => {
      this.paletes[i].visible = p.visivel;
      this.paletes[i].position.set(p.x, P + 0.06 + p.y, p.z);
      this.paletes[i].rotation.y = p.giro;
    });
  }
}
