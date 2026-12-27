// Ajusta o desenho ao aparelho. Começa com um palpite, mede o tempo real de
// cada quadro e desce um nível se não estiver fluido.
const NIVEIS = [
  { nome: 'leve', pixel: 1, espelho: 0, sombra: 1024, passoSombra: 6 },
  { nome: 'econômica', pixel: 1.35, espelho: 0, sombra: 1024, passoSombra: 3 },
  { nome: 'média', pixel: 1.5, espelho: 512, sombra: 2048, passoSombra: 2 },
  { nome: 'alta', pixel: 2, espelho: 1024, sombra: 2048, passoSombra: 1 },
];
const LIMITE_MS = 25; // acima disso, menos de 40 quadros por segundo

export class Qualidade {
  constructor(renderer, sol, agua, forcada) {
    Object.assign(this, { renderer, sol, agua });
    this.automatica = forcada === undefined;
    this.ms = 16;
    this.quadros = 0; this.soma = 0; this.lentos = 0;
    this.aplicar(forcada ?? palpite());
  }
  get nivel() { return NIVEIS[this.i]; }

  aplicar(i) {
    this.i = Math.max(0, Math.min(NIVEIS.length - 1, i));
    const n = this.nivel;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, n.pixel));
    this.agua.userData.ajustar(n.espelho);
    const s = this.sol.shadow;
    if (s.mapSize.x !== n.sombra) {
      s.mapSize.set(n.sombra, n.sombra);
      s.map?.dispose();
      s.map = null;
    }
  }

  /** Alterna: automática -> alta -> leve -> automática. */
  alternar() {
    if (this.automatica) { this.automatica = false; this.aplicar(3); }
    else if (this.i === 3) this.aplicar(0);
    else { this.automatica = true; this.lentos = 0; this.aplicar(palpite()); }
    return this.rotulo;
  }
  get rotulo() { return this.automatica ? 'automática' : this.nivel.nome; }

  medir(ms) {
    if (ms > 1000) return; // aba escondida ou aparelho suspenso
    this.soma += ms;
    if (++this.quadros < 45) return;
    this.ms = this.soma / this.quadros;
    this.soma = this.quadros = 0;
    if (!this.automatica) return;
    this.lentos = this.ms > LIMITE_MS ? this.lentos + 1 : 0;
    // duas medidas ruins seguidas: não reage a um engasgo passageiro
    if (this.lentos >= 2 && this.i > 0) { this.lentos = 0; this.aplicar(this.i - 1); }
  }

  sombraNesteQuadro(n) { return n % this.nivel.passoSombra === 0; }
}

function palpite() {
  const toque = matchMedia('(pointer: coarse)').matches;
  const memoria = navigator.deviceMemory ?? (toque ? 4 : 8);
  const nucleos = navigator.hardwareConcurrency ?? 4;
  if (toque) return memoria >= 8 && nucleos >= 8 ? 2 : 1;
  return memoria >= 8 && nucleos >= 6 ? 3 : 2;
}
