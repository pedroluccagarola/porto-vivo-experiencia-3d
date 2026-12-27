import * as THREE from 'three';
import { PORTEINER as P, CAIS_Y, CORES, CAIXA } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura, letreiro } from '../nucleo/materiais.js';

// PORTÊINER: o guindaste do cais. Partes que se mexem:
//   grupo (anda no trilho, em x) > lança (levanta) e trole (vai e vem, em z)
//   trole > cabos (esticam) > espalhador (trava o contêiner pelos 4 cantos)

const DOBRADICA = -1;   // z onde a lança dobra
const PONTA = 43;       // z da ponta da lança
const TOPO = [0, 55, -7];

let pecas; // geometrias prontas uma vez, usadas pelos três guindastes
function criarPecas() {
  if (pecas) return pecas;
  const am = CORES.amarelo, aco = CORES.aco, br = CORES.branco, esc = CORES.escuro;
  const { zMar, zTerra, vigaY } = P;

  const m = new Montador();
  for (const z of [zMar, zTerra]) {
    m.caixa(19, 1.5, 1.6, 0, 2.6, z, am);
    for (const x of [-7, 7]) {
      m.caixa(5.4, 1, 1.3, x, 1.35, z, aco);
      for (const d of [-1.9, -0.65, 0.65, 1.9]) m.cilindro(0.45, 0.45, 0.5, x + d, 0.45, z, esc, 10, true);
    }
    m.caixa(17.6, 1.6, 1.4, 0, vigaY - 0.6, z, am);
  }
  for (const x of [-8, 8]) {
    m.viga([x, 3, zMar], [x, vigaY, zMar], 1.5, am);
    m.viga([x, 3, zTerra], [x, vigaY, zTerra], 1.5, am);
    m.viga([x, 13, zMar], [x, 13, zTerra], 1.3, am);
    m.viga([x, 13.5, zTerra], [x, vigaY - 1, zMar], 0.8, am);
    m.viga([x, vigaY, zMar], [TOPO[0] + Math.sign(x) * 2.4, TOPO[1], TOPO[2]], 0.95, am);
    m.viga([x, vigaY, zTerra], [Math.sign(x) * 2.4, TOPO[1], TOPO[2]], 0.6, am);
  }
  m.caixa(6, 1, 1.2, ...TOPO, am);
  m.viga([-5.2, 45, -5.5], [5.2, 45, -5.5], 0.6, am);
  for (const x of [-3, 3]) {
    m.viga([x, vigaY + 1, DOBRADICA], [x, vigaY + 1, -46], 1.9, am, 0.9);
    m.viga([x * 0.7, TOPO[1], TOPO[2]], [x, vigaY + 2, -43], 0.32, aco);
    m.corrimao([x * 1.45, vigaY + 1.9, DOBRADICA], [x * 1.45, vigaY + 1.9, -46], aco);
  }
  for (let z = -46; z < DOBRADICA; z += 7.5) m.caixa(6, 0.5, 0.5, 0, vigaY + 1.6, z, am);
  // casa de máquinas, com os motores dos cabos
  m.caixa(8.4, 5.2, 12, 0, vigaY + 5, -33, br);
  m.caixa(8.8, 0.4, 12.4, 0, vigaY + 7.7, -33, aco);
  for (const z of [-37, -33, -29]) m.caixa(8.5, 1.1, 2, 0, vigaY + 5.6, z, '#3B4A4B');
  // escada em zigue-zague na perna de terra
  for (let i = 0; i < 9; i++) {
    const y = 3 + i * 3.4, d = i % 2 ? 1 : -1;
    m.viga([9.6, y, zTerra - 2.4 * d], [9.6, y + 3.4, zTerra + 2.4 * d], 0.28, aco, 0.9);
    m.caixa(1.3, 0.15, 1.6, 9.6, y + 3.4, zTerra + 3 * d, aco);
    m.viga([10.1, y + 1, zTerra - 2.4 * d], [10.1, y + 4.4, zTerra + 2.4 * d], 0.09, br);
  }

  const l = new Montador(); // lança, com origem na dobradiça
  const comp = PONTA - DOBRADICA;
  for (const x of [-3, 3]) {
    l.viga([x, 0, 0], [x, 0, comp], 1.9, am, 0.9);
    l.corrimao([x * 1.45, 0.9, 1], [x * 1.45, 0.9, comp], aco);
  }
  for (let z = 1; z <= comp; z += 7) l.caixa(6, 0.5, 0.5, 0, 0.6, z, am);
  l.caixa(7, 1.6, 0.8, 0, 0, comp, CORES.oxido);

  const t = new Montador(); // trole com a cabine do operador
  t.caixa(6.8, 0.7, 5, 0, -1.2, 0, aco);
  for (const x of [-2, 2]) t.cilindro(0.7, 0.7, 0.5, x, -1.9, 0, esc, 12, true);
  t.caixa(2.2, 2.5, 2.8, 5.2, -3.4, -1, br);
  t.caixa(2.3, 1.3, 2.4, 5.2, -3.3, -0.6, '#20343A');
  t.viga([4.2, -1, -1], [5.2, -2.2, -1], 0.4, aco);

  const e = new Montador(); // espalhador (spreader)
  e.caixa(6, 0.7, 1.3, 0, 0.75, 0, CORES.oxido);
  for (const z of [-0.95, 0.95]) e.caixa(CAIXA.c, 0.35, 0.28, 0, 0.25, z, am);
  for (const x of [-CAIXA.c / 2 + 0.2, CAIXA.c / 2 - 0.2]) e.caixa(0.45, 0.5, CAIXA.l, x, 0.22, 0, am);
  e.caixa(2.4, 0.5, 2, 0, 1.3, 0, aco);

  const c = new Montador(); // quatro cabos de altura 1; a escala faz esticar
  for (const x of [-1.1, 1.1]) for (const z of [-0.8, 0.8]) c.caixa(0.09, 1, 0.09, x, -0.5, z, esc);

  pecas = { base: m.pronto(), lanca: l.pronto(), trole: t.pronto(), espalhador: e.pronto(), cabos: c.pronto() };
  return pecas;
}

