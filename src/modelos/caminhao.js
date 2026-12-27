import * as THREE from 'three';
import { CAIS_Y, CORES } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura } from '../nucleo/materiais.js';

export const PRANCHA_Y = CAIS_Y + 1.5; // altura onde o contêiner se apoia

const PINTURAS = {
  terminal: { cabine: CORES.branco, saia: CORES.oxido, prancha: CORES.amarelo },
  estrada: { cabine: '#2F6B66', saia: '#DDE2DD', prancha: '#59625F' },
};
const prontas = {};
export function pecasCaminhao(tipo = 'terminal') {
  if (prontas[tipo]) return prontas[tipo];
  const cor = PINTURAS[tipo];
  const esc = CORES.escuro, aco = '#4B5553';
  const c = new Montador(); // cavalo mecânico, com a frente para +x
  c.caixa(5, 0.5, 1.3, -0.2, 0.95, 0, aco);
  c.caixa(2.1, 2.2, 2.4, 1.3, 2.2, 0, cor.cabine);
  c.caixa(1.5, 0.95, 2.46, 1.65, 2.65, 0, '#20343A');
  c.caixa(2.2, 0.5, 2.5, 1.4, 1, 0, cor.saia);
  c.caixa(0.5, 0.25, 0.5, 1.2, 3.45, 0, CORES.sodio);
  for (const x of [1.5, -1.6]) for (const z of [-0.95, 0.95]) c.cilindro(0.52, 0.52, 0.45, x, 0.52, z, esc, 12, true);

  const p = new Montador(); // prancha
  for (const z of [-0.6, 0.6]) p.caixa(12.6, 0.35, 0.25, 0, 1.28, z, cor.prancha);
  for (const x of [-6.1, -2, 2, 6.1]) p.caixa(0.35, 0.3, 2.44, x, 1.32, 0, cor.prancha);
  for (const x of [-4.9, -3.6]) for (const z of [-0.9, 0.9]) p.cilindro(0.52, 0.52, 0.5, x, 0.52, z, esc, 12, true);
  p.caixa(0.2, 0.3, 2.2, -6.35, 1, 0, CORES.oxido);
  prontas[tipo] = { cavalo: c.pronto(), prancha: p.pronto() };
  return prontas[tipo];
}

/** Duas malhas: o cavalo e a prancha dobram separados nas curvas. */
export function criarCaminhao(tipo) {
  const { cavalo, prancha } = pecasCaminhao(tipo);
  return [cavalo, prancha].map((geo) => {
    const m = new THREE.Mesh(geo, pintura);
    m.castShadow = m.receiveShadow = true;
    m.position.y = CAIS_Y;
    return m;
  });
}
