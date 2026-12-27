import * as THREE from 'three';
import { PISTA, PATIO, CAIS_Y, CORES, CAIXA } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura } from '../nucleo/materiais.js';

// TRANSTÊINER (RTG): o pórtico sobre pneus que arruma o pátio.
// Fica de pernas abertas sobre a pista do caminhão e as pilhas.
const Z_FRENTE = PISTA.zPatio + 3.6;
const Z_TRAS = PATIO.z0 - (PATIO.fileiras - 1) * PATIO.passoZ - 3.4;
const VIGA = 19;

let pecas;
function criarPecas() {
  if (pecas) return pecas;
  const cor = '#C9D2CE', am = CORES.amarelo, esc = CORES.escuro;
  const m = new Montador();
  for (const z of [Z_FRENTE, Z_TRAS]) {
    m.caixa(10, 1.1, 1.1, 0, 1.9, z, am);
    for (const x of [-4, 4]) for (const d of [-0.8, 0.8]) m.cilindro(0.75, 0.75, 0.7, x + d, 0.75, z, esc, 12, true);
    for (const x of [-3.7, 3.7]) m.viga([x, 2, z], [x, VIGA, z], 0.85, cor);
    m.caixa(8.2, 0.8, 0.8, 0, VIGA - 0.4, z, cor);
  }
  for (const x of [-3.7, 3.7]) m.viga([x, VIGA + 0.4, Z_FRENTE + 1], [x, VIGA + 0.4, Z_TRAS - 1], 1.3, cor, 0.7);
  m.caixa(3, 2.4, 1.6, 0, 3.4, Z_TRAS - 1.2, am); // gerador
  for (const x of [-4.5, 4.5]) m.corrimao([x, VIGA + 1, Z_FRENTE], [x, VIGA + 1, Z_TRAS], CORES.aco);

  const t = new Montador();
  t.caixa(8, 0.8, 3, 0, 1.4, 0, CORES.aco);
  t.caixa(3, 1.6, 2, 0, 2.4, 0, am);
  t.caixa(1.8, 2.2, 2, 2.9, -1, 2.4, CORES.branco);
  t.caixa(1.9, 1.1, 1.7, 2.9, -0.8, 2.6, '#20343A');

  const e = new Montador();
  for (const z of [-0.95, 0.95]) e.caixa(CAIXA.c, 0.35, 0.28, 0, 0.25, z, am);
  for (const x of [-5.9, 5.9]) e.caixa(0.45, 0.5, CAIXA.l, x, 0.22, 0, am);
  e.caixa(4, 0.7, 1.5, 0, 0.6, 0, CORES.oxido);

  const c = new Montador();
  for (const x of [-1.2, 1.2]) for (const z of [-0.7, 0.7]) c.caixa(0.09, 1, 0.09, x, -0.5, z, esc);
  pecas = { base: m.pronto(), trole: t.pronto(), espalhador: e.pronto(), cabos: c.pronto() };
  return pecas;
}

export class Transteiner {
  constructor(numero, x, dz = 0) {
    const g = criarPecas();
    this.numero = numero;
    this.x = x;
    this.trole = PATIO.z0 - 5;
    this.altura = CAIS_Y + 15.5;
    this.carga = null;
    this.grupo = new THREE.Group();
    [this.base, this.meshTrole, this.espalhador, this.cabos] = [g.base, g.trole, g.espalhador, g.cabos].map((geo) => {
      const m = new THREE.Mesh(geo, pintura);
      m.castShadow = m.receiveShadow = true;
      this.grupo.add(m);
      return m;
    });
    this.grupo.position.set(x, CAIS_Y, dz);
    this.aplicar();
  }

  aplicar() {
    this.grupo.position.x = this.x;
    const y = this.altura - CAIS_Y;
    this.meshTrole.position.set(0, VIGA, this.trole);
    this.espalhador.position.set(0, y, this.trole);
    this.cabos.position.set(0, VIGA + 1, this.trole);
    this.cabos.scale.y = Math.max(0.1, VIGA + 1 - y - 0.9);
    if (this.carga) this.carga.frota.mover(this.carga, this.x, this.altura - CAIXA.a, this.trole);
  }
}
