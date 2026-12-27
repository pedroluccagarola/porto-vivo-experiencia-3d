import * as THREE from 'three';
import { CAIS_Y, CORES } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura } from '../nucleo/materiais.js';

export const PRANCHA_Y = CAIS_Y + 1.5; // altura onde o contêiner se apoia

let pecas;
export function pecasCaminhao() {
  if (pecas) return pecas;
  const esc = CORES.escuro, aco = '#4B5553';
  const c = new Montador(); // cavalo mecânico, com a frente para +x
  c.caixa(5, 0.5, 1.3, -0.2, 0.95, 0, aco);
  c.caixa(2.1, 2.2, 2.4, 1.3, 2.2, 0, CORES.branco);
  c.caixa(1.5, 0.95, 2.46, 1.65, 2.65, 0, '#20343A');
  c.caixa(2.2, 0.5, 2.5, 1.4, 1, 0, CORES.oxido);
  c.caixa(0.5, 0.25, 0.5, 1.2, 3.45, 0, CORES.sodio);
  for (const x of [1.5, -1.6]) for (const z of [-0.95, 0.95]) c.cilindro(0.52, 0.52, 0.45, x, 0.52, z, esc, 12, true);

  const p = new Montador(); // prancha
  for (const z of [-0.6, 0.6]) p.caixa(12.6, 0.35, 0.25, 0, 1.28, z, CORES.amarelo);
  for (const x of [-6.1, -2, 2, 6.1]) p.caixa(0.35, 0.3, 2.44, x, 1.32, 0, CORES.amarelo);
  for (const x of [-4.9, -3.6]) for (const z of [-0.9, 0.9]) p.cilindro(0.52, 0.52, 0.5, x, 0.52, z, esc, 12, true);
  p.caixa(0.2, 0.3, 2.2, -6.35, 1, 0, CORES.oxido);
  pecas = { cavalo: c.pronto(), prancha: p.pronto() };
  return pecas;
}

/** Duas malhas: o cavalo e a prancha dobram separados nas curvas. */
export function criarCaminhao() {
  const { cavalo, prancha } = pecasCaminhao();
  return [cavalo, prancha].map((geo) => {
    const m = new THREE.Mesh(geo, pintura);
    m.castShadow = m.receiveShadow = true;
    m.position.y = CAIS_Y;
    return m;
  });
}
