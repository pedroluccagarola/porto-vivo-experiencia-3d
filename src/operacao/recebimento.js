import { ARMAZEM as A } from '../config.js';
import { mover, juntos } from './roteiro.js';

// RECEBIMENTO: a empilhadeira tira os paletes do contêiner, deixa na área de
// conferência e, depois da entrada no SAP, guarda nas prateleiras.
export const PALETES = 6;
export const ESTANTE = { z: -69, passoX: 2.4, passoY: 2.7, x0: A.x - 33.6, colunas: 29, niveis: 3, fileiras: [-69, -77, -85] };

const xDoca = A.doca(A.docaDaCarga);
const zPorta = A.z + A.fundo / 2 - 1.5;
const vagaConferencia = (i) => ({ x: xDoca + 6 + (i % 3) * 2.6, z: -54.5 - Math.floor(i / 3) * 3 });
const colunaDaCarga = (i) => 9 + (i % 3);
export const vagaEstante = (i) => ({
  coluna: colunaDaCarga(i), nivel: Math.floor(i / 3),
  x: ESTANTE.x0 + colunaDaCarga(i) * ESTANTE.passoX, z: ESTANTE.z, altura: Math.floor(i / 3) * ESTANTE.passoY,
});

export class Recebimento {
  constructor() { this.limpar(); }

  limpar() {
    this.maquina = { x: xDoca + 4, z: -60, giro: Math.PI / 2, garfo: 0.1, palete: null };
    this.paletes = Array.from({ length: PALETES }, () => ({ x: 0, y: 0, z: 0, giro: 0, visivel: false }));
    this.conferidos = 0;
    this.guardados = 0;
  }

  *descarregar() {
    const m = this.maquina;
    for (let i = 0; i < PALETES; i++) {
      const p = this.paletes[i], v = vagaConferencia(i);
      yield* this.#ir(xDoca, zPorta - 4);
      yield* this.#ir(xDoca, zPorta - 1.6);
      m.palete = p; p.visivel = true;
      yield* juntos(mover(m, 'garfo', 0.4, 1.5, 0.3), this.#re(xDoca, zPorta - 7));
      yield* this.#ir(v.x, v.z - 2);
      yield* mover(m, 'garfo', 0, 1.5, 0.3);
      m.palete = null;
      Object.assign(p, v, { y: 0, giro: 0 });
      this.conferidos += 1;
      yield* this.#re(v.x, v.z - 5);
    }
  }

  *guardar() {
    const m = this.maquina;
    for (let i = 0; i < PALETES; i++) {
      const p = this.paletes[i], v = vagaEstante(i);
      yield* this.#ir(p.x, p.z - 3.6);
      yield* this.#ir(p.x, p.z - 1.7);
      m.palete = p;
      yield* mover(m, 'garfo', 0.4, 1.5, 0.3);
      yield* this.#re(p.x, -62.5);
      yield* this.#ir(v.x, -63.4);
      yield* mover(m, 'garfo', v.altura + 0.25, 2.4, 0.4);
      yield* this.#ir(v.x, v.z + 1.7);
      yield* mover(m, 'garfo', v.altura, 1.5, 0.3);
      m.palete = null;
      Object.assign(p, { x: v.x, z: v.z, y: v.altura, giro: 0 });
      this.guardados += 1;
      yield* this.#re(v.x, -63.4);
      yield* mover(m, 'garfo', 0.1, 4, 0.3);
    }
  }

  // Vira para o destino e anda. giro 0 = garfo para +x
  *#ir(x, z) {
    const m = this.maquina, dx = x - m.x, dz = z - m.z;
    if (Math.hypot(dx, dz) < 0.05) return;
    let volta = (Math.atan2(-dz, dx) - m.giro) % (Math.PI * 2);
    if (volta > Math.PI) volta -= Math.PI * 2;
    if (volta < -Math.PI) volta += Math.PI * 2;
    yield* mover(m, 'giro', m.giro + volta, 5, 0.05);
    yield* this.#andar(x, z);
  }
  *#re(x, z) { yield* this.#andar(x, z); } // sem virar
  *#andar(x, z) {
    const d = Math.hypot(x - this.maquina.x, z - this.maquina.z), v = 7.5;
    const dur = Math.max(0.01, d);
    yield* juntos(mover(this.maquina, 'x', x, (Math.abs(x - this.maquina.x) / dur) * v || 1, 0.3), mover(this.maquina, 'z', z, (Math.abs(z - this.maquina.z) / dur) * v || 1, 0.3));
  }

  avancar() {
    const m = this.maquina, p = m.palete;
    if (p) Object.assign(p, { x: m.x + Math.cos(m.giro) * 1.7, z: m.z - Math.sin(m.giro) * 1.7, y: m.garfo, giro: m.giro });
  }
}
