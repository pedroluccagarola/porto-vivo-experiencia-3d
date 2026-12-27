import { VOLTA, ponto, MEIO_PRANCHA } from './pista.js';
import { PRANCHA_Y } from '../modelos/caminhao.js';

const VEL = 9, ACEL = 2.6, DISTANCIA = 23;

/** Onde ficam o cavalo e a prancha quando a frente do caminhão está em s. */
export function calcularPose(ponto, s) {
  const f = ponto(s - 0.6), t = ponto(s - 3.6);
  const a = ponto(s - MEIO_PRANCHA + 6), b = ponto(s - MEIO_PRANCHA - 6);
  return {
    cavalo: { x: (f.x + t.x) / 2, z: (f.z + t.z) / 2, giro: Math.atan2(t.z - f.z, f.x - t.x) },
    prancha: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, giro: Math.atan2(b.z - a.z, a.x - b.x) },
  };
}

export class Caminhao {
  constructor(s) {
    this.s = s; this.v = 0;
    this.parada = null;    // distância s onde deve parar
    this.destino = null;   // guindaste ou vaga do pátio
    this.carga = null;
    this.pose = null;
    this.calcularPose();
  }
  get parado() { return this.parada !== null && this.v === 0 && Math.abs(this.faltam()) < 0.01; }
  faltam() { let d = (this.parada - this.s) % VOLTA; if (d < -0.005) d += VOLTA; return d; }

  calcularPose() { this.pose = calcularPose(ponto, this.s); }
}

export class Transito {
  constructor(quantidade) {
    // Espalhados pela pista, do mais adiantado para o último
    this.frota = Array.from({ length: quantidade }, (_, i) => new Caminhao(VOLTA - 40 - i * (VOLTA / quantidade) * 0.92));
  }

  avancar(dt) {
    const n = this.frota.length;
    for (let i = 0; i < n; i++) {
      const c = this.frota[i];
      // ninguém ultrapassa, então o da frente é sempre o anterior da lista
      const frente = this.frota[(i + n - 1) % n];
      let livre = (((frente.s - c.s) % VOLTA) + VOLTA) % VOLTA - DISTANCIA;
      if (c.parada !== null) livre = Math.min(livre, c.faltam());
      livre = Math.max(0, livre);
      // velocidade da qual ainda dá para frear no espaço livre
      const segura = Math.min(VEL, Math.sqrt(2 * ACEL * livre));
      c.v = Math.min(segura, c.v + ACEL * dt);
      if (livre < 0.05) {
        if (c.parada !== null && c.faltam() < 0.05) c.s = c.parada;
        c.v = 0;
      } else {
        c.s += Math.min(livre, Math.max(c.v, 0.25) * dt);
      }
      c.calcularPose();
      if (c.carga) c.carga.frota.mover(c.carga, c.pose.prancha.x, PRANCHA_Y, c.pose.prancha.z, c.pose.prancha.giro);
    }
  }
}