const malha = (geo) => {
  const m = new THREE.Mesh(geo, pintura);
  m.castShadow = m.receiveShadow = true;
  return m;
};

export class Porteiner {
  constructor(numero, x) {
    const g = criarPecas();
    this.numero = numero;
    // estado: só números. A operação mexe neles e aplicar() atualiza o desenho.
    this.x = x;
    this.trole = -17;
    this.altura = 30;     // y da face de baixo do espalhador
    this.angulo = 1.32;   // lança levantada enquanto o navio manobra
    this.carga = null;
    this.baia = P.baias[numero - 1];   // baia do navio que está descarregando
    this.alvo = null;
    this.balanco = 0; this.velBalanco = 0; this.troleAntes = this.trole; this.velTrole = 0;

    this.grupo = new THREE.Group();
    this.grupo.add(malha(g.base));
    this.lanca = malha(g.lanca);
    this.lanca.position.set(0, P.vigaY + 1, DOBRADICA);
    this.meshTrole = malha(g.trole);
    this.cabos = malha(g.cabos);
    this.espalhador = malha(g.espalhador);
    this.tirantes = [[14, -2.6], [14, 2.6], [36, -2.6], [36, 2.6]].map(([z, px]) => {
      const t = malha(new THREE.BoxGeometry(0.3, 1, 0.3).toNonIndexed());
      const n = t.geometry.attributes.position.count;
      t.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.12), 3));
      t.userData = { z, x: px };
      return t;
    });
    this.grupo.add(this.lanca, this.meshTrole, this.cabos, this.espalhador, ...this.tirantes);
    if (typeof document !== 'undefined') {
      for (const [z, giro] of [[-26.9, 0], [-39.1, Math.PI]]) {
        const n = letreiro(`PV ${numero}`, 3.4, '#22384F');
        n.position.set(0, P.vigaY + 5, z);
        n.rotation.y = giro;
        this.grupo.add(n);
      }
    }
    this.aplicar(0);
  }

  /** Posição, no mundo, do ponto onde o contêiner fica preso. */
  get gancho() { return { x: this.x, y: this.altura, z: this.trole + this.balanco }; }

  aplicar(dt) {
    // Balanço: um pêndulo simples. Quando o trole acelera, a carga fica para trás.
    if (dt > 0) {
      const vel = (this.trole - this.troleAntes) / dt;
      const acel = Math.max(-8, Math.min(8, (vel - this.velTrole) / dt));
      this.velTrole = vel; this.troleAntes = this.trole;
      this.velBalanco += (-1.6 * this.balanco - 1.5 * this.velBalanco - 0.22 * acel) * dt;
      this.balanco += this.velBalanco * dt;
    }
    this.grupo.position.set(this.x, CAIS_Y, 0);
    this.lanca.rotation.x = -this.angulo;
    const topoCabo = P.vigaY - 1.8;
    const y = this.altura - CAIS_Y;
    this.meshTrole.position.set(0, P.vigaY, this.trole);
    this.espalhador.position.set(0, y, this.trole + this.balanco);
    this.cabos.position.set(0, topoCabo, this.trole + this.balanco / 2);
    this.cabos.scale.y = Math.max(0.1, topoCabo - y - 1.4);
    this.cabos.rotation.x = -this.balanco / Math.max(4, topoCabo - y);
    // tirantes ligam o topo da torre à lança, em qualquer ângulo
    for (const t of this.tirantes) {
      const { z, x } = t.userData;
      const fim = V1.set(x, this.lanca.position.y + 1 + z * Math.sin(this.angulo), DOBRADICA + z * Math.cos(this.angulo));
      const ini = V2.set(x * 0.8, TOPO[1], TOPO[2]);
      const dir = fim.clone().sub(ini);
      t.scale.y = dir.length();
      t.position.copy(ini).add(fim).multiplyScalar(0.5);
      t.quaternion.setFromUnitVectors(CIMA, dir.normalize());
    }
    if (this.carga) this.carga.frota.mover(this.carga, this.x, this.altura - CAIXA.a, this.trole + this.balanco);
  }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0);
