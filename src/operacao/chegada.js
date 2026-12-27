import { NAVIO } from '../config.js';

// Manobra de atracação. O navio vem pelo canal, freia e encosta de lado,
// com o rebocador empurrando pelo costado.
const DURACAO = 23;
const INICIO = { x: -235, z: 74 };
const freio = (t) => 1 - (1 - t) ** 2.4;
const suave = (t) => t * t * (3 - 2 * t);
const lim = (v) => Math.min(1, Math.max(0, v));

export class Chegada {
  constructor(navio, rebocador, aoAtracar) {
    Object.assign(this, { navio, rebocador, aoAtracar, t: 0, velocidade: 1, atracado: false });
    this.avancar(0);
  }

  concluir() { this.t = DURACAO; this.avancar(0); }

  avancar(dt) {
    const g = this.navio.grupo.position;
    if (!this.atracado) {
      this.t += dt;
      const k = lim(this.t / DURACAO);
      const antes = g.x;
      g.x = INICIO.x * (1 - freio(lim(k / 0.92)));
      const lado = suave(lim((k - 0.32) / 0.68));
      g.z = INICIO.z + (NAVIO.zAtracado - INICIO.z) * lado;
      this.navio.grupo.rotation.y = 0.05 * Math.sin(lado * Math.PI);
      if (dt > 0) this.velocidade = lim((g.x - antes) / dt / 16);
      this.rebocador.position.x = g.x + 46;
      this.rebocador.position.z = g.z + 14 + 14.5;
      this.rebocador.rotation.y = Math.PI / 2;
      if (k >= 1) {
        this.atracado = true;
        this.navio.grupo.rotation.y = 0;
        this.velocidade = 0;
        this.aoAtracar();
      }
    } else if (this.rebocador.position.x < 420) {
      // trabalho feito: o rebocador dá ré e vai embora
      this.saida = (this.saida ?? 0) + dt;
      const v = Math.min(5, this.saida * 0.7);
      const giro = Math.PI / 2 * (1 - suave(lim((this.saida - 3) / 6)));
      this.rebocador.rotation.y = giro;
      this.rebocador.position.z += this.saida < 7 ? v * dt : 0;
      this.rebocador.position.x += this.saida > 5 ? v * dt * lim((this.saida - 5) / 5) : 0;
    }
  }
}
